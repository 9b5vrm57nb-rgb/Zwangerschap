/* De baby in 3D. De modellen zijn zelf geboetseerd en belicht met tools/baby3d (Python en Blender). Per periode:
   modellen/<week>.bin   gzip: 'BAB2', aantal punten, aantal driehoeken, schaal, dan plaats (int16), richting en openheid (int8), plaats in de textuur (uint16), driehoeken (uint16)
   modellen/<week>.webp  huid met het licht erin (wortel van de lichtsterkte, bereik tot 2,2)
   modellen/<week>n.webp richting van het oppervlak, voor de glans
   modellen/wand.webp    de baarmoeder rondom */
export const MODELS = [5, 6, 7, 8, 10, 12, 14, 17, 20, 24, 28, 32, 36, 40];
export const modelFor = week => (week < 5 ? null : MODELS.reduce((a, b) => (Math.abs(b - week) < Math.abs(a - week) ? b : a)));

// Kleurbehandeling zoals in film (benadering van AgX): felle plekken worden zacht in plaats van knallend.
const TONE = `vec3 tone(vec3 c) {
  c = mat3(.842479, .0423282, .0423756, .0784336, .878469, .0784336, .0792237, .0791661, .879143) * (c * 1.75);
  c = clamp((log2(max(c, 1e-6)) + 12.47393) / 16.5, 0., 1.); vec3 x = c * c, y = x * x;
  c = 15.5 * y * x - 40.14 * y * c + 31.96 * y - 6.868 * x * c + .4298 * x + .1191 * c - .00232;
  c = pow(max(c, 0.), vec3(1.5)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l) * 1.22;
  return clamp(mat3(1.19688, -.0528969, -.0529716, -.0980209, 1.1519, -.0980434, -.0990297, -.0989612, 1.15107) * c, 0., 1.);
}`;
const VERTEX = `attribute vec3 p; attribute vec4 n; attribute vec2 t; uniform mat3 turn, base; uniform vec3 view; varying vec2 T; varying vec3 P, N; varying float open;
void main() { vec3 q = turn * (base * p); q.y += view.z; P = q; N = n.xyz; open = n.w; T = t; float w = 2.95 - q.z; gl_Position = vec4(q.xy * view.xy, -q.z * .25 * w, w); }`;
const FRAGMENT = `precision highp float; varying vec2 T; varying vec3 P, N; varying float open; uniform sampler2D skin, bumps; uniform mat3 turn, base; ${TONE}
vec3 shine(vec3 l, vec3 n, vec3 e, vec3 k) {
  l = turn * normalize(l); float q = max(dot(n, normalize(l + e)), 0.);
  return k * smoothstep(-.05, .35, dot(n, l)) * (pow(q, 70.) * .34 + pow(q, 16.) * .07);
}
void main() {
  vec3 a = texture2D(skin, T).rgb; a = a * a * 2.2;
  vec3 fine = texture2D(bumps, T).rgb * 2. - 1., n = normalize(turn * (base * normalize(mix(normalize(N), normalize(fine), .8)))), e = normalize(vec3(0., 0., 2.95) - P);
  // Plooien, oorschelp en vingers wat dieper.
  float o = smoothstep(.30, .92, open); a *= mix(vec3(.62, .36, .33), vec3(1.), o);
  a += mix(.25, 1., o) * (shine(vec3(-1.2, 2.2, 1.5), n, e, vec3(1., .9, .82)) + shine(vec3(2.1, .8, -1.), n, e, vec3(.9, .5, .36)) + shine(vec3(-2., -.2, -1.2), n, e, vec3(.7, .35, .28)));
  a += vec3(.154, .056, .042) * pow(1. - max(dot(n, e), 0.), 4.);
  gl_FragColor = vec4(tone(a), 1.);
}`;
const WALL_VERTEX = `attribute vec2 p; varying vec2 q; void main() { q = p; gl_Position = vec4(p, .999, 1.); }`;
const WALL_FRAGMENT = `precision highp float; varying vec2 q; uniform sampler2D wall; uniform mat3 turn; uniform vec2 wide; ${TONE}
void main() {
  vec3 d = normalize(vec3(q * wide, -1.)) * turn, a = texture2D(wall, vec2(atan(d.x, -d.z) / 6.2831853 + .5, .5 - asin(clamp(d.y, -1., 1.)) / 3.14159265)).rgb;
  gl_FragColor = vec4(tone(a * a * .17 * (1. - .33 * dot(q, q))), 1.);
}`;
// Matrices per rij. BASE: van Blender (z omhoog) naar het scherm, met de stand waarin het licht is berekend.
const times = (a, b) => a.map((_, i) => { const r = Math.floor(i / 3) * 3, c = i % 3; return a[r] * b[c] + a[r + 1] * b[3 + c] + a[r + 2] * b[6 + c]; });
const columns = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const about = { z: a => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1], y: a => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], x: a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)] };
const BASE = times([1, 0, 0, 0, 0, 1, 0, -1, 0], times(about.z(-.75), about.y(-.2)));

let canvas, gl, program, wall, buffers, textures, wallReady = false, count = 0, shown = null, wanted = null, frame = 0, last = 0;
let yaw = .1, pitch = 0, spin = 0, zoom = 1, held = false, touched = 0, reach = 1;
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
const pointers = new Map();

