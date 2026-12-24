/* De baby in 3D. De modellen zijn zelf geboetseerd met tools/baby3d en staan in modellen/<week>.bin (gzip):
   'BABY', aantal punten, aantal driehoeken, schaal, dan plaats (int16), richting (int8), kleur met schaduw (uint8), driehoeken (uint16). */
export const MODELS = [5, 6, 7, 8, 10, 12, 14, 17, 20, 24, 28, 32, 36, 40];
export const modelFor = week => (week < 5 ? null : MODELS.reduce((a, b) => (Math.abs(b - week) < Math.abs(a - week) ? b : a)));

const VERTEX = `attribute vec3 p, n; attribute vec4 c; uniform mat3 turn; uniform vec3 view; varying vec3 N, P; varying vec4 C;
void main() { P = turn * p; P.y += view.z; N = turn * n; C = c; float w = 3.6 - P.z; gl_Position = vec4(P.xy * view.xy, -P.z * .2 * w, w); }`;
const FRAGMENT = `precision highp float; varying vec3 N, P; varying vec4 C;
void main() {
  vec3 n = normalize(N), e = normalize(vec3(0., 0., 3.6) - P), a = C.rgb * C.rgb; float ao = C.a;
  vec3 L = normalize(vec3(-.45, .75, .65)), K = normalize(vec3(.8, -.1, .35)), B = normalize(vec3(.3, .5, -.9));
  vec3 soft = vec3(.55, .28, .22), wrap = clamp((vec3(dot(n, L)) + soft) / (1. + soft), 0., 1.);
  vec3 c = a * (wrap * vec3(1.25, 1.12, 1.02) * mix(.55, 1., ao) + vec3(.34, .17, .20) * (dot(n, K) * .5 + .5) * ao + vec3(.16, .12, .17) * ao);
  c += vec3(1., .42, .36) * pow(1. - max(dot(n, e), 0.), 3.) * (.25 + .5 * max(dot(n, B) + .3, 0.)) * mix(.4, 1., ao);
  float s = max(dot(n, normalize(L + e)), 0.); c += vec3(1., .93, .88) * (pow(s, 38.) * .13 + pow(s, 9.) * .05) * ao;
  gl_FragColor = vec4(sqrt(c / (1. + c * .12)), 1.);
}`;

let canvas, gl, program, buffers, count = 0, shown = null, wanted = null, frame = 0, last = 0;
let yaw = -.6, pitch = 0, spin = 0, zoom = 1, held = false, touched = 0, reach = 1;
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
const pointers = new Map();

export const possible = () => 'DecompressionStream' in window && 'WebGLRenderingContext' in window;

function start() {
  gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return false;
  program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  buffers = [0, 1, 2, 3].map(() => gl.createBuffer());
  return true;
}
async function load(week) {
  wanted = week;
  if (shown === week) return;
  canvas.classList.add('loading');
  try {
    const r = await fetch(`modellen/${week}.bin`);
    if (!r.ok) throw new Error(`Model ${week}: ${r.status}`);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if (wanted !== week) return;
    const d = new DataView(b), points = d.getUint32(4, true), faces = d.getUint32(8, true);
    if (d.getUint32(0) !== 0x42414259) throw new Error('Geen model');
    let at = 16;
    const attribute = (i, name, size, type, bytes, step, norm = true) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, at, bytes), gl.STATIC_DRAW);
      const l = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, type, norm, step, 0);
      at += bytes; at += (4 - (at % 4)) % 4;
    };
    // De verste afstand tot de draaias bepaalt hoe groot de baby in beeld past.
    const pos = new Int16Array(b, at, points * 3);
    reach = 0;
    for (let i = 0; i < pos.length; i += 3) reach = Math.max(reach, Math.hypot(pos[i], pos[i + 2]) / 32767);
    attribute(0, 'p', 3, gl.SHORT, points * 6, 0);
    attribute(1, 'n', 3, gl.BYTE, points * 4, 4);
    attribute(2, 'c', 4, gl.UNSIGNED_BYTE, points * 4, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[3]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, at, faces * 6), gl.STATIC_DRAW);
    if (!touched) yaw = week < 8 ? -.25 : -.6; // een embryo zie je het best van opzij
    count = faces * 3; shown = week;
    canvas.classList.remove('loading', 'failed');
    wake();
  } catch (e) {
    console.warn(e.message);
    if (wanted === week) { canvas.classList.remove('loading'); canvas.classList.add('failed'); count = 0; shown = null; wake(); }
  }
}
function draw(t) {
  frame = 0;
  if (!canvas.isConnected || document.hidden) return;
  const dt = Math.min(.05, (t - last) / 1000 || 0);
  last = t;
  const idle = !held && t - touched > 2500 && !still.matches;
  if (!held) { yaw += spin * dt; spin *= Math.exp(-3 * dt); if (Math.abs(spin) < .02) spin = 0; }
  if (idle) yaw += .16 * dt;
  const ratio = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
  if (w && h) {
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (count) {
      // Iets achterover, zodat de baby lijkt te zweven; dan draaien en kantelen.
      const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), lean = .2, cl = Math.cos(lean), sl = Math.sin(lean);
      const m = [[c * cl, -c * sl, s], [sl, cl, 0], [-s * cl, s * sl, c]];
      const r = [m[0], m[1].map((x, i) => cp * x - sp * m[2][i]), m[1].map((x, i) => sp * x + cp * m[2][i])];
      gl.uniformMatrix3fv(gl.getUniformLocation(program, 'turn'), false, [0, 1, 2].flatMap(i => [r[0][i], r[1][i], r[2][i]]));
      const fit = Math.min(3.05, 2.9 * (w / h) / Math.min(1, reach + .12)) * zoom;
      gl.uniform3f(gl.getUniformLocation(program, 'view'), fit * h / w, fit, still.matches ? 0 : Math.sin(t / 1700) * .012);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    }
  }
  if (count && !still.matches || held || spin) frame = requestAnimationFrame(draw);
}
export function wake() { if (canvas && gl && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); } }

