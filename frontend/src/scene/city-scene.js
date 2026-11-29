// Taleh City 3D scene — ported 1:1 from the Claude Design block-out (city-scene.js).
// Only the imports changed: three.js now comes from npm instead of esm.sh.
// The scene layout (districts, roads, buildings) lives here; all CV text comes from Strapi.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function noiseTex(size, fn, repeat, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), img = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const [r, g, b] = fn(i, j); const k = (j * size + i) * 4; img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
let _ns = 1; const nrnd = () => { _ns = (_ns * 16807) % 2147483647; return _ns / 2147483647; };
function lumpy(geo, amt, seed) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + amt * (Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 + seed * 2) + 0.6 * Math.sin(z * 4.3 + x * 1.7)); p.setXYZ(i, x * n, y * n, z * n); } geo.computeVertexNormals(); return geo; }
function crownGeo() { const s = (r, x, y, z) => new THREE.SphereGeometry(r, 12, 9).translate(x, y, z); return lumpy(mergeGeometries([s(1.25, 0, 0, 0), s(0.95, 0.8, 0.25, 0.2), s(0.9, -0.7, 0.35, -0.35), s(0.85, 0.1, 0.95, 0.05), s(0.8, 0.2, 0.1, -0.85), s(0.75, -0.2, 0.2, 0.85)]), 0.07, 1.3); }
function pineGeo() { return lumpy(mergeGeometries([new THREE.ConeGeometry(1.75, 2.4, 10).translate(0, -1.2, 0), new THREE.ConeGeometry(1.35, 2.1, 10).translate(0, 0.2, 0), new THREE.ConeGeometry(0.95, 1.9, 10).translate(0, 1.5, 0)]), 0.05, 2.1); }

// ---------- data ([P] = placeholder content) ----------
const DISTRICTS = [
  { id: 'park',         name: 'Central Park',             cx: 0,   cz: 0,   r: 26, lvl: 1.4, plot: 0x8CC46A, seed: 1 },
  { id: 'gate',         name: 'City Entrance',            cx: 26,  cz: 112, r: 12, lvl: 2.2, plot: 0xD8D2C4, seed: 10 },
  { id: 'education',    name: 'Education District',       cx: -64, cz: -50, r: 20, lvl: 4.6, plot: 0xC9C79E, seed: 2 },
  { id: 'business',     name: 'Business District',        cx: -80, cz: 12,  r: 21, lvl: 2.6, plot: 0xB7BEC6, seed: 3 },
  { id: 'innovation',   name: 'Innovation District',      cx: 58,  cz: -22, r: 21, lvl: 3.4, plot: 0xB2D2C6, seed: 4 },
  { id: 'tech',         name: 'Technology Park',          cx: 36,  cz: 64,  r: 19, lvl: 2.8, plot: 0xB6C2D0, seed: 5 },
  { id: 'construction', name: 'Construction District',    cx: 86,  cz: 32,  r: 16, lvl: 2.0, plot: 0xD9C49C, seed: 6 },
  { id: 'research',     name: 'R&D District',             cx: 12,  cz: -78, r: 17, lvl: 5.6, plot: 0xCFE0D0, seed: 7 },
  { id: 'residential',  name: 'Residential District',     cx: -46, cz: 72,  r: 20, lvl: 3.8, plot: 0xB8D59A, seed: 8 },
  { id: 'future',       name: 'Future Expansion Zone',    cx: 96,  cz: -68, r: 15, lvl: 2.4, plot: 0xDCE4EA, seed: 9 }
];
const byId = Object.fromEntries(DISTRICTS.map(d => [d.id, d]));
DISTRICTS.forEach(d => {
  const l = Math.hypot(d.cx, d.cz) || 1;
  d.rot = d.id === 'park' ? 0 : Math.atan2(-d.cx, -d.cz);
  d.inside = d.id === 'park' ? [10, 16] : d.id === 'gate' ? [28.2, 133] : [d.cx - d.cx / l * d.r * 0.62, d.cz - d.cz / l * d.r * 0.62];
});
const EDGES = [
  ['park', 'innovation', 7], ['park', 'research', -9], ['park', 'tech', 8], ['park', 'business', -6],
  ['gate', 'tech', 6], ['gate', 'residential', -8],
  ['business', 'education', 8], ['education', 'research', -10], ['research', 'future', 9], ['innovation', 'future', -8],
  ['innovation', 'construction', 7], ['construction', 'tech', -9], ['tech', 'residential', 10], ['business', 'residential', -8]
];
const RIVER = new THREE.CatmullRomCurve3([[-30, -170], [-26, -112], [-22, -66], [-31, -38], [-44, -12], [-41, 18], [-22, 42], [-7, 70], [-6, 104], [6, 170]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
const RIVER_PTS = RIVER.getPoints(320);
const LAKE = { x: -3, z: -7, r: a => 8.5 + 1.2 * Math.sin(3 * a) + 0.8 * Math.cos(5 * a + 1) };
const PONDS = [[-112, -18, 10], [128, 6, 12], [-96, 112, 11], [68, 118, 9]];
const HILLS = [[52, -58, 15, 8], [-62, -98, 16, 9], [-98, 46, 14, 7], [70, 66, 13, 6], [30, -42, 11, 5], [110, -4, 14, 8], [-112, -62, 16, 9], [74, 102, 13, 6], [-8, -42, 10, 5], [-104, -20, 10, 5], [120, 54, 14, 8], [-16, 128, 13, 7], [62, -100, 14, 7], [-70, 108, 12, 6], [-118, 80, 14, 8]];

const B = [
  { d: 'education', name: 'Qafqaz University — B.Sc. IT & Systems Eng.', year: 2011, x: -6, z: -6, w: 10, dd: 8, h: 9, c: 0xB8674A },
  { d: 'education', name: 'CCNA Institute — Cisco R&S + Security', year: 2015, x: 7, z: -7, w: 6, dd: 6, h: 5, c: 0xC98B5E },
  { d: 'education', name: 'TU Chemnitz — M.Sc. Web Engineering', year: 2018, x: -5, z: 6, w: 10, dd: 8, h: 14, c: 0x9E5A42 },
  { d: 'education', name: 'Learning Center — ongoing [P]', year: 2024, x: 7, z: 6, w: 6, dd: 7, h: 6, c: 0xD9A577 },
  { d: 'education', name: 'Monument — B.Sc. graduation 2016', year: 2016, x: 11, z: -1, kind: 'obelisk' },
  { d: 'education', name: 'Monument — M.Sc. graduation 2023', year: 2023, x: 1, z: 11, kind: 'obelisk' },
  { d: 'business', name: 'ATL Info Tech — Jr. Network Admin', year: 2016, x: -8, z: -8, w: 6, dd: 6, h: 7, c: 0x8FA6BA },
  { d: 'business', name: 'Teleport LLC — Network Specialist', year: 2017, x: 0, z: -8, w: 6, dd: 6, h: 9, c: 0x6E8BA6 },
  { d: 'business', name: 'Invia GmbH — Software Dev (student)', year: 2019, x: 8, z: -7, w: 6, dd: 7, h: 12, c: 0x7C97AE },
  { d: 'business', name: 'Tour Online AG — Full Stack Developer', year: 2020, x: -5, z: 6, w: 9, dd: 9, h: 24, c: 0x4F6B85 },
  { d: 'business', name: 'Field Engineering Depot — Freelance', year: 2022, x: 7, z: 7, w: 7, dd: 6, h: 6, c: 0x9AA9B5 },
  { d: 'business', name: 'Monument — first developer role 2019', year: 2019, x: 11, z: 0, kind: 'obelisk' },
  { d: 'innovation', name: 'Booking & Channel Platform', year: 2020, x: -6, z: -5, w: 9, dd: 9, h: 16, c: 0xE9EEF0, accent: 0x3FA7A0 },
  { d: 'innovation', name: 'Workflow Engine (M.Sc. thesis)', year: 2023, x: 7, z: -6, w: 7, dd: 7, h: 11, c: 0xE3ECEA, accent: 0x3FA7A0 },
  { d: 'innovation', name: 'Travel Data Pipelines', year: 2019, x: -6, z: 7, w: 8, dd: 6, h: 8, c: 0xDDE7E6, accent: 0x3FA7A0 },
  { d: 'innovation', name: 'Network Automation', year: 2017, x: 7, z: 7, w: 6, dd: 6, h: 6, c: 0xD5E2E0, accent: 0x3FA7A0 },
  { d: 'tech', name: 'Network Ops — Cisco, Zabbix', year: 2016, x: -8, z: -7, w: 7, dd: 6, h: 4, c: 0x7A93B0 },
  { d: 'tech', name: 'Data Center — MongoDB, MySQL, RabbitMQ', year: 2019, x: 3, z: -7, w: 13, dd: 7, h: 4, c: 0x5C7FA8 },
  { d: 'tech', name: 'DevOps Yard — Docker, K8s, AWS', year: 2019, x: -7, z: 6, w: 8, dd: 8, h: 6, c: 0x6C88AA },
  { d: 'tech', name: 'Backend Center — Node.js, C#/.NET, Python', year: 2019, x: 4, z: 3, w: 7, dd: 6, h: 9, c: 0x58779A },
  { d: 'tech', name: 'Frontend Center — Vue, React, TypeScript', year: 2020, x: 7, z: 9, w: 6, dd: 5, h: 7, c: 0x86A0BD },
  { d: 'research', name: 'AI Lab [P]', year: 2025, x: -6, z: -4, kind: 'dome', r: 6, c: 0xF4F4EF },
  { d: 'research', name: 'Architecture Lab [P]', year: 2025, x: 7, z: -5, kind: 'lab', r: 4, h: 9, c: 0xEDEFEA },
  { d: 'research', name: 'Open-Source Pavilion [P]', year: 2024, x: 0, z: 8, w: 12, dd: 5, h: 4, c: 0xF1F1EC, accent: 0x9FD3E0 },
  { d: 'residential', name: 'Home — hobbies [P]', year: 2011, x: -7, z: -7, kind: 'house', w: 6, dd: 6, h: 4, c: 0xE8C9A0 },
  { d: 'residential', name: 'Travel House [P]', year: 2011, x: 6, z: -7, kind: 'house', w: 6, dd: 6, h: 4, c: 0xEAD7B8 },
  { d: 'residential', name: 'Photography Studio [P]', year: 2011, x: -7, z: 6, kind: 'house', w: 6, dd: 6, h: 4, c: 0xE3BE95 },
  { d: 'residential', name: 'Community Park [P]', year: 2011, x: 6, z: 6, kind: 'park' },
  { d: 'construction', name: 'Site A — new side project [P]', year: 2025, done: 2027, x: -6, z: -5, w: 8, dd: 8, h: 14, c: 0xBDB6A8, kind: 'site' },
  { d: 'construction', name: 'Site B — learning a new language [P]', year: 2025, done: 2028, x: 7, z: -5, w: 6, dd: 6, h: 9, c: 0xC4BDAF, kind: 'site' },
  { d: 'construction', name: 'Site C — architecture deep-dive [P]', year: 2026, done: 2028, x: 0, z: 8, w: 9, dd: 6, h: 7, c: 0xB8B1A3, kind: 'site' },
  { d: 'future', name: 'Planned — specialization [P]', year: 2027, x: -6, z: -5, w: 8, dd: 8, h: 18, kind: 'ghost' },
  { d: 'future', name: 'Planned — product idea [P]', year: 2028, x: 7, z: -5, w: 6, dd: 6, h: 11, kind: 'ghost' },
  { d: 'future', name: 'Planned — long-term goal [P]', year: 2030, x: 0, z: 8, w: 9, dd: 6, h: 24, kind: 'ghost' }
];

// ---------- terrain ----------
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const _RD = new Float32Array(541 * 541).fill(-1);
function riverDist(x, z) { const i = Math.round(x + 270), j = Math.round(z + 270); if (i < 0 || j < 0 || i > 540 || j > 540) return riverDistRaw(x, z); const k = j * 541 + i; let v = _RD[k]; if (v < 0) v = _RD[k] = riverDistRaw(i - 270, j - 270); return v; }
function riverDistRaw(x, z) { let m = 1e9; for (let i = 0; i < RIVER_PTS.length; i++) { const p = RIVER_PTS[i], d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; } return Math.sqrt(m); }
function baseH(x, z) {
  const r = Math.hypot(x, z);
  let h = 3.4 + 1.8 * Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.4) + 0.9 * Math.sin((x + z) * 0.052) + 0.5 * Math.cos((x - z) * 0.081);
  h += sstep(125, 185, r) * (11 + 8 * Math.sin(x * 0.045) * Math.cos(z * 0.04) + 5 * Math.sin((x - z) * 0.03));
  h += sstep(-135, -205, z) * 26 * (0.65 + 0.35 * Math.sin(x * 0.05));
  for (const [hx, hz, hr, hh] of HILLS) { const dd = Math.hypot(x - hx, z - hz); if (dd < hr) h += hh * 1.8 * sstep(hr, 0, dd) * (0.85 + 0.15 * Math.sin(x * 0.3 + z * 0.2)); }
  return h;
}
function H(x, z) {
  let h = baseH(x, z);
  for (const d of DISTRICTS) { const w = 1 - sstep(d.r * 0.95, d.r + 15, Math.hypot(x - d.cx, z - d.cz)); if (w > 0) h += (d.lvl - h) * w; }
  const rw = 1 - sstep(4.5, 10.5, riverDist(x, z)); h += (-2.4 - h) * rw;
  for (const [px, pz, pr] of PONDS) { const w = 1 - sstep(pr * 0.7, pr + 5, Math.hypot(x - px, z - pz)); h += (-1.8 - h) * w; }
  const la = Math.atan2(z - LAKE.z, x - LAKE.x), lw = 1 - sstep(LAKE.r(la) - 1, LAKE.r(la) + 1.4, Math.hypot(x - LAKE.x, z - LAKE.z)); h += (-1.2 - h) * lw;
  return h;
}
function blob(d, k = 1) {
  const pts = [];
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = d.r * k * (1 + 0.11 * Math.sin(3 * a + d.seed) + 0.07 * Math.sin(5 * a + d.seed * 2.3)); pts.push([d.cx + Math.cos(a) * r, d.cz + Math.sin(a) * r]); }
  return pts;
}
const local = (d, x, z) => { const s = d.r / 19; x *= s * 0.95; z *= s * 0.95; const c = Math.cos(d.rot), n = Math.sin(d.rot); return [d.cx + x * c + z * n, d.cz - x * n + z * c]; };

