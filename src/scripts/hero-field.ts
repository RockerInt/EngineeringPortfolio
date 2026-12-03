/**
 * The home hero's field: a dark liquid surface (domain-warped noise) and a monolith raymarched
 * in front of it, reflecting the liquid. One full-screen fragment shader, raw WebGL 1, no library.
 *
 * Progressive enhancement only: the host element already shows a static CSS rendition of the same
 * scene. This script fades the canvas in over it when, and only when, everything below holds:
 * a wide-enough viewport, no Save-Data, a WebGL context, and a shader that compiles.
 * It renders at a reduced resolution, pauses off-screen and in hidden tabs, and with reduced
 * motion draws a single still frame and listens to nothing.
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
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.012;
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
  float d = 0.0, near = 1e3;
  bool hit = false;
  for (int i = 0; i < 64; i++) {
    float s = map(ro + rd * d);
    near = min(near, s);
    if (s < 0.001) { hit = true; break; }
    d += s;
    if (d > 9.0) break;
  }

  if (hit) {
    vec3 p = ro + rd * d;
    vec3 n = normalAt(p);
    vec3 r = reflect(rd, n);
    vec3 L = normalize(vec3(-0.5, 0.8, 0.6));
    float env = liquid(r.xy * 1.3 + r.z, t);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
    float spec = pow(max(dot(reflect(-L, n), -rd), 0.0), 60.0);
    col = vec3(0.016) + vec3(pow(env, 2.2)) * 0.55 + fres * 0.45 + spec * 0.7 + max(dot(n, L), 0.0) * 0.05;
  } else {
    col += vec3(exp(-near * 7.0)) * 0.05;
  }

  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * (2.0 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}`;

const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

/** Canvas pixels per CSS pixel. The liquid is soft by nature; 0.75 keeps the monolith edge clean and a laptop GPU cool. */
const RENDER_SCALE = 0.75;
/** Pointer smoothing per frame: lower is lazier. */
const MOUSE_EASE = 0.05;
/** Frozen time for the reduced-motion still: a composed moment, monolith turned toward the light. */
const STILL_TIME = 9;
const MIN_WIDTH = '(min-width: 48rem)';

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
  return aspect > 1.15 ? [aspect * 0.26, 0] : [0, 0.05];
}

function start(host: HTMLElement, canvas: HTMLCanvasElement): void {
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
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let frame = 0;
  let visible = true;
  let lost = false;
  const t0 = performance.now();

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(width * RENDER_SCALE));
    canvas.height = Math.max(1, Math.round(height * RENDER_SCALE));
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

  const loop = () => {
    draw((performance.now() - t0) / 1000);
    frame = requestAnimationFrame(loop);
  };

  const run = () => {
    cancelAnimationFrame(frame);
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
  if (!host || !canvas || saveData || !matchMedia(MIN_WIDTH).matches) return;
  try {
    start(host, canvas);
  } catch (error) {
    // The static rendition stays in place; nothing else depends on the field.
    console.warn('[hero-field] disabled:', error);
  }
}

// Never compete with the first paint: wait for load, then for an idle moment.
const whenIdle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
if (document.readyState === 'complete') whenIdle(init);
else addEventListener('load', () => whenIdle(init), { once: true });