function listen() {
  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.setPointerCapture(e.pointerId);
    held = true; spin = 0; touched = performance.now(); wake();
  });
  canvas.addEventListener('pointermove', e => {
    const from = pointers.get(e.pointerId);
    if (!from) return;
    const big = canvas.classList.contains('big');
    const dx = e.clientX - from[0], dy = e.clientY - from[1], t = performance.now();
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== e.pointerId)[1];
      const gap = p => Math.hypot(p[0] - other[0], p[1] - other[1]);
      if (big) zoom = Math.min(3, Math.max(.8, zoom * gap([e.clientX, e.clientY]) / Math.max(1, gap(from))));
    } else {
      yaw += dx * .011;
      spin = dx * .011 / Math.max(.008, (t - touched) / 1000) * .6;
      if (big || e.pointerType === 'mouse') pitch = Math.min(.9, Math.max(-.9, pitch + dy * .008));
    }
    touched = t;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const up = e => { pointers.delete(e.pointerId); if (!pointers.size) { held = false; if (performance.now() - touched > 80) spin = 0; touched = performance.now(); } };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => {
    const step = { ArrowLeft: -.25, ArrowRight: .25 }[e.key];
    if (step) { yaw += step; touched = performance.now(); wake(); e.preventDefault(); }
  });
  canvas.addEventListener('wheel', e => { if (canvas.classList.contains('big')) { zoom = Math.min(3, Math.max(.8, zoom * Math.exp(-e.deltaY * .0015))); wake(); e.preventDefault(); } }, { passive: false });
  // Het geheugen van de grafische kaart kan verloren gaan als de app lang op de achtergrond staat.
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); count = 0; shown = null; });
  canvas.addEventListener('webglcontextrestored', () => { if (start() && wanted) load(wanted); });
  document.addEventListener('visibilitychange', wake);
  still.addEventListener('change', wake);
  addEventListener('resize', wake);
}

// Steeds hetzelfde doek, ook als de pagina opnieuw wordt opgebouwd: zo begint het draaien niet telkens opnieuw.
export function babyCanvas(week, big = false) {
  const model = modelFor(week);
  if (!model || !possible()) return null;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    if (!start()) { canvas = undefined; gl = null; return null; }
    listen();
  }
  if (big !== canvas.classList.contains('big')) { zoom = 1; pitch = 0; }
  canvas.className = ['womb', big && 'big', canvas.classList.contains('loading') && 'loading', canvas.classList.contains('failed') && 'failed'].filter(Boolean).join(' ');
  canvas.setAttribute('aria-label', `Model van een baby rond week ${model}. Sleep of gebruik de pijltjes om te draaien.`);
  load(model);
  requestAnimationFrame(wake);
  return canvas;
}

// Alle modellen klaarzetten voor gebruik zonder internet, rustig op de achtergrond (samen ongeveer 4 MB).
export async function prefetch() {
  if (!possible() || navigator.connection?.saveData || !navigator.serviceWorker?.controller) return;
  const have = new Set((await (await caches.open('zwanger-3d-1')).keys()).map(r => new URL(r.url).pathname.split('/').pop()));
  for (const m of MODELS) if (!have.has(`${m}.bin`)) await (await fetch(`modellen/${m}.bin`)).arrayBuffer();
}