function ribbon(pts, width, yOff, mat, closed) {
  const pos = [], uv = [], idx = [], n = pts.length; let acc = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[closed ? (i + 1) % n : Math.min(i + 1, n - 1)], o = pts[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)];
    if (i > 0) acc += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    uv.push(0, acc / width, 1, acc / width);
    const tx = q.x - o.x, tz = q.z - o.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l * width / 2, nz = tx / l * width / 2;
    pos.push(p.x + nx, p.y + yOff, p.z + nz, p.x - nx, p.y + yOff, p.z - nz);
  }
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
const offsetPts = (pts, off) => pts.map((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], tx = q.x - o.x, tz = q.z - o.z, l = Math.hypot(tx, tz) || 1; return new THREE.Vector3(p.x - tz / l * off, p.y, p.z + tx / l * off); });

function windowTex(cols, rows, seed) {
  const c = document.createElement('canvas'); c.width = cols * 8; c.height = rows * 10;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  let s = seed; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) if (rnd() < 0.62) { x.fillStyle = rnd() < 0.8 ? '#ffd58a' : '#fff1c9'; x.fillRect(q * 8 + 2, r * 10 + 3, 4, 5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
function facade(style, base, cols, rows, seed) {
  const cw = 16, ch = 20;
  const c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch;
  const e = document.createElement('canvas'); e.width = c.width; e.height = c.height;
  const x = c.getContext('2d'), y = e.getContext('2d');
  const col = new THREE.Color(base);
  x.fillStyle = '#' + (style === 'glass' ? col.clone().multiplyScalar(0.7) : col).getHexString(); x.fillRect(0, 0, c.width, c.height);
  y.fillStyle = '#000'; y.fillRect(0, 0, e.width, e.height);
  let s = seed + 1; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let r = 0; r < rows; r++) {
    if (style !== 'glass') { x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, r * ch + ch - 2, c.width, 2); }
    if (style === 'ribbon') { x.fillStyle = '#3E5064'; x.fillRect(0, r * ch + 5, c.width, 10); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(0, r * ch + 5, c.width, 2); }
    for (let q = 0; q < cols; q++) {
      const px = q * cw, py = r * ch, lit = rnd() < 0.55;
      if (style === 'glass') {
        const g = x.createLinearGradient(0, py, 0, py + ch); g.addColorStop(0, '#C3D8EA'); g.addColorStop(1, '#58748F');
        x.fillStyle = g; x.fillRect(px + 1, py + 1, cw - 2, ch - 2);
        if (lit) { y.fillStyle = rnd() < 0.7 ? '#ffd58a' : '#fff3d6'; y.fillRect(px + 2, py + 2, cw - 4, ch - 4); }
      } else if (style === 'ribbon') {
        if (lit) { y.fillStyle = '#ffd58a'; y.fillRect(px, py + 5, cw, 10); }
      } else {
        if (style === 'concrete' && rnd() < 0.4) continue;
        x.fillStyle = '#F4EFE6'; x.fillRect(px + 3, py + 3, cw - 6, ch - 6);
        x.fillStyle = '#3F4D5C'; x.fillRect(px + 4, py + 4, cw - 8, ch - 8);
        x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(px + 4, py + 4, cw - 8, 2);
        if (lit) { y.fillStyle = '#ffd58a'; y.fillRect(px + 4, py + 4, cw - 8, ch - 8); }
      }
    }
  }
  const mk = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return { map: mk(c), em: mk(e) };
}