export const possible = () => 'DecompressionStream' in window && 'WebGLRenderingContext' in window;

function build(vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Beeld: ${gl.getProgramInfoLog(p)}`);
  return p;
}
function start() {
  gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return false;
  try { program = build(VERTEX, FRAGMENT); wall = build(WALL_VERTEX, WALL_FRAGMENT); } catch (e) { console.warn(e.message); return false; }
  buffers = [0, 1, 2, 3, 4].map(() => gl.createBuffer());
  textures = [0, 1, 2].map(() => gl.createTexture());
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers[4]);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  wallReady = false;
  picture('modellen/wand.webp').then(i => { paint(2, i); wallReady = true; wake(); }).catch(e => console.warn(e.message));
  return true;
}
const get = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
async function picture(url) {
  const blob = await (await get(url)).blob();
  return createImageBitmap(blob, { colorSpaceConversion: 'none' }).catch(() => createImageBitmap(blob));
}
function paint(unit, image) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 2 ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
  if (unit < 2) gl.generateMipmap(gl.TEXTURE_2D);
  else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
async function load(week) {
  wanted = week;
  if (shown === week) return;
  canvas.classList.add('loading');
  try {
    const [b, skin, bumps] = await Promise.all([
      get(`modellen/${week}.bin`).then(r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
      picture(`modellen/${week}.webp`), picture(`modellen/${week}n.webp`)]);
    if (wanted !== week) return;
    const d = new DataView(b), points = d.getUint32(4, true), faces = d.getUint32(8, true);
    if (d.getUint32(0) !== 0x42414232) throw new Error('Geen model');
    let at = 16;
    const fill = (i, bytes, target = gl.ARRAY_BUFFER) => {
      gl.bindBuffer(target, buffers[i]);
      gl.bufferData(target, new Uint8Array(b, at, bytes), gl.STATIC_DRAW);
      at += bytes; at += (4 - (at % 4)) % 4;
    };
    // De verste afstand tot de draaias (z in Blender) bepaalt hoe groot de baby in beeld past.
    const pos = new Int16Array(b, at, points * 3);
    reach = 0;
    for (let i = 0; i < pos.length; i += 3) reach = Math.max(reach, Math.hypot(pos[i], pos[i + 1]) / 32767);
    fill(0, points * 6); fill(1, points * 4); fill(2, points * 4); fill(3, faces * 6, gl.ELEMENT_ARRAY_BUFFER);
    paint(0, skin); paint(1, bumps);
    if (!touched) yaw = week < 8 ? .55 : .1; // een embryo zie je het best van opzij
    count = faces * 3; shown = week;
    canvas.classList.remove('loading', 'failed');
    wake();
  } catch (e) {
    console.warn(e.message);
    if (wanted === week) { canvas.classList.remove('loading'); canvas.classList.add('failed'); count = 0; shown = null; wake(); }
  }
}
function attribute(p, name, i, size, type) {
  const l = gl.getAttribLocation(p, name);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
  gl.enableVertexAttribArray(l);
  gl.vertexAttribPointer(l, size, type, type !== gl.FLOAT, 0, 0);
}
const uniform = (p, kind, name, ...v) => gl[`uniform${kind}`](gl.getUniformLocation(p, name), ...v);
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
    // De baby hangt stil in het licht; wij draaien eromheen, met de wand erbij.
    const turn = times(about.x(pitch), about.y(yaw)), rows = columns(turn);
    const fit = Math.min(2.6, 2.35 * (w / h) / Math.min(1, reach + .1)) * zoom, x = fit * h / w;
    if (wallReady) {
      gl.useProgram(wall);
      gl.disable(gl.DEPTH_TEST);
      attribute(wall, 'p', 4, 2, gl.FLOAT);
      uniform(wall, 'Matrix3fv', 'turn', false, rows);
      uniform(wall, '2f', 'wide', 1.3 / x, 1.3 / fit);
      uniform(wall, '1i', 'wall', 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
    }
    if (count) {
      gl.useProgram(program);
      attribute(program, 'p', 0, 3, gl.SHORT); attribute(program, 'n', 1, 4, gl.BYTE); attribute(program, 't', 2, 2, gl.UNSIGNED_SHORT);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[3]);
      uniform(program, 'Matrix3fv', 'turn', false, rows);
      uniform(program, 'Matrix3fv', 'base', false, columns(BASE));
      uniform(program, '3f', 'view', x, fit, still.matches ? 0 : Math.sin(t / 1700) * .012);
      uniform(program, '1i', 'skin', 0); uniform(program, '1i', 'bumps', 1);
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

// Dit model en de volgende twee klaarzetten voor gebruik zonder internet (elk ongeveer 900 kB).
export async function prefetch(week) {
  if (!possible() || navigator.connection?.saveData || !navigator.serviceWorker?.controller) return;
  const i = MODELS.indexOf(modelFor(week) ?? MODELS[0]);
  const have = new Set((await (await caches.open('zwanger-3d-2')).keys()).map(r => new URL(r.url).pathname.split('/').pop()));
  for (const m of MODELS.slice(i, i + 3)) for (const f of [`${m}.bin`, `${m}.webp`, `${m}n.webp`]) if (!have.has(f)) await (await fetch(`modellen/${f}`)).arrayBuffer();
}
