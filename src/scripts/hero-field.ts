/**
 * The home hero's field: a dark liquid surface (domain-warped noise) and a monolith raymarched
 * in front of it, reflecting the liquid. One full-screen fragment shader, raw WebGL 1, no library.
 *
 * Progressive enhancement only: the host element already shows a static CSS rendition of the same
 * scene. This script fades the canvas in over it when, and only when, everything below holds:
 * a wide-enough viewport, no Save-Data, a WebGL context, and a shader that compiles.
 * It renders at native resolution within a pixel budget that halves on slow GPUs, pauses off-screen and in hidden tabs, and with reduced
 * motion, and on phones, it draws a single still frame and listens to nothing: the real scene, at no ongoing cost.
 */

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec2 uCenter;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}

float liquid(vec2 p, float t) {
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.05)), fbm(p + vec2(5.2, 1.3) - t * 0.04));
  vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + t * 0.03), fbm(p + 3.0 * q + vec2(8.3, 2.8)));
  return fbm(p + 3.0 * r);
}

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float map(vec3 p) {
  p.xz = rot(uTime * 0.14 + uMouse.x * 0.6) * p.xz;
  p.yz = rot(uMouse.y * 0.12) * p.yz;
  vec3 q = abs(p) - vec3(0.3, 0.85, 0.07);
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.02;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0015, -0.0015);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime;

  // The liquid: near-black, lit only along its ridges, leaning gently toward the pointer.
  float l = liquid(uv * 1.5 + uMouse * 0.06, t);
  vec3 col = vec3(0.008) + vec3(pow(l, 3.2)) * 0.2;
  col += vec3(smoothstep(0.6, 0.63, l) - smoothstep(0.63, 0.7, l)) * 0.035;
  col *= 1.0 - 0.45 * dot(uv, uv);

  // The monolith.
  vec3 ro = vec3(0.0, 0.0, 5.0);
  vec3 rd = normalize(vec3(uv - uCenter, -2.2));
  float d = 0.0, near = 1e3, dNear = 0.0;
  bool hit = false;
  for (int i = 0; i < 80; i++) {
    float s = map(ro + rd * d);
    if (s < near) { near = s; dNear = d; }
    if (s < 0.0005) { hit = true; break; }
    d += s;
    if (d > 9.0) break;
  }

  // Analytic edge antialiasing: a ray that just misses still covers part of the pixel.
  // Coverage falls from 1 to 0 across one pixel's footprint at the closest approach.
  float footprint = 1.5 * dNear / (2.2 * uRes.y);
  float cover = hit ? 1.0 : 1.0 - smoothstep(0.0, footprint, near);
  col += vec3(exp(-near * 7.0)) * 0.05;

  if (cover > 0.0) {
    vec3 p = ro + rd * (hit ? d : dNear);
    vec3 n = normalAt(p);
    vec3 r = reflect(rd, n);
    vec3 L = normalize(vec3(-0.5, 0.8, 0.6));
    // Low frequency on purpose: across a rounded edge the reflection direction sweeps fast,
    // and a detailed reflection would break into bands there.
    float env = liquid(r.xy * 0.5 + r.z * 0.35, t);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
    float spec = pow(max(dot(reflect(-L, n), -rd), 0.0), 60.0);
    vec3 slab = vec3(0.016) + vec3(pow(env, 2.2)) * 0.55 + fres * 0.45 + spec * 0.7 + max(dot(n, L), 0.0) * 0.05;
    col = mix(col, slab, cover);
  }

  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * (2.0 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}`;

const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

/** Native resolution up to this device pixel ratio: beyond 2x the extra pixels are not visible on this scene. */
const MAX_DPR = 2;
/** Most canvas pixels drawn per frame. A 1440x900 retina hero lands near 1.3x CSS resolution. */
const MAX_PIXELS = 2_200_000;
/** Never drop below this, however slow the GPU: under it the monolith edge visibly softens. */
const MIN_PIXELS = 500_000;
/** Frames timed after each (re)size to decide whether this GPU keeps up. */
const PROBE_FRAMES = 40;
/** Average frame time above which the pixel budget is halved (well under 40fps). */
const SLOW_FRAME_MS = 26;
/** Pointer smoothing per frame: lower is lazier. */
const MOUSE_EASE = 0.05;
/** Frozen time for the reduced-motion still: a composed moment, monolith turned toward the light. */
const STILL_TIME = 9;
/** Below this width (phones) the field is drawn once, still, instead of animated. */
const ANIMATE_FROM = '(min-width: 48rem)';

type Uniforms = Record<'uRes' | 'uTime' | 'uMouse' | 'uCenter', WebGLUniformLocation | null>;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  console.warn('[hero-field] shader did not compile:', gl.getShaderInfoLog(shader));
  return null;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.warn('[hero-field] program did not link:', gl.getProgramInfoLog(program));
  return null;
}

function setupQuad(gl: WebGLRenderingContext, program: WebGLProgram): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
}

/** Where the monolith stands: right of the text on landscape screens, centred behind it otherwise. */
function monolithCenter(width: number, height: number): [number, number] {
  const aspect = width / height;
  // Portrait: standing at the right edge, partly cut by it, beside the name rather than under the text.
  return aspect > 1.15 ? [aspect * 0.26, 0] : [aspect * 0.42, 0.06];
}

function start(host: HTMLElement, canvas: HTMLCanvasElement, still: boolean): void {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const program = createProgram(gl);
  if (!program) return;
  gl.useProgram(program);
  setupQuad(gl, program);

  const u: Uniforms = {
    uRes: gl.getUniformLocation(program, 'uRes'),
    uTime: gl.getUniformLocation(program, 'uTime'),
    uMouse: gl.getUniformLocation(program, 'uMouse'),
    uCenter: gl.getUniformLocation(program, 'uCenter'),
  };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let frame = 0;
  let visible = true;
  let lost = false;
  let budget = MAX_PIXELS;
  let probe = { frames: 0, since: 0 };
  const t0 = performance.now();

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, MAX_DPR, Math.sqrt(budget / Math.max(1, width * height)));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform2f(u.uCenter, ...monolithCenter(width, height));
    if (still) draw(STILL_TIME);
  };

  const draw = (time: number) => {
    mouse.x += (mouse.tx - mouse.x) * MOUSE_EASE;
    mouse.y += (mouse.ty - mouse.y) * MOUSE_EASE;
    gl.uniform1f(u.uTime, time);
    gl.uniform2f(u.uMouse, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /** Times the first frames at the current size; a GPU that cannot keep up gets half the pixels, and is timed again. */
  const measure = (now: number) => {
    if (probe.frames > PROBE_FRAMES) return;
    if (probe.frames === 0) probe = { frames: 1, since: now };
    else probe = { ...probe, frames: probe.frames + 1 };
    if (probe.frames <= PROBE_FRAMES) return;
    const average = (now - probe.since) / (PROBE_FRAMES - 1);
    if (average > SLOW_FRAME_MS && budget > MIN_PIXELS) {
      budget = Math.max(MIN_PIXELS, budget / 2);
      probe = { frames: 0, since: 0 };
      resize();
    }
  };

  const loop = () => {
    const now = performance.now();
    draw((now - t0) / 1000);
    measure(now);
    frame = requestAnimationFrame(loop);
  };

  const run = () => {
    cancelAnimationFrame(frame);
    // A pause (tab hidden, hero off-screen) would read as one very slow frame: restart any unfinished timing.
    if (probe.frames <= PROBE_FRAMES) probe = { frames: 0, since: 0 };
    if (!still && !lost && visible && !document.hidden) frame = requestAnimationFrame(loop);
  };

  new ResizeObserver(resize).observe(host);
  // ponytail: a lost context is not restored; the static scene takes over for the rest of the visit.
  // Rebuild the program on 'webglcontextrestored' if GPU resets turn out to be common.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
    host.removeAttribute('data-ready');
  });

  resize();
  host.setAttribute('data-ready', '');
  if (still) return;

  window.addEventListener(
    'pointermove',
    (event) => {
      mouse.tx = (event.clientX / innerWidth) * 2 - 1;
      mouse.ty = -((event.clientY / innerHeight) * 2 - 1);
    },
    { passive: true },
  );
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    run();
  }).observe(host);
  document.addEventListener('visibilitychange', run);
  run();
}

function init(): void {
  const host = document.querySelector<HTMLElement>('[data-hero-field]');
  const canvas = host?.querySelector('canvas');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!host || !canvas || saveData) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia(ANIMATE_FROM).matches;
  try {
    start(host, canvas, still);
  } catch (error) {
    // The static rendition stays in place; nothing else depends on the field.
    console.warn('[hero-field] disabled:', error);
  }
}

// Never compete with the first paint: wait for load, then for an idle moment.
const whenIdle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
if (document.readyState === 'complete') whenIdle(init);
else addEventListener('load', () => whenIdle(init), { once: true });