class CityScene extends HTMLElement {
  connectedCallback() {
    if (this._init) return; this._init = true;
    Object.assign(this.style, { display: 'block', position: 'relative', width: '100%', height: '100%', overflow: 'hidden' });
    this.year = 2026; this.night = false; this.instant = false; this.cockpit = true;
    this.winMats = []; this.pickables = []; this.groups = []; this.queue = []; this.cars = []; this.beacons = [];
    this.build();
  }
  disconnectedCallback() { cancelAnimationFrame(this._raf); this._ro && this._ro.disconnect(); }
  emit(n, detail) { this.dispatchEvent(new CustomEvent(n, { detail, bubbles: true, composed: true })); }
  mark(mesh, b, d) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData = { district: d, building: b.name, year: b.year }; this.pickables.push(mesh); }

  build() {
    const W = this.clientWidth || 800, Hh = this.clientHeight || 600;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.setSize(W, Hh);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.72;
    r.domElement.style.display = 'block'; this.appendChild(r.domElement);
    this.tip = document.createElement('div');
    Object.assign(this.tip.style, { position: 'absolute', pointerEvents: 'none', padding: '7px 11px', borderRadius: '8px', background: 'rgba(20,24,30,0.9)', color: '#fff', font: '500 12px/1.3 system-ui, sans-serif', opacity: '0', transition: 'opacity .15s', whiteSpace: 'nowrap', zIndex: 2 });
    this.appendChild(this.tip);

    const sc = this.scene = new THREE.Scene();
    this.dayBg = new THREE.Color(0xC9DCE8); this.nightBg = new THREE.Color(0x0B1322);
    sc.background = null; sc.fog = new THREE.Fog(this.dayBg.clone(), 300, 820);
    const cam = this.camera = new THREE.PerspectiveCamera(32, W / Hh, 0.5, 2400);
    cam.position.set(39, 15, 163);
    const ctl = this.controls = new OrbitControls(cam, r.domElement);
    ctl.target.set(28.5, 6.5, 124); ctl.enableDamping = true; ctl.maxPolarAngle = 1.4; ctl.minPolarAngle = 0.45;
    ctl.minDistance = 16; ctl.maxDistance = 380; ctl.screenSpacePanning = false;
    ctl.addEventListener('start', () => { this.camGoal = null; this.userCam = true; if (this.ck) this.endCockpit(); });

    this.hemi = new THREE.HemisphereLight(0xdfeeff, 0x6b7f55, 0.55); sc.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
    sun.position.set(110, 120, 70); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3;
    const sunDir = sun.position.clone().normalize();
    const mkSky = () => { const s = new Sky(); s.scale.setScalar(2000); const u = s.material.uniforms; u.turbidity.value = 5.5; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82; return s; };
    this.sky = mkSky(); this.sky.material.uniforms.sunPosition.value.copy(sunDir); sc.add(this.sky);
    const pm = new THREE.PMREMGenerator(r), envSky = mkSky(), envScene = new THREE.Scene(); envScene.add(envSky);
    envSky.material.uniforms.sunPosition.value.copy(sunDir); this.envDay = pm.fromScene(envScene).texture;
    envSky.material.uniforms.sunPosition.value.set(0.4, -0.08, 0.6).normalize(); envSky.material.uniforms.rayleigh.value = 0.4; this.envNight = pm.fromScene(envScene).texture;
    sc.environment = this.envDay;
    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(sc, cam));
    try { this.ao = new GTAOPass(sc, cam, W, Hh); this.ao.updateGtaoMaterial({ radius: 1.6, distanceFallOff: 1, thickness: 1.2, scale: 1.1 }); this.composer.addPass(this.ao); } catch (e) { this.ao = null; }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(W, Hh), 0.12, 0.5, 0.9); this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 420 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.4; sc.add(sun);

    this.buildRoads();
    { let best = this.entry.pts[0]; this.entry.pts.forEach(p => { if (Math.abs(p.z - 156) < Math.abs(best.z - 156)) best = p; });
      const tgt = new THREE.Vector3(33, byId.gate.lvl + 5, 124);
      const dir = new THREE.Vector3(best.x - 28.5, 0, best.z - 124).normalize(), pos = tgt.clone().addScaledVector(dir, 62); pos.x += 4;
      pos.y = Math.max(tgt.y + 19, H(pos.x, pos.z) + 10);
      this.gateCam = { target: tgt, pos, dist: pos.distanceTo(tgt) };
      cam.position.copy(pos); ctl.target.copy(tgt); }
    this.buildTerrain();
    this.buildRiver();
    this.buildRoadMeshes();
    this.buildDistrictPads();
    this.buildGate();
    this.buildPark();
    B.forEach((b, i) => this.buildBuilding(b, i));
    this.buildForest();
    this.buildSky();
    this.buildAvatar();

    this.ring = new THREE.Mesh(new THREE.TorusGeometry(16, 0.35, 8, 64), new THREE.MeshBasicMaterial({ color: 0xFF7A2F, transparent: true, opacity: 0.9 }));
    this.ring.rotation.x = Math.PI / 2; this.ring.visible = false; sc.add(this.ring);

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    const pick = e => {
      const rc = r.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
      ray.setFromCamera(ptr, cam);
      const hit = ray.intersectObjects(this.pickables, false).find(h => h.object.visible && (!h.object.parent || h.object.parent.visible !== false));
      return { hit, rc };
    };
    let down = null;
    r.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    r.domElement.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const { hit } = pick(e); if (!hit) return;
      const u = hit.object.userData;
      this.emit('city-select', { district: u.district, building: u.building || null });
      this.goTo(u.district);
    });
    let last = 0;
    r.domElement.addEventListener('pointermove', e => {
      const now = performance.now(); if (now - last < 50) return; last = now;
      const { hit, rc } = pick(e);
      if (hit) {
        const u = hit.object.userData;
        this.tip.textContent = u.building ? u.building + (u.year ? '  ·  ' + u.year : '') : u.name;
        this.tip.style.left = (e.clientX - rc.left + 14) + 'px'; this.tip.style.top = (e.clientY - rc.top + 14) + 'px';
        this.tip.style.opacity = '1'; r.domElement.style.cursor = 'pointer';
      } else { this.tip.style.opacity = '0'; r.domElement.style.cursor = 'grab'; }
    });
    r.domElement.addEventListener('pointerleave', () => { this.tip.style.opacity = '0'; });
    this._ro = new ResizeObserver(() => { const w = this.clientWidth, h = this.clientHeight; if (!w || !h) return; r.setSize(w, h); this.composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (this.intro && !this.userCam) this.introView(); });
    this._ro.observe(this);
    this.clock = new THREE.Clock();
    this.setYear(this.year, true);
    this.plan = this.makePlan();
    const loop = () => { this._raf = requestAnimationFrame(loop); this.tick(Math.min(this.clock.getDelta(), 0.05)); };
    loop();
    this.ready = true; this.emit('city-ready', {});
  }

  // ---- road network (data + heights), before terrain so terrain can flatten under it ----
  buildRoads() {
    const blobR = (d, a) => d.r * (1 + 0.11 * Math.sin(3 * a + d.seed) + 0.07 * Math.sin(5 * a + d.seed * 2.3));
    this.blobR = blobR;
    const HUB_ANG = { gate: -95, tech: -146, park: 82, residential: -58, business: 36, education: 4, research: 47, innovation: -126, construction: -79, future: 93 };
    DISTRICTS.forEach(d => { const a = HUB_ANG[d.id] * Math.PI / 180, rr = blobR(d, a) * 1.05 + 3; d.hub = [d.cx + Math.cos(a) * rr, d.cz + Math.sin(a) * rr]; });
    const avoid = pts => {
      for (let it = 0; it < 6; it++) {
        for (let i = 3; i < pts.length - 3; i++) {
          const p = pts[i];
          DISTRICTS.forEach(D => { const a = Math.atan2(p.z - D.cz, p.x - D.cx), R = blobR(D, a) * 1.05 + 5.5, dd = Math.hypot(p.x - D.cx, p.z - D.cz); if (dd < R) { p.x = D.cx + Math.cos(a) * R; p.z = D.cz + Math.sin(a) * R; } });
        }
        for (let pass = 0; pass < 2; pass++) { const c = pts.map(p => [p.x, p.z]); for (let i = 1; i < pts.length - 1; i++) { pts[i].x = (c[i - 1][0] + c[i][0] * 2 + c[i + 1][0]) / 4; pts[i].z = (c[i - 1][1] + c[i][1] * 2 + c[i + 1][1]) / 4; } }
      }
      const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p.x, 0, p.z)), false, 'centripetal');
      return cv.getSpacedPoints(Math.max(8, Math.min(400, Math.round(cv.getLength() / 1.6))));
    };
    this._avoid = avoid;
    const NODES = { J1: [6, 44], J2: [-57, 35], J6: [36, -52], J7: [92, 2] };
    this.nodes = NODES;
    const P = id => byId[id] ? byId[id].hub : NODES[id];
    this.P = P;
    const ROADS = [['gate', 'J1', [[8, 70]]], ['J1', 'tech', []], ['J1', 'park', []], ['J1', 'J2', []], ['J2', 'residential', []], ['J2', 'business', []], ['J1', 'J7', []], ['J7', 'construction', []], ['J7', 'future', []], ['future', 'J6', [[62, -56]]], ['J6', 'innovation', []], ['J6', 'research', []], ['J6', 'education', [[0, -46]]]];
    this.roads = ROADS.map(([a, b, way], k) => {
      const ctrl = [P(a), ...way, P(b)], dense = [];
      for (let i = 0; i < ctrl.length - 1; i++) {
        const [x0, z0] = ctrl[i], [x1, z1] = ctrl[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
        dense.push(new THREE.Vector3(x0, 0, z0));
        if (L > 22) { const off = (k % 2 ? 1 : -1) * Math.min(4.5, L * 0.06); dense.push(new THREE.Vector3((x0 + x1) / 2 - (z1 - z0) / L * off, 0, (z0 + z1) / 2 + (x1 - x0) / L * off)); }
      }
      const last = ctrl[ctrl.length - 1]; dense.push(new THREE.Vector3(last[0], 0, last[1]));
      const curve = new THREE.CatmullRomCurve3(dense, false, 'centripetal');
      const len = curve.getLength(), pts = curve.getSpacedPoints(Math.max(6, Math.round(len / 1.6)));
      let ys = pts.map(p => H(p.x, p.z));
      const river = pts.map(p => riverDist(p.x, p.z) < 9);
      ys = ys.map((y, i) => river[i] ? Math.max(y, 3.0) : y);
      for (let pass = 0; pass < 3; pass++) ys = ys.map((_, i) => { let sm = 0, c = 0; for (let j = -3; j <= 3; j++) { const q = ys[i + j]; if (q !== undefined) { sm += q; c++; } } return sm / c; });
      ys = ys.map((y, i) => river[i] ? Math.max(y, 2.8) : y);
      pts.forEach((p, i) => { p.y = ys[i]; });
      return { a, b, pts, river, len };
    });
    const accY = {};
    this.roads.forEach(r => { [[r.a, r.pts[0]], [r.b, r.pts[r.pts.length - 1]]].forEach(([n, p]) => { (accY[n] = accY[n] || []).push(p.y); }); });
    const nodeY = this.nodeY = {}; Object.keys(accY).forEach(n => { nodeY[n] = accY[n].reduce((t, v) => t + v, 0) / accY[n].length; });
    const flatten = (r, endsA, endsB) => { const L = r.pts.reduce((t, p, i) => i ? t + Math.hypot(p.x - r.pts[i - 1].x, p.z - r.pts[i - 1].z) : 0, 0); let da = 0; r.pts.forEach((p, i) => { if (i) da += Math.hypot(p.x - r.pts[i - 1].x, p.z - r.pts[i - 1].z); if (r.river[i]) return; if (endsA !== undefined) p.y += (endsA - p.y) * (1 - sstep(7, 20, da)); if (endsB !== undefined) p.y += (endsB - p.y) * (1 - sstep(7, 20, L - da)); }); };
    this.roads.forEach(r => flatten(r, nodeY[r.a], nodeY[r.b]));
    const ec = new THREE.CatmullRomCurve3([[44, 205], [40, 172], [33, 146], [28.6, 124], [byId.gate.hub[0] * 0.5 + 14.3, byId.gate.hub[1] * 0.5 + 56], byId.gate.hub].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const ep = ec.getSpacedPoints(Math.round(ec.getLength() / 1.6));
    let ey = ep.map(p => H(p.x, p.z));
    for (let pass = 0; pass < 4; pass++) ey = ey.map((_, i) => { let s = 0, c = 0; for (let j = -4; j <= 4; j++) { const q = ey[i + j]; if (q !== undefined) { s += q; c++; } } return s / c; });
    ep.forEach((p, i) => { if (Math.hypot(p.x - byId.gate.cx, p.z - byId.gate.cz) < byId.gate.r * 1.05) ey[i] = byId.gate.lvl + 0.05; }); ep.forEach((p, i) => { p.y = ey[i]; });
    this.entry = { pts: ep, river: ep.map(() => false), len: ec.getLength() };
    flatten(this.entry, undefined, nodeY.gate);
    this.arcs = [];
    this.hash = new Map();
    [...this.roads, this.entry].forEach(rd => rd.pts.forEach(p => { const k = Math.floor(p.x / 6) + ',' + Math.floor(p.z / 6); (this.hash.get(k) || this.hash.set(k, []).get(k)).push(p); }));
  }
  nearRoad(x, z) {
    const cx = Math.floor(x / 6), cz = Math.floor(z / 6); let best = 1e9, y = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = this.hash.get((cx + i) + ',' + (cz + j)); if (a) for (const p of a) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; y = p.y; } } }
    return { d: Math.sqrt(best), y };
  }
  ground(x, z) { const h = H(x, z), n = this.nearRoad(x, z); if (n.d < 8 && riverDist(x, z) > 8) return h + (n.y - 0.3 - h) * (1 - sstep(3.6, 8, n.d)); return h; }

  buildTerrain() {
    const geo = new THREE.PlaneGeometry(520, 520, 230, 230); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = [], c = new THREE.Color();
    const earth = new THREE.Color(0x8A7C5C), mud = new THREE.Color(0x574D3C), bed = new THREE.Color(0x3B4136), sand = new THREE.Color(0xDCCB98), g1 = new THREE.Color(0x8DBE6A), g2 = new THREE.Color(0x6FA552), g3 = new THREE.Color(0xA4C97C), rock = new THREE.Color(0x8F9AA5), snow = new THREE.Color(0xF2F5F7);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = this.ground(x, z); pos.setY(i, h);
      const n = 0.5 + 0.5 * Math.sin(x * 0.09 + Math.cos(z * 0.07) * 2) * Math.cos(z * 0.06);
      { c.copy(g1).lerp(n > 0.5 ? g2 : g3, Math.abs(n - 0.5) * 1.4); if (h > 13) c.lerp(rock, sstep(13, 19, h)); if (h > 23) c.lerp(snow, sstep(23, 28, h)); }
      if (h < 1.8) { c.lerp(earth, sstep(1.8, 0.7, h) * 0.85); if (h < 0.5) c.lerp(mud, sstep(0.5, -0.3, h)); if (h < -0.6) c.lerp(bed, sstep(-0.6, -1.8, h)); }
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const detail = noiseTex(256, (i, j) => { const v = 200 + nrnd() * 55 + 12 * Math.sin(i * 0.35) * Math.cos(j * 0.31); return [v, v, v]; }, 90, true);
    const terr = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, roughness: 0.95 }));
    terr.receiveShadow = true; this.scene.add(terr);
    const wn = noiseTex(256, (i, j) => { const f = (a, b) => Math.sin(a * 0.098 + Math.sin(b * 0.05) * 2) * 0.5 + Math.sin((a + b) * 0.147) * 0.3 + Math.sin((a - b * 0.7) * 0.245) * 0.2; const dx = f(i + 1, j) - f(i - 1, j), dy = f(i, j + 1) - f(i, j - 1); return [128 + dx * 160, 128 + dy * 160, 255]; }, 70, false);
    this.waterNormal = wn;
    const wmat = new THREE.MeshStandardMaterial({ color: 0x3C7E9E, roughness: 0.06, metalness: 0.2, normalMap: wn, normalScale: new THREE.Vector2(0.3, 0.3), transparent: true, opacity: 0.92 });
    const lakeShape = new THREE.Shape(Array.from({ length: 72 }, (_, k) => { const a = k / 72 * Math.PI * 2, rr = LAKE.r(a) + 2.5; return new THREE.Vector2(LAKE.x + Math.cos(a) * rr, -(LAKE.z + Math.sin(a) * rr)); }));
    const wg = mergeGeometries([new THREE.ShapeGeometry(lakeShape), ...PONDS.map(([px, pz, pr]) => new THREE.CircleGeometry(pr + 5.5, 48).translate(px, -pz, 0))]);
    const water = new THREE.Mesh(wg, wmat);
    water.rotation.x = -Math.PI / 2; water.position.y = -0.3; this.scene.add(water); this.water = water;
  }

  buildRiver() {
    const sc = this.scene, Y = 0.3, hw = 8.6;
    const across = [[-1, 0x6B6A52, 0], [-0.82, 0x6F7E66, 0.35], [-0.7, 0x4F7A72, 0.8], [-0.56, 0x4A848E, 0.97], [-0.3, 0x33768C, 1], [0, 0x2C6A80, 1], [0.3, 0x33768C, 1], [0.56, 0x4A848E, 0.97], [0.7, 0x4F7A72, 0.8], [0.82, 0x6F7E66, 0.35], [1, 0x6B6A52, 0]];
    const P = RIVER_PTS, n = P.length, A = across.length, pos = [], col = [], uv = [], idx = [], c = new THREE.Color(); let acc = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[Math.min(i + 1, n - 1)], o = P[Math.max(i - 1, 0)], tx = q.x - o.x, tz = q.z - o.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l;
      if (i) acc += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z);
      const wob = 1 + 0.06 * Math.sin(i * 0.11) + 0.04 * Math.sin(i * 0.37);
      across.forEach(([k, hex, al]) => { pos.push(p.x + nx * k * hw * wob, Y, p.z + nz * k * hw * wob); c.setHex(hex); col.push(c.r, c.g, c.b, al); uv.push((k + 1) / 2, acc / (hw * 2)); });
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < A - 1; j++) { const a = i * A + j, b = a + A; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const wave = (() => { let ss = 7; const rr = () => { ss = (ss * 16807) % 2147483647; return ss / 2147483647; }; return Array.from({ length: 9 }, () => [Math.round(1 + rr() * 6) * (rr() < 0.5 ? -1 : 1), Math.round(1 + rr() * 6), rr() * 6.28, 0.3 + rr() * 0.7]); })();
    const fh = (i, j) => wave.reduce((s, [kx, ky, ph, a]) => s + a * Math.sin(2 * Math.PI * (kx * i + ky * j) / 256 + ph), 0);
    const rn = noiseTex(256, (i, j) => { const dx = fh(i + 1, j) - fh(i - 1, j), dy = fh(i, j + 1) - fh(i, j - 1); return [128 + dx * 90, 128 + dy * 90, 255]; }, 1, false); rn.repeat.set(0.9, 0.5); this.riverNormal = rn;
    const rn2 = rn.clone(); rn2.needsUpdate = true; rn2.repeat.set(0.35, 0.2); rn2.rotation = 0.6; this.riverNormal2 = rn2;
    const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15, clearcoatNormalMap: rn2, clearcoatNormalScale: new THREE.Vector2(0.25, 0.25), normalMap: rn, normalScale: new THREE.Vector2(0.3, 0.3) });
    const river = new THREE.Mesh(g, mat); river.receiveShadow = true; river.renderOrder = 1; sc.add(river);
    let s = 21; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const m = new THREE.Matrix4(), qq = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3(), cc = new THREE.Color();
    const blade = (h, lean, rot) => new THREE.ConeGeometry(0.06, h, 4).translate(0, h / 2, 0).rotateZ(lean).rotateY(rot);
    const clumpGeo = mergeGeometries([blade(1.9, 0.08, 0), blade(1.5, -0.14, 1.2), blade(1.7, 0.18, 2.4), blade(1.3, -0.22, 3.5), blade(1.6, 0.05, 4.6), blade(1.1, 0.25, 5.5)].map(x => x.toNonIndexed()));
    const reeds = [], stones = [];
    for (let k = 0; k < 2600 && reeds.length < 420; k++) {
      const i = Math.floor(rnd() * n), p = P[i], qn = P[Math.min(i + 1, n - 1)], o = P[Math.max(i - 1, 0)], tx = qn.x - o.x, tz = qn.z - o.z, l = Math.hypot(tx, tz) || 1, side = rnd() < 0.5 ? -1 : 1, off = 6.4 + rnd() * 3.4;
      const x = p.x - tz / l * off * side, z = p.z + tx / l * off * side;
      if (this.nearRoad(x, z).d < 7 || Math.abs(x) > 250 || Math.abs(z) > 250) continue;
      if (DISTRICTS.some(d => Math.hypot(x - d.cx, z - d.cz) < d.r * 1.1)) continue;
      const h = H(x, z); if (h > 2.6) continue;
      if (rnd() < 0.22) stones.push([x, Math.max(h, -0.4), z, 0.35 + rnd() * 0.9]); else reeds.push([x, Math.max(h, -0.25), z, 0.7 + rnd() * 0.6, rnd()]);
    }
    const rm = new THREE.InstancedMesh(clumpGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide }), reeds.length);
    reeds.forEach(([x, y, z, k2, r2], i) => { m.compose(v.set(x, y, z), qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r2 * 6.28), sv.set(k2, k2, k2)); rm.setMatrixAt(i, m); rm.setColorAt(i, cc.setHex([0x6E8A3E, 0x82944A, 0x5C7A38, 0x9A9A58, 0x748F44][i % 5])); });
    rm.castShadow = true; sc.add(rm);
    const st = new THREE.InstancedMesh(lumpy(new THREE.IcosahedronGeometry(1, 2), 0.14, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), stones.length);
    stones.forEach(([x, y, z, k2], i) => { m.compose(v.set(x, y, z), qq.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd())), sv.set(k2 * 1.3, k2 * 0.6, k2)); st.setMatrixAt(i, m); st.setColorAt(i, cc.setHex([0x8E8A80, 0x77736A, 0x9C978C, 0x6A665E][i % 4])); });
    st.castShadow = st.receiveShadow = true; sc.add(st);
  }

  buildRoadMeshes() {
    const sc = this.scene;
    const asphalt = noiseTex(256, (i, j) => { const v = 70 + nrnd() * 38 + (nrnd() < 0.01 ? 40 : 0); return [v, v, v + 4]; }, 1, true); asphalt.repeat.set(1, 1);
    const paving = noiseTex(128, (i, j) => { const edge = (i % 32 < 1 || j % 32 < 1) ? -38 : 0; const v = 205 + nrnd() * 30 + edge; return [v, v - 3, v - 8]; }, 1, true);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x8C9196, map: asphalt, roughness: 0.92, side: THREE.DoubleSide });
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xE6E1D6, map: paving, roughness: 1, side: THREE.DoubleSide });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xE9E4DA, side: THREE.DoubleSide });
    const stone = new THREE.MeshStandardMaterial({ color: 0xB9B2A4 });
    const dashData = [], lampPos = [];
    const all = [...this.roads.map(rd => ({ rd, a: rd.a, b: rd.b })), { rd: this.entry, a: null, b: 'gate' }];
    const deg = {}; all.forEach(o => [o.a, o.b].forEach(n => { if (n) deg[n] = (deg[n] || 0) + 1; }));
    const TRIM = 6, vis = new Map(), ends = {};
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    all.forEach(o => {
      const pts = o.rd.pts; let s0 = 0, e0 = pts.length - 1;
      const others = node => all.filter(q => q !== o && (q.a === node || q.b === node)).map(q => q.rd.pts);
      const near = (p, lists) => lists.some(L => L.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 6.6));
      const cut = (from, step, node) => { const ol = others(node); let i = from; while ((step > 0 ? i < pts.length - 2 : i > 1) && (Math.hypot(pts[i].x - pts[from].x, pts[i].z - pts[from].z) < TRIM || (near(pts[i], ol) && Math.hypot(pts[i].x - pts[from].x, pts[i].z - pts[from].z) < 13))) i += step; return i; };
      if (o.a && deg[o.a] > 1) s0 = cut(0, 1, o.a);
      if (o.b && deg[o.b] > 1) e0 = cut(pts.length - 1, -1, o.b);
      let v = pts.slice(s0, e0 + 1).map(p => V(p.x, p.y, p.z));
      const ext = (atEnd) => { const q = atEnd ? v[v.length - 1] : v[0], r = atEnd ? v[v.length - 2] : v[1], dx = q.x - r.x, dz = q.z - r.z, l = Math.hypot(dx, dz) || 1, np = V(q.x + dx / l * 7, q.y, q.z + dz / l * 7); if (atEnd) v.push(np); else v.unshift(np); };
      if (o.a && deg[o.a] === 1 && byId[o.a]) ext(false);
      if (o.b && deg[o.b] === 1 && byId[o.b]) ext(true);
      vis.set(o.rd, v);
      const rec = (node, p, q) => { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; (ends[node] = ends[node] || []).push({ p, d: [dx / l, dz / l] }); };
      if (o.a && deg[o.a] > 1) rec(o.a, v[0], v[1]);
      if (o.b && deg[o.b] > 1) rec(o.b, v[v.length - 1], v[v.length - 2]);
    });
    this.nodePts = Object.keys(deg).map(k => this.P(k));
    const junctionMat = roadMat.clone(); junctionMat.polygonOffset = true; junctionMat.polygonOffsetFactor = -2; junctionMat.polygonOffsetUnits = -4;
    Object.entries(ends).forEach(([node, items]) => {
      const c = this.P(node);
      items.sort((A, B) => Math.atan2(A.d[1], A.d[0]) - Math.atan2(B.d[1], B.d[0]));
      const y = items.reduce((t, it) => t + it.p.y, 0) / items.length;
      const patch = (hw, mat, yo) => {
        const ring = [];
        items.forEach((it, i) => {
          const nx = -it.d[1], nz = it.d[0], cw = [it.p.x - nx * hw, it.p.z - nz * hw, it.p.y], ccw = [it.p.x + nx * hw, it.p.z + nz * hw, it.p.y];
          ring.push(cw, ccw);
          const nb = items[(i + 1) % items.length]; if (nb === it) return;
          const mx = -nb.d[1], mz = nb.d[0], cw2 = [nb.p.x - mx * hw, nb.p.z - mz * hw, nb.p.y];
          const den = it.d[0] * nb.d[1] - it.d[1] * nb.d[0];
          if (Math.abs(den) > 0.08) {
            const wx = cw2[0] - ccw[0], wz = cw2[1] - ccw[1], t = (wx * nb.d[1] - wz * nb.d[0]) / den, u = (wx * it.d[1] - wz * it.d[0]) / den;
            if (t < 0 && t > -14 && u < 0 && u > -14) { const X = [ccw[0] + it.d[0] * t, ccw[1] + it.d[1] * t]; for (let k = 1; k < 8; k++) { const f = k / 8, g = 1 - f; ring.push([g * g * ccw[0] + 2 * g * f * X[0] + f * f * cw2[0], g * g * ccw[1] + 2 * g * f * X[1] + f * f * cw2[1], g * ccw[2] + f * cw2[2]]); } }
          }
        });
        const pos = [c[0], y + yo, c[1]], uv = [c[0] / 6, c[1] / 6], idx = [];
        ring.forEach(([x, z, yy]) => { pos.push(x, yy + yo, z); uv.push(x / 6, z / 6); });
        for (let i = 0; i < ring.length; i++) idx.push(0, 1 + i, 1 + (i + 1) % ring.length);
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat); m.receiveShadow = false; sc.add(m);
      };
      patch(4, walkMat, 0.2); patch(3, junctionMat, 0.27);
    });
    [...this.roads, this.entry].forEach((rd, ri) => {
      const dy = ri * 0.003, v = vis.get(rd);
      sc.add(ribbon(v, 8, 0.16 + dy, walkMat, false), ribbon(v, 6, 0.24 + dy, roadMat, false));
      rd.pts.forEach((p, i) => {
        const q = rd.pts[Math.min(i + 1, rd.pts.length - 1)], o = rd.pts[Math.max(i - 1, 0)], tx = q.x - o.x, tz = q.z - o.z, l = Math.hypot(tx, tz) || 1;
        if (i % 3 === 1 && !this.nodePts.some(n => Math.hypot(p.x - n[0], p.z - n[1]) < 8)) dashData.push([p, Math.atan2(tx, tz)]);
        if (i % 9 === 4 && !rd.river[i] && rd !== this.entry && !this.nodePts.some(n => Math.hypot(p.x - n[0], p.z - n[1]) < 10)) { const s = (i / 9) % 2 ? 1 : -1; lampPos.push([p.x - tz / l * 4.4 * s, p.y, p.z + tx / l * 4.4 * s]); }
      });
      let i0 = rd.river.indexOf(true);
      if (i0 >= 0) {
        const i1 = rd.river.lastIndexOf(true), seg = rd.pts.slice(Math.max(0, i0 - 2), Math.min(rd.pts.length, i1 + 3));
        const bridge = new THREE.MeshStandardMaterial({ color: 0xC9C0AE, roughness: 0.9 }), cap = new THREE.MeshStandardMaterial({ color: 0xE9E4DA });
        for (let k = 0; k < seg.length - 1; k++) {
          const p = seg[k], qn = seg[k + 1], dx = qn.x - p.x, dz = qn.z - p.z, L = Math.hypot(dx, dz) + 0.08, ang = Math.atan2(dx, dz);
          const mx = (p.x + qn.x) / 2, my = (p.y + qn.y) / 2, mz = (p.z + qn.z) / 2, cx = Math.cos(ang), cz = -Math.sin(ang);
          const deck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.1, L), bridge); deck.position.set(mx, my - 0.36, mz); deck.rotation.y = ang; deck.castShadow = deck.receiveShadow = true; sc.add(deck);
          [3.7, -3.7].forEach(o => {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, L), bridge); wall.position.set(mx + cx * o, my + 0.62, mz + cz * o); wall.rotation.y = ang; wall.castShadow = true; sc.add(wall);
            const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, L), cap); top.position.set(mx + cx * o, my + 1.18, mz + cz * o); top.rotation.y = ang; sc.add(top);
          });
          if (k % 3 === 0) [3.7, -3.7].forEach(o => { const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.9), cap); post.position.set(p.x + cx * o, p.y + 0.95, p.z + cz * o); post.rotation.y = ang; post.castShadow = true; sc.add(post); });
        }
        const A = seg[0], Z = seg[seg.length - 1], span = Math.hypot(Z.x - A.x, Z.z - A.z), ang = Math.atan2(Z.x - A.x, Z.z - A.z), cx = Math.cos(ang), cz = -Math.sin(ang);
        const midY = (A.y + Z.y) / 2, R = Math.min(span * 0.36, midY + 2.6), mx = (A.x + Z.x) / 2, mz = (A.z + Z.z) / 2;
        [3.4, -3.4].forEach(o => { const arch = new THREE.Mesh(new THREE.TorusGeometry(R, 0.75, 8, 28, Math.PI), bridge); arch.position.set(mx + cx * o, midY - 0.9 - R, mz + cz * o); arch.rotation.y = ang - Math.PI / 2; arch.castShadow = true; sc.add(arch); });
        [-1, 1].forEach(sg => { const px = mx + Math.sin(ang) * sg * (R + 0.6), pz = mz + Math.cos(ang) * sg * (R + 0.6); const pier = new THREE.Mesh(new THREE.BoxGeometry(8.4, midY + 3, 1.8), bridge); pier.position.set(px, (midY - 3) / 2 - 0.4, pz); pier.rotation.y = ang; pier.castShadow = true; sc.add(pier); });
      }
    });
    const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.04, 1.5), new THREE.MeshStandardMaterial({ color: 0xF2EFE6 }), dashData.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    dashData.forEach(([p, a], i) => { q.setFromAxisAngle(up, a); m.compose(new THREE.Vector3(p.x, p.y + 0.27, p.z), q, one); dashes.setMatrixAt(i, m); });
    sc.add(dashes);
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x3A3F46 }), lampPos.length);
    this.bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd28a, emissiveIntensity: 0 });
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 8, 6), this.bulbMat, lampPos.length);
    lampPos.forEach(([x, y, z], i) => { m.makeTranslation(x, y + 2, z); poles.setMatrixAt(i, m); m.makeTranslation(x, y + 4.1, z); bulbs.setMatrixAt(i, m); });
    sc.add(poles, bulbs);
  }

  buildDistrictPads() {
    const sc = this.scene; this.edgeBush = []; this.edgeFlowers = [];
    const shapeOf = pts => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    DISTRICTS.forEach(d => {
      const shape = shapeOf(blob(d));
      if (d.id === 'park') shape.holes.push(new THREE.Path(Array.from({ length: 64 }, (_, k) => { const a = k / 64 * Math.PI * 2, rr = LAKE.r(a) + 1.6; return new THREE.Vector2(LAKE.x + Math.cos(a) * rr, -(LAKE.z + Math.sin(a) * rr)); })));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const pad = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: d.plot, roughness: 1 }));
      pad.position.y = d.lvl - 0.05; pad.receiveShadow = true; pad.userData = { district: d.id, name: d.name }; sc.add(pad); this.pickables.push(pad);
      const cs = shapeOf(blob(d, 1.05)); if (d.id === 'park') cs.holes.push(shape.holes[0]);
      const cg = new THREE.ExtrudeGeometry(cs, { depth: 0.3, bevelEnabled: false }); cg.rotateX(-Math.PI / 2);
      const curb = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0xCFCBC2, roughness: 1 })); curb.position.y = d.lvl - 0.1; curb.receiveShadow = true; sc.add(curb);
      if (d.id === 'construction' || d.id === 'future') return;
      blob(d, 1.1).forEach(([x, z], i) => {
        if (i % 2) return;
        if (this.nearRoad(x, z).d < 5) return;
        const y = this.ground(x, z);
        if (i % 4 === 0) this.edgeBush.push([x, y, z, 0.55 + ((i * 13) % 10) / 22]); else this.edgeFlowers.push([x, y, z]);
      });
    });
    const sand = new THREE.Shape(Array.from({ length: 64 }, (_, k) => { const a = k / 64 * Math.PI * 2, rr = LAKE.r(a) + 1.6; return new THREE.Vector2(LAKE.x + Math.cos(a) * rr, -(LAKE.z + Math.sin(a) * rr)); }));
    sand.holes.push(new THREE.Path(Array.from({ length: 64 }, (_, k) => { const a = k / 64 * Math.PI * 2, rr = LAKE.r(a); return new THREE.Vector2(LAKE.x + Math.cos(a) * rr, -(LAKE.z + Math.sin(a) * rr)); })));
    const sg = new THREE.ExtrudeGeometry(sand, { depth: 0.3, bevelEnabled: false }); sg.rotateX(-Math.PI / 2);
    const sm = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xE3D3A6, roughness: 1 })); sm.position.y = byId.park.lvl - 0.2; sm.receiveShadow = true; sc.add(sm);
  }

  buildGate() {
    const d = byId.gate, g = new THREE.Group(); g.position.set(28.3, d.lvl + 0.3, 121.5); g.rotation.y = Math.atan2(-5, -22);
    const stone = new THREE.MeshStandardMaterial({ color: 0xE9E2D2 }), dark = new THREE.MeshStandardMaterial({ color: 0x1B2A3A });
    const b = { name: 'Welcome to Taleh’s City — About Taleh', year: 2011 };
    [-6.4, 6.4].forEach(x => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, 10, 1.8), stone); p.position.set(x, 5, 0); this.mark(p, b, 'gate'); g.add(p);
      const capm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.6, 2.3), dark); capm.position.set(x, 10.3, 0); capm.castShadow = true; g.add(capm);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4), new THREE.MeshStandardMaterial({ color: 0x3A3F46 })); pole.position.set(x, 12.6, 0); g.add(pole);
      const flag = new THREE.Group(); flag.position.set(x, 13.6, 0);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshStandardMaterial({ color: 0xFF7A2F, side: THREE.DoubleSide })); cloth.position.x = 1.1; cloth.castShadow = true; flag.add(cloth); g.add(flag);
      (this.flags = this.flags || []).push(flag);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 3.4), stone); bed.position.set(x + Math.sign(x) * 3, 0.35, -1.5); g.add(bed);
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: 0x5E9A4F, flatShading: true })); bush.position.set(x + Math.sign(x) * 3, 1.3, -1.5); bush.castShadow = true; g.add(bush);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(15, 1.1, 1.4), stone); beam.position.set(0, 9.4, 0); beam.castShadow = true; this.mark(beam, b, 'gate'); g.add(beam);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 200; const x = c.getContext('2d');
    x.fillStyle = '#1B2A3A'; x.fillRect(0, 0, 1024, 200); x.fillStyle = '#FF7A2F'; x.fillRect(0, 186, 1024, 14);
    x.fillStyle = '#F6F2E9'; x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = 92; do { x.font = '800 ' + fs + 'px "Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif'; fs -= 4; } while (x.measureText('Welcome to Taleh’s City').width > 900 && fs > 40); x.fillText('Welcome to Taleh’s City', 512, 92);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const signMat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05 }); this.signMat = signMat;
    const board = new THREE.Mesh(new THREE.BoxGeometry(12.6, 2.5, 0.4), [dark, dark, dark, dark, signMat, dark]); board.position.set(0, 7.3, 0); board.rotation.y = Math.PI; this.mark(board, b, 'gate'); g.add(board);
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 2.4), new THREE.MeshStandardMaterial({ color: 0xF6F2E9, emissive: 0xffd28a, emissiveMap: windowTex(3, 1, 4), emissiveIntensity: 0 })); kiosk.position.set(-10.5, 1.3, -6); kiosk.castShadow = true; this.winMats.push(kiosk.material); g.add(kiosk);
    const kr = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3), new THREE.MeshStandardMaterial({ color: 0xFF7A2F })); kr.position.set(-10.5, 2.75, -6); kr.castShadow = true; g.add(kr);
    this.scene.add(g); g.userData = { year: 2011 }; this.groups.push(g);
  }

  buildHallLegacy() {
    const d = byId.park, g = new THREE.Group(); g.position.set(0, d.lvl + 0.35, 14);
    const stone = new THREE.MeshStandardMaterial({ color: 0xEDE6D6 });
    const b = { name: 'City Hall — About Taleh', year: 2011 };
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.15, 40), new THREE.MeshStandardMaterial({ color: 0xE6DDC8 })); plaza.position.set(0, 0.08, 5); plaza.receiveShadow = true; g.add(plaza);
    const base = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 9), stone); base.position.set(0, 3, -1); this.mark(base, b, 'hall'); g.add(base);
    for (let i = -3; i <= 3; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5.6, 10), stone); col.position.set(i * 2.1, 2.8, 3.8); col.castShadow = true; g.add(col); }
    const pedi = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1, 10), new THREE.MeshStandardMaterial({ color: 0xDCD2BC })); pedi.position.set(0, 6.4, -0.6); pedi.castShadow = true; g.add(pedi);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2.5, 24), stone); drum.position.set(0, 8, -1); g.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xC9A25C, metalness: 0.4, roughness: 0.4 }));
    dome.position.set(0, 9.2, -1); dome.castShadow = true; this.mark(dome, b, 'hall'); g.add(dome);
    const fount = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.8, 24), stone); fount.position.set(0, 0.4, 7.5); g.add(fount);
    this.fountain = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x6FB7D6, emissive: 0x2a6a88, emissiveIntensity: 0.2 }));
    this.fountain.position.set(0, 0.8, 7.5); g.add(this.fountain);
    this.scene.add(g); g.userData = { year: 2011 }; this.groups.push(g);
  }

  buildPark() {
    const sc = this.scene, d = byId.park, Y = d.lvl + 0.35; let s = 3; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const isle = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.4, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0xE3D3A6 })); isle.position.set(LAKE.x + 3, -0.4, LAKE.z - 1); sc.add(isle);
    const wood = new THREE.MeshStandardMaterial({ color: 0xF4EFE6 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6), wood); post.position.set(LAKE.x + 3 + Math.cos(a) * 1.1, 1.5, LAKE.z - 1 + Math.sin(a) * 1.1); post.castShadow = true; sc.add(post); }
    const groof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1, 6), new THREE.MeshStandardMaterial({ color: 0x5C7A8A, flatShading: true })); groof.position.set(LAKE.x + 3, 2.8, LAKE.z - 1); groof.castShadow = true; sc.add(groof);
    const boat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 2), new THREE.MeshStandardMaterial({ color: 0xFFFFFF })); boat.position.set(LAKE.x - 3, -0.15, LAKE.z - 3); sc.add(boat); this.parkBoat = boat;
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xE6DCC8, roughness: 1, side: THREE.DoubleSide });
    const loop = new THREE.CatmullRomCurve3(Array.from({ length: 32 }, (_, k) => { const a = k / 32 * Math.PI * 2; return new THREE.Vector3(LAKE.x + Math.cos(a) * 13.5, Y, LAKE.z + Math.sin(a) * 12.5); }), true);
    sc.add(ribbon(loop.getPoints(120), 1.5, 0.03, pathMat, true));
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x8A6A4C });
    for (let k = 0; k < 10; k++) { const u = (k + 0.3) / 10, p = loop.getPointAt(u), t = loop.getTangentAt(u); const bn = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.5), benchMat); bn.position.set(p.x + t.z * 1.4, Y + 0.25, p.z - t.x * 1.4); bn.rotation.y = Math.atan2(t.x, t.z) + Math.PI / 2; bn.castShadow = true; sc.add(bn); }
    const tr = [];
    for (let k = 0; k < 600 && tr.length < 60; k++) {
      const a = rnd() * Math.PI * 2, rr = rnd() * d.r * 0.88, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const la = Math.atan2(z - LAKE.z, x - LAKE.x); if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r(la) + 2.8) continue;
      if (Math.abs(Math.hypot((x - LAKE.x) / 13.5, (z - LAKE.z) / 12.5) - 1) < 0.1) continue;
      if (this.nearRoad(x, z).d < 4) continue;
      tr.push([x, z, 0.7 + rnd() * 0.5, rnd()]);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.28, 1.6), new THREE.MeshStandardMaterial({ color: 0x6E4F35 }), tr.length);
    const crown = new THREE.InstancedMesh(crownGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), tr.length);
    const cols = [0x6BA352, 0x5E9A4F, 0xF2A7C3, 0x7DB35E, 0xF6C1D4, 0x4F8A43];
    tr.forEach(([x, z, k2, c], i) => { m.compose(v.set(x, Y + k2 * 0.8, z), q, sv.set(k2, k2, k2)); trunk.setMatrixAt(i, m); m.compose(v.set(x, Y + k2 * 2.6, z), q, sv.set(k2, k2 * 0.9, k2)); crown.setMatrixAt(i, m); crown.setColorAt(i, col.setHex(cols[Math.floor(c * cols.length)])); });
    trunk.castShadow = crown.castShadow = true; sc.add(trunk, crown);
  }

  buildBuilding(b, i) {
    const d = byId[b.d], [wx, wz] = local(d, b.x, b.z);
    const g = new THREE.Group(); g.position.set(wx, d.lvl + 0.35, wz); g.rotation.y = d.rot;
    g.userData = { year: b.year, done: b.done, kind: b.kind || 'box', h: b.h, b };
    if (b.kind === 'obelisk') {
      const gold = new THREE.MeshStandardMaterial({ color: 0xD9B45A, metalness: 0.6, roughness: 0.35 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 1.8), new THREE.MeshStandardMaterial({ color: 0xE6DDC8 })); base.position.y = 0.3;
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 4.2, 4), gold); ob.position.y = 2.7; ob.rotation.y = Math.PI / 4;
      this.mark(ob, b, b.d); base.castShadow = true; g.add(base, ob);
    } else if (b.kind === 'dome') {
      const glass = new THREE.MeshStandardMaterial({ color: 0x9FD3E0, metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.85 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r, 1.5, 32), new THREE.MeshStandardMaterial({ color: b.c })); ring.position.y = 0.75;
      const dm = new THREE.Mesh(new THREE.SphereGeometry(b.r * 0.95, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass); dm.position.y = 1.5;
      this.mark(ring, b, b.d); this.mark(dm, b, b.d); g.add(ring, dm);
    } else if (b.kind === 'lab') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r, b.h, 24), new THREE.MeshStandardMaterial({ color: b.c })); m.position.y = b.h / 2; this.mark(m, b, b.d); g.add(m);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(b.r + 0.05, b.r + 0.05, 1, 24), new THREE.MeshStandardMaterial({ color: 0x9FD3E0, emissive: 0x9FD3E0, emissiveIntensity: 0 }));
      band.position.y = b.h - 1.5; g.add(band); this.winMats.push(band.material);
    } else if (b.kind === 'house') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.dd), new THREE.MeshStandardMaterial({ color: b.c, emissive: 0xffd28a, emissiveMap: windowTex(3, 2, i + 3), emissiveIntensity: 0 }));
      body.position.y = b.h / 2; this.mark(body, b, b.d); this.winMats.push(body.material);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.78, 3, 4), new THREE.MeshStandardMaterial({ color: 0xB5533C, flatShading: true }));
      roof.position.y = b.h + 1.5; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), new THREE.MeshStandardMaterial({ color: 0x9A4A36 })); chim.position.set(b.w * 0.22, b.h + 2, -b.dd * 0.15); chim.castShadow = true;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 0.12), new THREE.MeshStandardMaterial({ color: 0x5A3E2B })); door.position.set(0, 0.9, b.dd / 2 + 0.06);
      const path = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 2.4), new THREE.MeshStandardMaterial({ color: 0xD9CFBE })); path.position.set(0, 0.04, b.dd / 2 + 1.2);
      const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x4F8A43, flatShading: true });
      [-1, 1].forEach(sg => { const h = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.32, 0.8, 0.7), hedgeMat); h.position.set(sg * (b.w * 0.34), 0.4, b.dd / 2 + 2.2); h.castShadow = true; g.add(h); });
      g.add(body, roof, chim, door, path);
    } else if (b.kind === 'park') {
      const lawn = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x7DB35E })); lawn.position.y = 0.1;
      const pond = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0x6FB7D6 })); pond.position.set(1, 0.15, 1);
      this.mark(lawn, b, b.d); g.add(lawn, pond);
    } else if (b.kind === 'ghost') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.dd), new THREE.MeshStandardMaterial({ color: 0x3B74E0, transparent: true, opacity: 0.18, depthWrite: false }));
      m.position.y = b.h / 2; m.userData = { district: b.d, building: b.name, year: 'planned ' + b.year }; this.pickables.push(m);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w, b.h, b.dd)), new THREE.LineDashedMaterial({ color: 0x2F6FED, dashSize: 0.8, gapSize: 0.5 }));
      edges.position.y = b.h / 2; edges.computeLineDistances();
      const pad = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1, 0.12, b.dd + 1), new THREE.MeshStandardMaterial({ color: 0xC9D7E6 })); pad.position.y = 0.06;
      g.add(pad, m, edges); g.userData.ghost = m;
    } else {
      this.tower(g, b, i);
      if (b.kind === 'site') {
        const scaf = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w + 1, b.h, b.dd + 1, 3, 5, 3)), new THREE.LineBasicMaterial({ color: 0xF2A93B }));
        scaf.position.y = b.h / 2; g.add(scaf); g.userData.scaf = scaf;
        const crane = new THREE.Group(), yel = new THREE.MeshStandardMaterial({ color: 0xF2A93B });
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.6, b.h + 8, 0.6), yel); mast.position.set(b.w / 2 + 2, (b.h + 8) / 2, 0);
        const jib = new THREE.Group(); jib.position.set(b.w / 2 + 2, b.h + 8, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 0.5), yel); arm.position.x = -4;
        const cable = new THREE.Mesh(new THREE.BoxGeometry(0.06, 5, 0.06), new THREE.MeshStandardMaterial({ color: 0x333333 })); cable.position.set(-9, -2.5, 0);
        jib.add(arm, cable); crane.add(mast, jib); mast.castShadow = arm.castShadow = true;
        g.add(crane); g.userData.crane = crane; g.userData.jib = jib;
      }
    }
    g.scale.y = 0.001; g.visible = false;
    this.scene.add(g); this.groups.push(g);
  }

  tower(g, b, i) {
    const style = { business: 'glass', innovation: 'glass', education: 'brick', tech: 'ribbon', construction: 'concrete', research: 'ribbon' }[b.d] || 'brick';
    const base = new THREE.Color(b.c);
    const podH = Math.max(1.4, Math.min(2.4, b.h * 0.16));
    const pod = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, podH, b.dd + 0.6), new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.6), roughness: 0.6 }));
    pod.position.y = podH / 2; this.mark(pod, b, b.d); g.add(pod);
    const shopMat = new THREE.MeshStandardMaterial({ color: 0x9FB7C9, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.2, metalness: 0.2 });
    const shop = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.66, podH * 0.5, b.dd + 0.66), shopMat); shop.position.y = podH * 0.42; g.add(shop); this.winMats.push(shopMat);
    const tiers = b.h >= 14 ? [[1, 0.6], [0.76, 0.28], [0.52, 0.12]] : b.h >= 8 ? [[1, 0.74], [0.8, 0.26]] : [[1, 1]];
    let y = podH; const rest = Math.max(1, b.h - podH); let last = { w: b.w, d: b.dd };
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8C9096, roughness: 0.9 });
    const rim = new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(style === 'glass' ? 0.5 : 0.82) });
    tiers.forEach(([s, f], ti) => {
      const w = b.w * s, d = b.dd * s, h = rest * f, floors = Math.max(1, Math.round(h / 2.2));
      const tw = facade(style, b.c, Math.max(2, Math.round(w / 1.3)), floors, i * 7 + ti), td = facade(style, b.c, Math.max(2, Math.round(d / 1.3)), floors, i * 7 + ti + 3);
      const opt = { emissive: 0xffd28a, emissiveIntensity: 0, roughness: style === 'glass' ? 0.3 : 0.85, metalness: style === 'glass' ? 0.3 : 0 };
      const mw = new THREE.MeshStandardMaterial({ map: tw.map, emissiveMap: tw.em, ...opt }), md = new THREE.MeshStandardMaterial({ map: td.map, emissiveMap: td.em, ...opt });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [md, md, roofMat, roofMat, mw, mw]);
      m.position.y = y + h / 2; this.mark(m, b, b.d); this.winMats.push(mw, md); g.add(m);
      [[w + 0.3, 0.3, 0, d / 2], [w + 0.3, 0.3, 0, -d / 2], [0.3, d, w / 2, 0], [0.3, d, -w / 2, 0]].forEach(([a, c, px, pz]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(a, 0.5, c), rim); p.position.set(px, y + h + 0.25, pz); p.castShadow = true; g.add(p); });
      y += h; last = { w, d };
    });
    if (b.accent) { const cap = new THREE.Mesh(new THREE.BoxGeometry(last.w + 0.4, 0.6, last.d + 0.4), new THREE.MeshStandardMaterial({ color: b.accent })); cap.position.y = y + 0.3; cap.castShadow = true; g.add(cap); y += 0.6; }
    const grey = new THREE.MeshStandardMaterial({ color: 0xB8BCC2, roughness: 0.7 });
    const n = Math.min(3, Math.max(1, Math.round(last.w / 3)));
    for (let k = 0; k < n; k++) { const ac = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.9), grey); ac.position.set(-last.w / 2 + 1.2 + k * 1.6, y + 0.35, -last.d / 4); ac.castShadow = true; g.add(ac); }
    if (style === 'brick' || style === 'concrete') {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0x8A6A4C })); tank.position.set(last.w / 4, y + 1.1, last.d / 4);
      const tc = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x5E4A38 })); tc.position.set(last.w / 4, y + 2.1, last.d / 4);
      tank.castShadow = tc.castShadow = true; g.add(tank, tc);
    }
    if (b.h >= 20) {
      const pr = Math.min(last.w, last.d) * 0.3;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x3A3F46 })); pad.position.set(0, y + 0.08, last.d * 0.12); g.add(pad);
      const wm = new THREE.MeshStandardMaterial({ color: 0xffffff });
      [[-pr * 0.35, 0.18, pr * 0.9], [pr * 0.35, 0.18, pr * 0.9], [0, pr * 0.7, 0.18]].forEach(([hx, hw, hd]) => { const hb = new THREE.Mesh(new THREE.BoxGeometry(hw, 0.05, hd), wm); hb.position.set(hx, y + 0.17, last.d * 0.12); g.add(hb); });
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 6, 6), grey); ant.position.set(last.w / 2 - 0.7, y + 3, -last.d / 2 + 0.7); g.add(ant);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 1 })); tip.position.set(last.w / 2 - 0.7, y + 6.1, -last.d / 2 + 0.7); g.add(tip);
      this.beacons.push(tip.material);
    }
    const can = new THREE.Mesh(new THREE.BoxGeometry(Math.min(3.2, b.w * 0.45), 0.2, 1.4), new THREE.MeshStandardMaterial({ color: b.accent || 0x2E3A46 })); can.position.set(0, podH * 0.9, b.dd / 2 + 0.95); can.castShadow = true; g.add(can);
  }

  buildForest() {
    const sc = this.scene; let s = 11; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
    const pts = [];
    for (let k = 0; k < 9000 && pts.length < 2200; k++) {
      const x = (rnd() - 0.5) * 470, z = (rnd() - 0.5) * 470;
      const nz = Math.sin(x * 0.043 + 1) + Math.cos(z * 0.038) + 0.8 * Math.sin((x - z) * 0.027);
      const rr = Math.hypot(x, z);
      if (nz < (rr < 115 ? 0.35 : -0.6)) continue;
      if (DISTRICTS.some(d => Math.hypot(x - d.cx, z - d.cz) < (d.id === 'business' ? d.r * 1.06 + 1 : d.r * 1.22 + 3))) continue;
      if (riverDist(x, z) < 9) continue;
      if (PONDS.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 4)) continue;
      if (this.nearRoad(x, z).d < 6) continue;
      if (this.gateCam) { const A = this.gateCam.target, Bc = this.gateCam.pos, abx = Bc.x - A.x, abz = Bc.z - A.z, t2 = Math.max(0, Math.min(1.15, ((x - A.x) * abx + (z - A.z) * abz) / (abx * abx + abz * abz))); if (Math.hypot(x - (A.x + abx * t2), z - (A.z + abz * t2)) < 9 + 14 * t2) continue; }
      const h = H(x, z); if (h < 1.1 || h > 17) continue;
      pts.push([x, h, z, 0.8 + rnd() * 1.1, rnd()]);
    }
    const bd = byId.business, sc2 = bd.r / 19 * 0.95;
    const foot = B.filter(b => b.d === 'business').map(b => { const [fx, fz] = local(bd, b.x, b.z); return [fx, fz, (b.kind === 'obelisk' ? 1.5 : Math.max(b.w, b.dd) / 2 * sc2 * 1.15) + 1.8]; });
    for (let k = 0, n = 0; k < 900 && n < 46; k++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * bd.r * 0.9, x = bd.cx + Math.cos(a) * rr, z = bd.cz + Math.sin(a) * rr;
      if (foot.some(([fx, fz, fr]) => Math.hypot(x - fx, z - fz) < fr)) continue;
      if (this.nearRoad(x, z).d < 4.5 || Math.hypot(x - bd.inside[0], z - bd.inside[1]) < 5) continue;
      pts.push([x, bd.lvl + 0.35, z, 0.65 + rnd() * 0.45, 0.5 + rnd() * 0.5]); n++;
    }
    for (let k = 0; k < 64; k++) {
      const a = k / 64 * Math.PI * 2, rr = bd.r * (1.12 + 0.12 * Math.sin(a * 5)) + rnd() * 2, x = bd.cx + Math.cos(a) * rr, z = bd.cz + Math.sin(a) * rr;
      if (this.nearRoad(x, z).d < 5 || riverDist(x, z) < 9) continue;
      pts.push([x, H(x, z), z, 0.9 + rnd() * 0.6, rnd()]);
    }
    const pines = pts.filter(p => p[4] < 0.5 || p[1] > 9), rounds = pts.filter(p => !(p[4] < 0.5 || p[1] > 9));
    const trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2), new THREE.MeshStandardMaterial({ color: 0x6E4F35 }), pts.length);
    const pineM = new THREE.InstancedMesh(pineGeo().translate(0, 0.4, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), pines.length);
    const roundM = new THREE.InstancedMesh(crownGeo().scale(1.15, 1.15, 1.15), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), rounds.length);
    pts.forEach(([x, y, z, k2], k) => { m.compose(v.set(x, y + k2, z), q, sv.set(k2, k2, k2)); trunkM.setMatrixAt(k, m); });
    const pineCols = [0x3F7A4A, 0x4C8A52, 0x356B43], roundCols = [0x6BA352, 0x7DB35E, 0x5E9A4F, 0x8FBF5A, 0xC9A64A, 0x6FA84F];
    pines.forEach(([x, y, z, k2], k) => { m.compose(v.set(x, y + k2 * 4.3, z), q, sv.set(k2, k2, k2)); pineM.setMatrixAt(k, m); pineM.setColorAt(k, col.setHex(pineCols[k % 3])); });
    rounds.forEach(([x, y, z, k2], k) => { m.compose(v.set(x, y + k2 * 3.4, z), q, sv.set(k2, k2 * 1.1, k2)); roundM.setMatrixAt(k, m); roundM.setColorAt(k, col.setHex(roundCols[k % 6])); });
    [trunkM, pineM, roundM].forEach(x => { x.castShadow = true; x.receiveShadow = true; sc.add(x); });
    const bush = this.edgeBush.slice(), flower = this.edgeFlowers.slice();
    for (let k = 0; k < 500 && flower.length < 420; k++) { const x = (rnd() - 0.5) * 300, z = (rnd() - 0.5) * 300; if (DISTRICTS.some(d => Math.hypot(x - d.cx, z - d.cz) < d.r * 1.15)) continue; if (riverDist(x, z) < 8 || this.nearRoad(x, z).d < 5) continue; const h = H(x, z); if (h < 1.2 || h > 12) continue; flower.push([x, h, z]); }
    for (let k = 0; k < 160; k++) { const p = RIVER_PTS[Math.floor(rnd() * RIVER_PTS.length)], a = rnd() * 6.28, o = 9 + rnd() * 3, x = p.x + Math.cos(a) * o, z = p.z + Math.sin(a) * o; if (this.nearRoad(x, z).d < 5) continue; const h = H(x, z); if (h > 1.2) bush.push([x, h, z, 0.5 + rnd() * 0.5]); }
    const bushM = new THREE.InstancedMesh(lumpy(new THREE.SphereGeometry(1, 12, 9), 0.12, 0.7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), bush.length);
    bush.forEach(([x, y, z, k2], k) => { m.compose(v.set(x, y + k2 * 0.6, z), q, sv.set(k2, k2 * 0.8, k2)); bushM.setMatrixAt(k, m); bushM.setColorAt(k, col.setHex([0x4F8A43, 0x5E9A4F, 0x3F7A4A][k % 3])); });
    const flM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 4), new THREE.MeshStandardMaterial({ color: 0xffffff }), flower.length);
    flower.forEach(([x, y, z], k) => { m.makeTranslation(x, y + 0.35, z); flM.setMatrixAt(k, m); flM.setColorAt(k, col.setHex([0xF28DB2, 0xF7D154, 0xFFFFFF, 0xB58CF2, 0xF2795A][k % 5])); });
    bushM.castShadow = true; sc.add(bushM, flM);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9AA3AC, flatShading: true }), 90);
    for (let k = 0; k < 90; k++) { let x = (rnd() - 0.5) * 440, z = (rnd() - 0.5) * 440; let rr = 0.6 + rnd() * 2.2; if (this.nearRoad(x, z).d < 7 + rr || DISTRICTS.some(d => Math.hypot(x - d.cx, z - d.cz) < d.r * 1.25)) rr = 0.0001; m.compose(v.set(x, H(x, z) + rr * 0.2, z), q.setFromEuler(new THREE.Euler(rnd(), rnd() * 3, rnd())), sv.set(rr, rr * 0.7, rr)); rocks.setMatrixAt(k, m); }
    q.identity(); rocks.castShadow = true; sc.add(rocks);
    const boatM = new THREE.MeshStandardMaterial({ color: 0xE85D4A });
    this.boats = [0.2, 0.62].map(u => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 3.6), boatM); b.castShadow = true; sc.add(b); return { m: b, u, dir: u < 0.5 ? 1 : -1 }; });
  }

  buildSky() {
    let s = 5; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    this.clouds = [];
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.94 });
    for (let k = 0; k < 8; k++) {
      const cg = new THREE.Group(), n = 3 + Math.floor(rnd() * 3);
      for (let j = 0; j < n; j++) { const p = new THREE.Mesh(lumpy(new THREE.SphereGeometry(3 + rnd() * 3, 14, 10), 0.08, k), cm); p.position.set(j * 4 - n * 2, rnd() * 2, (rnd() - 0.5) * 4); p.scale.y = 0.6; p.castShadow = true; cg.add(p); }
      cg.position.set((rnd() - 0.5) * 380, 72 + rnd() * 14, (rnd() < 0.5 ? -1 : 1) * (140 + rnd() * 70)); this.scene.add(cg); this.clouds.push(cg);
    }
  }

  buildCars() {
    const colors = [0xE85D4A, 0xF2F0EA, 0x3B6EA8, 0xF2A93B, 0x5E9A4F, 0x2C2F35];
    for (let i = 0; i < 12; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 3), new THREE.MeshStandardMaterial({ color: colors[i % colors.length] })); body.position.y = 0.7;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 1.6), new THREE.MeshStandardMaterial({ color: 0x1E2630 })); cab.position.y = 1.4;
      body.castShadow = true; car.add(body, cab); this.scene.add(car);
      const rd = this.roads[i % this.roads.length];
      this.cars.push({ g: car, rd, u: (i * 0.37) % 1, dir: i % 2 ? 1 : -1, speed: 9 / rd.len });
    }
  }
  sampleRoad(rd, u) {
    const f = u * (rd.pts.length - 1), i = Math.min(rd.pts.length - 2, Math.floor(f)), t = f - i, a = rd.pts[i], b = rd.pts[i + 1];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, tx: b.x - a.x, tz: b.z - a.z };
  }

  person(o) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const M = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const skin = M(o.skin, 0.6), shirt = M(o.shirt), pants = M(o.pants), shoe = M(0xF2F0EA, 0.5);
    const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; body.add(m); return m; };
    [-0.24, 0.24].forEach(x => { add(new THREE.CapsuleGeometry(0.2, 1.05, 4, 10), pants, x, 0.85, 0); add(new THREE.BoxGeometry(0.34, 0.18, 0.56).translate(0, 0, 0.08), shoe, x, 0.1, 0); });
    add(new THREE.CapsuleGeometry(0.46, 0.75, 6, 14), shirt, 0, 2.05, 0).scale.set(1, 1, 0.72);
    const arms = [-0.62, 0.62].map(x => { const a = new THREE.Group(); a.position.set(x, 2.55, 0); const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.95, 4, 10), shirt); s.position.y = -0.55; s.castShadow = true; const hnd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skin); hnd.position.y = -1.12; a.add(s, hnd); a.rotation.z = x < 0 ? -0.08 : 0.08; body.add(a); return a; });
    add(new THREE.CylinderGeometry(0.15, 0.17, 0.25, 10), skin, 0, 2.85, 0);
    add(new THREE.SphereGeometry(0.44, 18, 14), skin, 0, 3.32, 0).scale.set(0.92, 1.05, 0.95);
    if (o.hair) add(new THREE.SphereGeometry(0.47, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M(o.hair, 0.9), 0, 3.4, -0.03);
    if (o.glasses) { const gl = M(0x111111, 0.3); [-0.16, 0.16].forEach(x => add(new THREE.TorusGeometry(0.11, 0.025, 6, 14), gl, x, 3.36, 0.4)); }
    if (o.cap) { add(new THREE.SphereGeometry(0.47, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M(o.cap), 0, 3.42, 0); add(new THREE.BoxGeometry(0.62, 0.05, 0.4), M(o.cap), 0, 3.45, 0.42); }
    return { g, body, arms };
  }
  makeCar() {
    const car = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color: 0xFF6A1F, metalness: 0.4, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x1A2430, metalness: 0.9, roughness: 0.05 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.9, 4.2, 4, 0.3), paint); body.position.y = 0.85; body.castShadow = true;
    const cab = new THREE.Mesh(new RoundedBoxGeometry(1.86, 0.75, 2.2, 4, 0.28), glass); cab.position.set(0, 1.55, -0.2); cab.castShadow = true;
    const roof = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.12, 1.7, 2, 0.05), paint); roof.position.set(0, 1.94, -0.25);
    car.add(body, cab, roof);
    const tire = new THREE.MeshStandardMaterial({ color: 0x1B1B1B, roughness: 0.9 }), rim = new THREE.MeshStandardMaterial({ color: 0xC8CCD0, metalness: 0.8, roughness: 0.3 });
    [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]].forEach(([sx, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 18), tire); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.98, 0.42, z); w.castShadow = true; const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12), rim); rr.rotation.z = Math.PI / 2; rr.position.copy(w.position); car.add(w, rr); });
    this.headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.2 });
    const tail = new THREE.MeshStandardMaterial({ color: 0x881111, emissive: 0xff2222, emissiveIntensity: 0.4 });
    [-0.68, 0.68].forEach(x => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.06), this.headMat); h.position.set(x, 0.95, 2.11); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.06), tail); tl.position.set(x, 0.98, -2.11); car.add(h, tl); });
    return car;
  }

  buildAvatar() {
    const A = this.person({ skin: 0xC98B62, shirt: 0x1C1F24, pants: 0x2D3138, hair: 0x1A1410, glasses: true });
    const a = this.avatar = A.g, body = this.avBody = A.body; this.avArms = A.arms;
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xF2B233, roughness: 0.4 })); hat.position.y = 3.45; hat.visible = false; hat.castShadow = true; body.add(hat);
    this.hat = hat;
    this.marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({ color: 0xFF7A2F, emissive: 0xFF7A2F, emissiveIntensity: 0.8 }));
    this.marker.position.y = 4.7; a.add(this.marker);
    const h = byId.gate; h.insideY = this.ground(h.inside[0], h.inside[1]) + 0.3;
    const outPts = this.entry.pts.filter(p => p.z > 125 && p.z < 139).reverse(); this.gateOut = outPts; this.gateHead = this.entry.pts.slice(this.entry.pts.indexOf(outPts[outPts.length - 1]));
    a.position.set(h.inside[0], h.insideY, h.inside[1]); a.rotation.y = Math.PI * 0.95; this.scene.add(a);
    this.at = 'gate';
    const V = this.person({ skin: 0xE8B894, shirt: 0x2FA39A, pants: 0x4A5568, cap: 0xF2F0EA });
    const v = this.visitor = V.g; this.viBody = V.body;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 6, 24), new THREE.MeshBasicMaterial({ color: 0x2FA39A })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; v.add(ring);
    v.position.set(h.inside[0] - 1.8, this.ground(h.inside[0] - 1.8, h.inside[1] + 1.4) + 0.3, h.inside[1] + 1.4); v.rotation.y = Math.PI * 0.95; this.scene.add(v);
    const car = this.avCar = this.makeCar(); this.scene.add(car);
    const cp = outPts[outPts.length - 1], cq = outPts[outPts.length - 2];
    car.position.set(cp.x, cp.y + 0.15, cp.z); car.rotation.y = Math.atan2(cq.x - cp.x, cq.z - cp.z);
  }

  // Dijkstra over districts, then stitch road samples (+ arcs around district edges between roads)
  route(from, to) {
    const nodes = new Set(); this.roads.forEach(r => { nodes.add(r.a); nodes.add(r.b); });
    const dist = {}, prev = {}, Q = new Set(nodes); nodes.forEach(n => { dist[n] = Infinity; }); dist[from] = 0;
    while (Q.size) {
      let u = null; Q.forEach(k => { if (u === null || dist[k] < dist[u]) u = k; });
      if (dist[u] === Infinity) break; Q.delete(u); if (u === to) break;
      this.roads.forEach(rd => { const v = rd.a === u ? rd.b : rd.b === u ? rd.a : null; if (v && Q.has(v) && dist[u] + rd.len < dist[v]) { dist[v] = dist[u] + rd.len; prev[v] = { u, rd }; } });
    }
    const chain = []; let c = to; while (c !== from && prev[c]) { chain.unshift(prev[c]); c = prev[c].u; }
    const pts = [];
    chain.forEach((step, k) => { let seq = step.rd.a === step.u ? step.rd.pts : step.rd.pts.slice().reverse(); if (k > 0) seq = seq.slice(1); seq.forEach(p => pts.push({ x: p.x, y: p.y, z: p.z })); });
    return { pts, river: chain.some(st => st.rd.river.includes(true)) };
  }

  goTo(id) {
    const d = byId[id]; if (!d) return;
    this.selected = id;
    this.ring.visible = true; this.ring.position.set(d.cx, d.lvl + 0.6, d.cz); this.ringBase = d.r / 16 * 1.12;
    const a = this.avatar, inside = { x: d.inside[0], y: d.insideY ?? d.lvl + 0.35, z: d.inside[1] };
    this.hat.visible = id === 'construction' || id === 'future';
    this.queue = [];
    const frame = () => { this.camGoal = id === 'gate' ? { target: this.gateCam.target.clone(), dist: this.gateCam.dist } : { target: new THREE.Vector3(d.cx, d.lvl, d.cz), dist: 70 + d.r * 1.4 }; };
    const v = this.visitor, car = this.avCar;
    if (id === this.at) { frame(); this.emit('city-status', { text: id === 'gate' ? 'Welcome to Taleh’s City' : 'You are at ' + d.name, arrived: id }); return; }
    const { pts, river } = this.route(this.at, id);
    if (!pts.length) return;
    const full = [...(this.at === 'gate' ? this.gateHead : []), ...pts, ...(id === 'gate' ? this.gateHead.slice().reverse() : [])].map(p => ({ x: p.x, y: p.y, z: p.z }));
    if (this.instant || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ap = full, e = ap[ap.length - 1], p = ap[ap.length - 2] || e;
      car.position.set(e.x, e.y + 0.15, e.z); car.rotation.y = Math.atan2(e.x - p.x, e.z - p.z);
      a.visible = v.visible = true; a.position.set(inside.x, inside.y, inside.z); v.position.set(inside.x + 2, inside.y, inside.z + 1.5);
      this.at = id; frame(); this.emit('city-status', { text: 'Arrived at ' + d.name, arrived: id }); return;
    }
    let len = 0; for (let i = 1; i < full.length; i++) len += Math.hypot(full[i].x - full[i - 1].x, full[i].z - full[i - 1].z);
    const drive = [{ x: car.position.x, y: car.position.y - 0.15, z: car.position.z }, ...full].map(p => ({ x: p.x, y: p.y + 0.15, z: p.z }));
    if (a.visible) this.queue.push({ type: 'board', status: 'Taleh and you are getting into the car…' });
    this.queue.push({ type: 'path', pts: drive, car: true, to: id, speed: this.cockpit ? Math.max(22, len / 7) : Math.max(32, len / 3.6), status: 'Driving to ' + d.name + (river ? ' · crossing the river…' : '…') });
    this.queue.push({ type: 'alight', id });
    this.queue.push({ type: 'arrive', id });
    this.at = id; this.userCam = false;
  }

  setYear(y, snap) {
    this.year = +y;
    this.groups.forEach(g => {
      const u = g.userData; if (!u || u.year === undefined) return;
      let target = this.year >= u.year ? 1 : 0;
      if (u.kind === 'ghost') target = 1;
      if (u.kind === 'site' && target) {
        const doneNow = u.done && this.year >= u.done;
        target = doneNow ? 1 : 0.45;
        if (u.crane) u.crane.visible = !doneNow; if (u.scaf) u.scaf.visible = !doneNow;
        if (u.crane && !doneNow) u.crane.position.y = -u.h * 0.55;
      }
      if (u.ghost) u.ghost.material.opacity = this.year >= u.year ? 0.32 : 0.14;
      u.target = target;
      if (snap) { g.scale.y = Math.max(0.001, target); g.visible = target > 0; }
    });
  }
  setNight(on) { this.night = !!on; }
  setInstant(on) { this.instant = !!on; }
  /** Ride inside the car (windshield view) while driving. */
  setCockpit(on) { this.cockpit = !!on; if (!on && this.ck) this.endCockpit(); }
  setTalking(on) { this.talking = !!on; }

  /** Close-up on Taleh at the entrance; framing differs for portrait screens. */
  introView() {
    this.intro = true; this.queue = []; this.camGoal = null; this.userCam = false;
    const a = this.avatar.position, portrait = this.clientWidth / Math.max(1, this.clientHeight) < 0.8;
    const [o, t, want] = portrait ? [[2, 22, 30], [-0.4, 0.5, 0], this.clientHeight < 720 ? 0.2 : 0.3] : [[3, 7.5, 17], [-0.3, 2.8, 0], 0.45];
    this.controls.target.set(a.x + t[0], a.y + t[1], a.z + t[2]);
    this.camera.position.set(a.x + o[0], a.y + o[1], a.z + o[2]);
    // Tilt so Taleh's head lands at a set height on screen (portrait: top third, above the speech card).
    const dist = this.camera.position.distanceTo(this.controls.target);
    for (let i = 0; i < 4; i++) {
      this.controls.update(); this.camera.updateMatrixWorld();
      const h = this.avatarScreen(); if (!this.clientHeight) break;
      this.controls.target.y -= (h.y / this.clientHeight - want) * dist * 0.55;
    }
    this.controls.update();
  }
  /** The intro's close-up on Taleh, without the intro flag (used for the contact card at the gate). */
  closeUp() { this.introView(); this.intro = false; this.at = 'gate'; }
  introEnd() {
    this.intro = false; this.talking = false;
    if (!this.queue.length) this.camGoal = { target: this.gateCam.target.clone(), dist: this.gateCam.dist };
  }
  /** Taleh's head in element pixels, for placing a speech bubble. */
  avatarScreen() {
    const v = this.avatar.position.clone(); v.y += 3.4; v.project(this.camera);
    return { x: (v.x + 1) / 2 * this.clientWidth, y: (1 - v.y) / 2 * this.clientHeight, visible: this.avatar.visible && v.z < 1 };
  }
  /** Names of a district's buildings (monuments excluded), in CMS order. */
  buildingsOf(id) { return B.filter(b => b.d === id && b.kind !== 'obelisk').map(b => b.name); }
  /** Walk view: camera on one building, Taleh and the visitor at its door. */
  focusBuilding(name) {
    const meshes = this.pickables.filter(m => m.userData.building === name); if (!meshes.length) return false;
    const box = new THREE.Box3(); meshes.forEach(m => box.expandByObject(m));
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const d = byId[meshes[0].userData.district];
    // Look from the district's plaza side so the surrounding forest stays behind the camera.
    const flat = new THREE.Vector3(d.cx - c.x, 0, d.cz - c.z); if (flat.length() < 1) flat.set(0.6, 0, 0.8); flat.normalize();
    const door = { x: c.x + flat.x * (Math.max(size.x, size.z) / 2 + 3), z: c.z + flat.z * (Math.max(size.x, size.z) / 2 + 3) };
    const a = this.avatar, v = this.visitor, face = Math.atan2(flat.x, flat.z);
    this.queue = []; a.visible = v.visible = true; this.talking = false;
    a.position.set(door.x, this.ground(door.x, door.z) + 0.3, door.z); a.rotation.y = face;
    const vx = door.x + flat.z * 2.2, vz = door.z - flat.x * 2.2; v.position.set(vx, this.ground(vx, vz) + 0.3, vz); v.rotation.y = face;
    // Aim at Taleh at the door with the building behind him; a steep angle looks over neighbours and trees.
    const dir = new THREE.Vector3(flat.x, 1.05, flat.z).normalize();
    // Portrait screens: look at a point in front of Taleh so he sits in the top third, above the bottom card.
    const lead = this.clientWidth / Math.max(1, this.clientHeight) < 0.8 ? 7 : -2;
    const target = new THREE.Vector3(door.x + flat.x * lead, a.position.y + 3 + Math.min(size.y * 0.15, 3), door.z + flat.z * lead);
    this.at = d.id; this.selected = d.id;
    this.userCam = false; this.camGoal = { target, dist: 34 + Math.min(size.y, 24) * 0.5, dir };
    return true;
  }
  /** Finish the current drive at once. */
  skipDrive() {
    const q = this.queue[0]; if (!q || q.type !== 'path') return;
    const e = q.pts[q.pts.length - 1], p = q.pts[q.pts.length - 2] || e, obj = q.car ? this.avCar : this.avatar;
    obj.position.set(e.x, e.y, e.z); obj.rotation.y = Math.atan2(e.x - p.x, e.z - p.z); q.i = q.pts.length;
  }

  startCockpit(q) {
    const d = byId[q.to];
    this.ck = { yaw: this.avCar.rotation.y, look: null };
    this.avCar.visible = false; this.camera.fov = 58; this.camera.updateProjectionMatrix();
    this.emit('city-drive', { on: true, to: q.to, name: d ? d.name : '' });
  }
  endCockpit() {
    if (!this.ck) return;
    const car = this.avCar, yaw = this.ck.yaw; this.ck = null;
    car.visible = true; this.camera.fov = 32; this.camera.updateProjectionMatrix();
    if (!this.userCam) {
      this.controls.target.copy(car.position);
      this.camera.position.set(car.position.x - Math.sin(yaw) * 13, car.position.y + 10, car.position.z - Math.cos(yaw) * 13);
    }
    this.emit('city-drive', { on: false });
  }
  cockpitCam(q, dt) {
    const car = this.avCar, ck = this.ck;
    let dy = car.rotation.y - ck.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    ck.yaw += dy * Math.min(1, dt * 4);
    const sy = Math.sin(ck.yaw), cy = Math.cos(ck.yaw), side = 0.35, back = -0.2;
    this.camera.position.set(car.position.x + cy * side + sy * back, car.position.y + 2.3, car.position.z - sy * side + cy * back);
    const ahead = new THREE.Vector3(this.camera.position.x + sy * 12, this.camera.position.y - 1.1, this.camera.position.z + cy * 12);
    ck.look = ck.look ? ck.look.lerp(ahead, Math.min(1, dt * 6)) : ahead;
    this.camera.lookAt(ck.look);
  }
  resetView() { this.camGoal = { target: new THREE.Vector3(0, 0, 0), dist: 300 }; this.ring.visible = false; this.selected = null; }
  gateView() { this.queue = []; this.camGoal = null; this.userCam = true; this.controls.target.copy(this.gateCam.target); this.camera.position.copy(this.gateCam.pos); }

  tick(dt) {
    const t = this.clock.elapsedTime;
    this.nb = THREE.MathUtils.lerp(this.nb || 0, this.night ? 1 : 0, 0.06); const nb = this.nb;
    this.fogDay = this.fogDay || this.dayBg.clone(); this.scene.fog.color.copy(this.dayBg).lerp(this.nightBg, nb);
    const su = this.sky.material.uniforms; su.sunPosition.value.copy(this.sun.position).normalize().lerp(new THREE.Vector3(0.4, -0.08, 0.6), nb); su.rayleigh.value = 1.4 - nb; su.mieCoefficient.value = 0.004 * (1 - nb * 0.8);
    this.scene.environment = nb > 0.5 ? this.envNight : this.envDay;
    this.renderer.toneMappingExposure = 0.5 - 0.15 * nb; this.bloom.strength = 0.04 + 0.8 * nb; this.bloom.threshold = 0.95 - 0.4 * nb;
    if (this.waterNormal) { this.waterNormal.offset.x = t * 0.004; this.waterNormal.offset.y = t * 0.0025; }
    if (this.riverNormal) { this.riverNormal.offset.y = -t * 0.035; this.riverNormal.offset.x = Math.sin(t * 0.2) * 0.01; this.riverNormal2.offset.y = -t * 0.02; }
    if (this.headMat) this.headMat.emissiveIntensity = 0.2 + 2.5 * nb;
    this.hemi.intensity = 0.3 - 0.2 * nb; this.sun.intensity = 3.8 - 3.4 * nb;
    this.sun.color.setHex(0xfff1dc).lerp(new THREE.Color(0x8fa8ff), nb);
    this.winMats.forEach(m => m.emissiveIntensity = 1.4 * nb); this.bulbMat.emissiveIntensity = 2.5 * nb;
    if (this.signMat) this.signMat.emissiveIntensity = 0.05 + 0.9 * nb;
    this.groups.forEach(g => {
      const u = g.userData; if (u.target === undefined) return;
      g.scale.y += (Math.max(0.001, u.target) - g.scale.y) * Math.min(1, dt * 5); g.visible = g.scale.y > 0.01;
      if (u.jib) u.jib.rotation.y = Math.sin(t * 0.4 + g.position.x) * 0.9;
    });
    this.cars.forEach(c => {
      c.u += c.speed * c.dir * dt; if (c.u > 1) { c.u = 1; c.dir = -1; } if (c.u < 0) { c.u = 0; c.dir = 1; }
      const p = this.sampleRoad(c.rd, c.u), l = Math.hypot(p.tx, p.tz) || 1, lane = 1.5 * c.dir;
      c.g.position.set(p.x + p.tz / l * lane, p.y + 0.1, p.z - p.tx / l * lane); c.g.rotation.y = Math.atan2(p.tx * c.dir, p.tz * c.dir);
    });
    this.boats.forEach(b => {
      b.u += b.dir * dt * 0.006; if (b.u > 0.9) b.dir = -1; if (b.u < 0.1) b.dir = 1;
      const p = RIVER.getPointAt(b.u), tg = RIVER.getTangentAt(b.u); b.m.position.set(p.x + tg.z * 2.2 * b.dir, 0.05 + Math.sin(t * 1.8 + b.u * 40) * 0.05, p.z - tg.x * 2.2 * b.dir); b.m.rotation.y = Math.atan2(tg.x * b.dir, tg.z * b.dir);
    });
    if (this.parkBoat) { this.parkBoat.position.x = LAKE.x - 3 + Math.sin(t * 0.3) * 2.5; this.parkBoat.rotation.y = Math.cos(t * 0.3) * 0.6; }
    this.clouds.forEach((c, k) => { c.position.x += dt * (2 + k * 0.35); if (c.position.x > 220) c.position.x = -220; });
    this.beacons.forEach(m => { m.emissiveIntensity = Math.sin(t * 4) > 0.6 ? 2.5 : 0.2; });
    this.ring.scale.setScalar((this.ringBase || 1) * (1 + Math.sin(t * 3) * 0.03));
    this.marker.position.y = 4.7 + Math.sin(t * 3) * 0.2; this.marker.rotation.y = t * 1.5;
    const walking = this.queue.length && this.queue[0].type === 'walk2';
    if (this.talking && this.avArms && !this.queue.length) { this.avArms.forEach((ar, k) => { ar.rotation.x = -0.5 + Math.sin(t * 5 + k * 1.9) * 0.45; }); this.avBody.position.y = Math.abs(Math.sin(t * 7)) * 0.08; this.avBody.rotation.y = Math.sin(t * 1.3) * 0.12; }
    else if (this.avArms) this.avArms.forEach((ar, k) => { ar.rotation.x = walking ? Math.sin(t * 10 + k * Math.PI) * 0.6 : (this.at === 'gate' && k === 1 && !this.queue.length ? -2.4 + Math.sin(t * 6) * 0.35 : 0); });
    if (!this.talking && !this.queue.length && this.avatar.visible && this.at === 'gate') this.avBody.rotation.y = Math.sin(t * 1.5) * 0.15;
    if (this.flags) this.flags.forEach((f, k) => { f.rotation.y = Math.sin(t * 2.2 + k) * 0.25; });
    this.runQueue(dt);
    const ctl = this.controls;
    if (this.ck) { const q = this.queue[0]; if (q && q.type === 'path' && q.car) { this.cockpitCam(q, dt); this.composer.render(); return; } this.endCockpit(); }
    if (this.queue.length && !this.userCam) { const f = this.avCar.visible ? this.avCar.position : this.avatar.position; this.camGoal = { target: f.clone(), dist: 135 }; }
    if (this.camGoal) {
      const off = this.camera.position.clone().sub(ctl.target), curD = off.length(), g = this.camGoal;
      ctl.target.lerp(g.target, 0.06);
      if (g.dir) off.normalize().lerp(g.dir, 0.06).normalize();
      off.setLength(curD + (g.dist - curD) * 0.05);
      this.camera.position.copy(ctl.target).add(off);
      const aligned = !g.dir || off.clone().normalize().dot(g.dir) > 0.999;
      if (!this.queue.length && aligned && ctl.target.distanceTo(g.target) < 0.2 && Math.abs(curD - g.dist) < 0.5) this.camGoal = null;
    }
    ctl.update(); this.composer.render();
  }

  runQueue(dt) {
    const q = this.queue[0]; if (!q) return;
    const a = this.avatar, car = this.avCar;
    if (q.status && !q.announced) { q.announced = true; this.emit('city-status', { text: q.status }); }
    if (q.type === 'path') {
      const obj = q.car ? car : a;
      if (q.i === undefined) { q.i = 1; if (!q.pts[0]) q.pts[0] = { x: obj.position.x, y: obj.position.y, z: obj.position.z }; q.from = q.pts[0]; if (q.car && this.cockpit && !this.userCam && !this.ck) this.startCockpit(q); else if (q.car && this.ck) this.emit('city-drive', { on: true, to: q.to, name: byId[q.to] ? byId[q.to].name : '' }); }
      let mv = q.speed * dt;
      while (mv > 0 && q.i < q.pts.length) {
        const tg = q.pts[q.i], dx = tg.x - obj.position.x, dz = tg.z - obj.position.z, dist = Math.hypot(dx, dz);
        if (dist <= mv) { obj.position.set(tg.x, tg.y, tg.z); mv -= dist; q.from = tg; q.i++; continue; }
        obj.position.x += dx / dist * mv; obj.position.z += dz / dist * mv;
        const seg = Math.hypot(tg.x - q.from.x, tg.z - q.from.z) || 1, f = 1 - (dist - mv) / seg;
        obj.position.y = q.from.y + (tg.y - q.from.y) * Math.min(1, Math.max(0, f));
        obj.rotation.y = Math.atan2(dx, dz); mv = 0;
      }
      if (q.i >= q.pts.length) { this.queue.shift(); if (this.ck) this.endCockpit(); }
    } else if (q.type === 'walk2') {
      const v = this.visitor, bob = Math.abs(Math.sin(this.clock.elapsedTime * 10)) * 0.25;
      const stepTo = (obj, tg) => { const dx = tg.x - obj.position.x, dz = tg.z - obj.position.z, d = Math.hypot(dx, dz), mv = 11 * dt; if (d <= mv) { obj.position.set(tg.x, tg.y, tg.z); return true; } obj.position.x += dx / d * mv; obj.position.z += dz / d * mv; obj.position.y += (tg.y - obj.position.y) * Math.min(1, mv / d); obj.rotation.y = Math.atan2(dx, dz); return false; };
      const da = stepTo(a, q.targets[0]), dv = stepTo(v, q.targets[1]);
      this.avBody.position.y = da ? 0 : bob * 0.5; this.viBody.position.y = dv ? 0 : Math.abs(Math.sin(this.clock.elapsedTime * 10 + 1.3)) * 0.12;
      if (da && dv) { this.avBody.position.y = this.viBody.position.y = 0; if (q.hide) { a.visible = v.visible = false; } this.queue.shift(); }
    } else if (q.type === 'board') {
      const c = car.position, r = car.rotation.y, sx = Math.cos(r), sz = -Math.sin(r);
      this.queue[0] = { type: 'walk2', hide: true, status: q.status, announced: true, targets: [{ x: c.x - sx * 1.6, y: c.y + 0.2, z: c.z - sz * 1.6 }, { x: c.x + sx * 1.6, y: c.y + 0.2, z: c.z + sz * 1.6 }] };
    } else if (q.type === 'alight') {
      const v = this.visitor, c = car.position, r = car.rotation.y, sx = Math.cos(r), sz = -Math.sin(r);
      a.visible = v.visible = true;
      a.position.set(c.x - sx * 1.8, c.y + 0.2, c.z - sz * 1.8); v.position.set(c.x + sx * 1.8, c.y + 0.2, c.z + sz * 1.8);
      const d = byId[q.id], ins = { x: d.inside[0], y: d.insideY ?? d.lvl + 0.35, z: d.inside[1] };
      const ox = ins.x - c.x, oz = ins.z - c.z, ol = Math.hypot(ox, oz) || 1;
      this.queue[0] = { type: 'walk2', status: 'Getting out at ' + d.name + '…', targets: [ins, { x: ins.x - oz / ol * 2.2, y: ins.y, z: ins.z + ox / ol * 2.2 }] };
    }
    else if (q.type === 'arrive') {
      const d = byId[q.id];
      this.camGoal = q.id === 'gate' ? { target: this.gateCam.target.clone(), dist: this.gateCam.dist } : { target: new THREE.Vector3(d.cx, d.lvl, d.cz), dist: 70 + d.r * 1.4 };
      this.emit('city-status', { text: 'Arrived at ' + d.name, arrived: q.id }); this.queue.shift();
    }
  }

  makePlan() {
    const V = 125, f = n => n.toFixed(1), poly = pts => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L') + ' Z', line = pts => 'M' + pts.map(p => f(p.x) + ' ' + f(p.z)).join(' L');
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + -V + ' ' + -V + ' ' + 2 * V + ' ' + 2 * V + '"><rect x="' + -V + '" y="' + -V + '" width="' + 2 * V + '" height="' + 2 * V + '" fill="#93BE72"/>';
    s += '<path d="' + line(RIVER_PTS) + '" fill="none" stroke="#5FAED6" stroke-width="10" stroke-linecap="round"/>';
    PONDS.forEach(([x, z, r]) => { s += '<circle cx="' + x + '" cy="' + z + '" r="' + r + '" fill="#5FAED6"/>'; });
    this.roads.forEach(rd => { s += '<path d="' + line(rd.pts) + '" fill="none" stroke="#D3CEC4" stroke-width="8" stroke-linecap="round"/><path d="' + line(rd.pts) + '" fill="none" stroke="#4B525B" stroke-width="6" stroke-linecap="round"/>'; });
    const hex = c => '#' + new THREE.Color(c).getHexString();
    DISTRICTS.forEach(d => { s += '<path d="' + poly(blob(d, 1.05)) + '" fill="#CFCBC2"/><path d="' + poly(blob(d)) + '" fill="' + hex(d.plot) + '"/>'; });
    s += '<path d="' + poly(Array.from({ length: 64 }, (_, k) => { const a = k / 64 * Math.PI * 2, r = LAKE.r(a) + 1.6; return [LAKE.x + Math.cos(a) * r, LAKE.z + Math.sin(a) * r]; })) + '" fill="#E3D3A6"/>';
    s += '<path d="' + poly(Array.from({ length: 64 }, (_, k) => { const a = k / 64 * Math.PI * 2, r = LAKE.r(a); return [LAKE.x + Math.cos(a) * r, LAKE.z + Math.sin(a) * r]; })) + '" fill="#5FAED6"/>';
    s += '<path d="' + line(this.entry.pts) + '" fill="none" stroke="#4B525B" stroke-width="6"/><rect x="20" y="119" width="14" height="3" fill="#1B2A3A"/>';
    const short = { park: 'Central Park', gate: 'Entrance', education: 'Education', business: 'Business', innovation: 'Innovation', tech: 'Tech Park', construction: 'Construction', research: 'R&amp;D', residential: 'Residential', future: 'Future' };
    DISTRICTS.forEach(d => { const y = d.id === 'park' ? 24 : d.cz + 2; s += '<text x="' + d.cx + '" y="' + y + '" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="7" fill="#1B2A3A">' + short[d.id] + '</text>'; });
    s += '</svg>';
    return {
      src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s),
      spots: DISTRICTS.map(d => ({ id: d.id, name: d.name, left: ((d.cx + V) / (2 * V) * 100).toFixed(2), top: ((d.cz + V) / (2 * V) * 100).toFixed(2), size: (d.r * 2.2 / (2 * V) * 100).toFixed(2) }))
    };
  }
}
if (!customElements.get('city-scene')) customElements.define('city-scene', CityScene);
