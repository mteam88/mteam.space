// things that turn: real 3D solids, lit with real maths, shaded by how many dots each cell gets (Dec 9 board, round 4)
(() => {
setName('solids');
const G = 'Things that turn';
const TAU = Math.PI * 2;

/* ---------- a tiny software renderer ---------- */
// 4x4 ordered dither: a cell is lit when its threshold is under the local brightness, so light = density of dots
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
// frames that are costly to compute are cached per 1/30 s
function cached(fn, ms) { const c = new Map(); ms = ms || 33; return t => { const k = Math.floor(t / ms); let v = c.get(k); if (!v) { v = fn(k * ms); c.set(k, v); } return v.slice(); }; }
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// 3x3 rotation matrices (row-major arrays of 9)
const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const mm = (A, B) => { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; };
const mv = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z];

// a z-buffer of W x H cells; each cell remembers the nearest surface's normal and a material tag
function Buf(W, H) { const n = W * H; return { W, H, z: new Float32Array(n).fill(-1e9), nx: new Float32Array(n), ny: new Float32Array(n), nz: new Float32Array(n), tag: new Int16Array(n).fill(-1) }; }
// cam: { M: rotation, ortho, K: cells per unit (at the focal distance), D: camera distance, cx, cy }
// view space: x right, y up, z toward the viewer
function project(cam, P, N, out, outN) {
  const n = P.length / 3, M = cam.M;
  for (let i = 0; i < n; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
    const vx = M[0] * x + M[1] * y + M[2] * z, vy = M[3] * x + M[4] * y + M[5] * z, vz = M[6] * x + M[7] * y + M[8] * z;
    const k = cam.ortho ? cam.K : cam.K * cam.D / (cam.D - vz);
    out[3 * i] = cam.cx + vx * k; out[3 * i + 1] = cam.cy - vy * k; out[3 * i + 2] = vz;
    if (N) { const a = N[3 * i], b = N[3 * i + 1], c = N[3 * i + 2]; outN[3 * i] = M[0] * a + M[1] * b + M[2] * c; outN[3 * i + 1] = M[3] * a + M[4] * b + M[5] * c; outN[3 * i + 2] = M[6] * a + M[7] * b + M[8] * c; }
  }
}
// rasterise triangles (indices F) into B, testing cell centres; normals are interpolated (smooth) unless flat is set
function raster(B, S, SN, F, tags, tag0) {
  const W = B.W, H = B.H;
  for (let f = 0; f < F.length; f += 3) {
    const a = F[f], b = F[f + 1], c = F[f + 2];
    const ax = S[3 * a], ay = S[3 * a + 1], bx = S[3 * b], by = S[3 * b + 1], cx = S[3 * c], cy = S[3 * c + 1];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - .5));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - .5));
    if (x0 > x1 || y0 > y1) continue;
    const tg = tags ? tags[f / 3] : tag0;
    for (let y = y0; y <= y1; y++) {
      const py = y + .5;
      for (let x = x0; x <= x1; x++) {
        const px = x + .5;
        const w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * S[3 * a + 2] + w1 * S[3 * b + 2] + w2 * S[3 * c + 2], k = y * W + x;
        if (z <= B.z[k]) continue;
        B.z[k] = z; B.tag[k] = tg;
        B.nx[k] = w0 * SN[3 * a] + w1 * SN[3 * b] + w2 * SN[3 * c];
        B.ny[k] = w0 * SN[3 * a + 1] + w1 * SN[3 * b + 1] + w2 * SN[3 * c + 1];
        B.nz[k] = w0 * SN[3 * a + 2] + w1 * SN[3 * b + 2] + w2 * SN[3 * c + 2];
      }
    }
  }
}
// Blinn-Phong in view space, two-sided; returns brightness 0..1+
function phong(nx, ny, nz, L, Hh, amb, kd, ks, sh) {
  const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
  const d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), s = Math.max(0, nx * Hh[0] + ny * Hh[1] + nz * Hh[2]);
  return amb + kd * d + (ks ? ks * Math.pow(s, sh) : 0);
}
// cells → dots: a cell is lit when the dither threshold is under its brightness; bright cells are ink, the rest mute
function shadeOut(B, f, shade, ox, oy) {
  ox = ox || 0; oy = oy || 0;
  for (let k = 0; k < B.W * B.H; k++) {
    if (B.tag[k] < 0) continue; const x = k % B.W, y = (k / B.W) | 0;
    const r = shade(B.nx[k], B.ny[k], B.nz[k], B.tag[k], x, y); if (!r) continue;
    if (bayer(x, y) < r[0]) f.push([x + ox, y + oy, r[1]]);
  }
  return f;
}
// a light from upper left, in front
const LIGHT = norm([-0.5, 0.62, 0.6]), HALF = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
// vertex normals from a triangle mesh (area-weighted)
function vnormals(P, F) {
  const N = new Float32Array(P.length);
  for (let f = 0; f < F.length; f += 3) {
    const a = 3 * F[f], b = 3 * F[f + 1], c = 3 * F[f + 2];
    const n = cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]);
    for (const v of [a, b, c]) { N[v] += n[0]; N[v + 1] += n[1]; N[v + 2] += n[2]; }
  }
  return N;
}
// a (u, v) grid of points → a mesh; fn(u, v) returns [x,y,z] or [x,y,z, nx,ny,nz]; wrapU/wrapV join the ends
function gridMesh(nu, nv, fn, wrapU, wrapV) {
  const cu = wrapU ? nu : nu + 1, cv = wrapV ? nv : nv + 1, P = new Float32Array(cu * cv * 3), N = new Float32Array(cu * cv * 3), F = [];
  let hasN = false;
  for (let i = 0; i < cu; i++) for (let j = 0; j < cv; j++) { const p = fn(i / nu, j / nv), k = 3 * (i * cv + j); P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; if (p.length > 3) { hasN = true; N[k] = p[3]; N[k + 1] = p[4]; N[k + 2] = p[5]; } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const i1 = (i + 1) % cu, j1 = (j + 1) % cv, a = i * cv + j, b = i1 * cv + j, c = i1 * cv + j1, d = i * cv + j1;
    F.push(a, b, c, a, c, d);
  }
  const Fu = Uint32Array.from(F);
  return { P, F: Fu, N: hasN ? N : vnormals(P, Fu) };
}
// render a smooth mesh with a camera and a shader into frame cells
function render(mesh, cam, W, H, shade) {
  const S = new Float32Array(mesh.P.length), SN = new Float32Array(mesh.P.length), B = Buf(W, H);
  project(cam, mesh.P, mesh.N, S, SN); raster(B, S, SN, mesh.F, mesh.tags, 0);
  return { B, S, SN };
}
const ink = v => [v, v > 0.56 ? 'i' : 'm'];


/* ─ THE UTAH TEAPOT: Martin Newell's 1975 Bézier patches ─ */
const TP=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,3,16,17,18,7,19,20,21,11,22,23,24,15,25,26,27,18,28,29,30,21,31,32,33,24,34,35,36,27,37,38,39,30,40,41,0,33,42,43,4,36,44,45,8,39,46,47,12,12,13,14,15,48,49,50,51,52,53,54,55,56,57,58,59,15,25,26,27,51,60,61,62,55,63,64,65,59,66,67,68,27,37,38,39,62,69,70,71,65,72,73,74,68,75,76,77,39,46,47,12,71,78,79,48,74,80,81,52,77,82,83,56,56,57,58,59,84,85,86,87,88,89,90,91,92,93,94,95,59,66,67,68,87,96,97,98,91,99,100,101,95,102,103,104,68,75,76,77,98,105,106,107,101,108,109,110,104,111,112,113,77,82,83,56,107,114,115,84,110,116,117,88,113,118,119,92,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,123,136,137,120,127,138,139,124,131,140,141,128,135,142,143,132,132,133,134,135,144,145,146,147,148,149,150,151,68,152,153,154,135,142,143,132,147,155,156,144,151,157,158,148,154,159,160,68,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,164,177,178,161,168,179,180,165,172,181,182,169,176,183,184,173,173,174,175,176,185,186,187,188,189,190,191,192,193,194,195,196,176,183,184,173,188,197,198,185,192,199,200,189,196,201,202,193,203,203,203,203,204,205,206,207,208,208,208,208,209,210,211,212,203,203,203,203,207,213,214,215,208,208,208,208,212,216,217,218,203,203,203,203,215,219,220,221,208,208,208,208,218,222,223,224,203,203,203,203,221,225,226,204,208,208,208,208,224,227,228,209,209,210,211,212,229,230,231,232,233,234,235,236,237,238,239,240,212,216,217,218,232,241,242,243,236,244,245,246,240,247,248,249,218,222,223,224,243,250,251,252,246,253,254,255,249,256,257,258,224,227,228,209,252,259,260,229,255,261,262,233,258,263,264,237,265,265,265,265,266,267,268,269,270,271,272,273,92,119,118,113,265,265,265,265,269,274,275,276,273,277,278,279,113,112,111,104,265,265,265,265,276,280,281,282,279,283,284,285,104,103,102,95,265,265,265,265,282,286,287,266,285,288,289,270,95,94,93,92];
const TV=[1.4,0,2.4,1.4,-0.784,2.4,0.784,-1.4,2.4,0,-1.4,2.4,1.3375,0,2.53125,1.3375,-0.749,2.53125,0.749,-1.3375,2.53125,0,-1.3375,2.53125,1.4375,0,2.53125,1.4375,-0.805,2.53125,0.805,-1.4375,2.53125,0,-1.4375,2.53125,1.5,0,2.4,1.5,-0.84,2.4,0.84,-1.5,2.4,0,-1.5,2.4,-0.784,-1.4,2.4,-1.4,-0.784,2.4,-1.4,0,2.4,-0.749,-1.3375,2.53125,-1.3375,-0.749,2.53125,-1.3375,0,2.53125,-0.805,-1.4375,2.53125,-1.4375,-0.805,2.53125,-1.4375,0,2.53125,-0.84,-1.5,2.4,-1.5,-0.84,2.4,-1.5,0,2.4,-1.4,0.784,2.4,-0.784,1.4,2.4,0,1.4,2.4,-1.3375,0.749,2.53125,-0.749,1.3375,2.53125,0,1.3375,2.53125,-1.4375,0.805,2.53125,-0.805,1.4375,2.53125,0,1.4375,2.53125,-1.5,0.84,2.4,-0.84,1.5,2.4,0,1.5,2.4,0.784,1.4,2.4,1.4,0.784,2.4,0.749,1.3375,2.53125,1.3375,0.749,2.53125,0.805,1.4375,2.53125,1.4375,0.805,2.53125,0.84,1.5,2.4,1.5,0.84,2.4,1.75,0,1.875,1.75,-0.98,1.875,0.98,-1.75,1.875,0,-1.75,1.875,2,0,1.35,2,-1.12,1.35,1.12,-2,1.35,0,-2,1.35,2,0,0.9,2,-1.12,0.9,1.12,-2,0.9,0,-2,0.9,-0.98,-1.75,1.875,-1.75,-0.98,1.875,-1.75,0,1.875,-1.12,-2,1.35,-2,-1.12,1.35,-2,0,1.35,-1.12,-2,0.9,-2,-1.12,0.9,-2,0,0.9,-1.75,0.98,1.875,-0.98,1.75,1.875,0,1.75,1.875,-2,1.12,1.35,-1.12,2,1.35,0,2,1.35,-2,1.12,0.9,-1.12,2,0.9,0,2,0.9,0.98,1.75,1.875,1.75,0.98,1.875,1.12,2,1.35,2,1.12,1.35,1.12,2,0.9,2,1.12,0.9,2,0,0.45,2,-1.12,0.45,1.12,-2,0.45,0,-2,0.45,1.5,0,0.225,1.5,-0.84,0.225,0.84,-1.5,0.225,0,-1.5,0.225,1.5,0,0.15,1.5,-0.84,0.15,0.84,-1.5,0.15,0,-1.5,0.15,-1.12,-2,0.45,-2,-1.12,0.45,-2,0,0.45,-0.84,-1.5,0.225,-1.5,-0.84,0.225,-1.5,0,0.225,-0.84,-1.5,0.15,-1.5,-0.84,0.15,-1.5,0,0.15,-2,1.12,0.45,-1.12,2,0.45,0,2,0.45,-1.5,0.84,0.225,-0.84,1.5,0.225,0,1.5,0.225,-1.5,0.84,0.15,-0.84,1.5,0.15,0,1.5,0.15,1.12,2,0.45,2,1.12,0.45,0.84,1.5,0.225,1.5,0.84,0.225,0.84,1.5,0.15,1.5,0.84,0.15,-1.6,0,2.025,-1.6,-0.3,2.025,-1.5,-0.3,2.25,-1.5,0,2.25,-2.3,0,2.025,-2.3,-0.3,2.025,-2.5,-0.3,2.25,-2.5,0,2.25,-2.7,0,2.025,-2.7,-0.3,2.025,-3,-0.3,2.25,-3,0,2.25,-2.7,0,1.8,-2.7,-0.3,1.8,-3,-0.3,1.8,-3,0,1.8,-1.5,0.3,2.25,-1.6,0.3,2.025,-2.5,0.3,2.25,-2.3,0.3,2.025,-3,0.3,2.25,-2.7,0.3,2.025,-3,0.3,1.8,-2.7,0.3,1.8,-2.7,0,1.575,-2.7,-0.3,1.575,-3,-0.3,1.35,-3,0,1.35,-2.5,0,1.125,-2.5,-0.3,1.125,-2.65,-0.3,0.9375,-2.65,0,0.9375,-2,-0.3,0.9,-1.9,-0.3,0.6,-1.9,0,0.6,-3,0.3,1.35,-2.7,0.3,1.575,-2.65,0.3,0.9375,-2.5,0.3,1.125,-1.9,0.3,0.6,-2,0.3,0.9,1.7,0,1.425,1.7,-0.66,1.425,1.7,-0.66,0.6,1.7,0,0.6,2.6,0,1.425,2.6,-0.66,1.425,3.1,-0.66,0.825,3.1,0,0.825,2.3,0,2.1,2.3,-0.25,2.1,2.4,-0.25,2.025,2.4,0,2.025,2.7,0,2.4,2.7,-0.25,2.4,3.3,-0.25,2.4,3.3,0,2.4,1.7,0.66,0.6,1.7,0.66,1.425,3.1,0.66,0.825,2.6,0.66,1.425,2.4,0.25,2.025,2.3,0.25,2.1,3.3,0.25,2.4,2.7,0.25,2.4,2.8,0,2.475,2.8,-0.25,2.475,3.525,-0.25,2.49375,3.525,0,2.49375,2.9,0,2.475,2.9,-0.15,2.475,3.45,-0.15,2.5125,3.45,0,2.5125,2.8,0,2.4,2.8,-0.15,2.4,3.2,-0.15,2.4,3.2,0,2.4,3.525,0.25,2.49375,2.8,0.25,2.475,3.45,0.15,2.5125,2.9,0.15,2.475,3.2,0.15,2.4,2.8,0.15,2.4,0,0,3.15,0.8,0,3.15,0.8,-0.45,3.15,0.45,-0.8,3.15,0,-0.8,3.15,0,0,2.85,0.2,0,2.7,0.2,-0.112,2.7,0.112,-0.2,2.7,0,-0.2,2.7,-0.45,-0.8,3.15,-0.8,-0.45,3.15,-0.8,0,3.15,-0.112,-0.2,2.7,-0.2,-0.112,2.7,-0.2,0,2.7,-0.8,0.45,3.15,-0.45,0.8,3.15,0,0.8,3.15,-0.2,0.112,2.7,-0.112,0.2,2.7,0,0.2,2.7,0.45,0.8,3.15,0.8,0.45,3.15,0.112,0.2,2.7,0.2,0.112,2.7,0.4,0,2.55,0.4,-0.224,2.55,0.224,-0.4,2.55,0,-0.4,2.55,1.3,0,2.55,1.3,-0.728,2.55,0.728,-1.3,2.55,0,-1.3,2.55,1.3,0,2.4,1.3,-0.728,2.4,0.728,-1.3,2.4,0,-1.3,2.4,-0.224,-0.4,2.55,-0.4,-0.224,2.55,-0.4,0,2.55,-0.728,-1.3,2.55,-1.3,-0.728,2.55,-1.3,0,2.55,-0.728,-1.3,2.4,-1.3,-0.728,2.4,-1.3,0,2.4,-0.4,0.224,2.55,-0.224,0.4,2.55,0,0.4,2.55,-1.3,0.728,2.55,-0.728,1.3,2.55,0,1.3,2.55,-1.3,0.728,2.4,-0.728,1.3,2.4,0,1.3,2.4,0.224,0.4,2.55,0.4,0.224,2.55,0.728,1.3,2.55,1.3,0.728,2.55,0.728,1.3,2.4,1.3,0.728,2.4,0,0,0,1.425,0,0,1.425,0.798,0,0.798,1.425,0,0,1.425,0,1.5,0,0.075,1.5,0.84,0.075,0.84,1.5,0.075,0,1.5,0.075,-0.798,1.425,0,-1.425,0.798,0,-1.425,0,0,-0.84,1.5,0.075,-1.5,0.84,0.075,-1.5,0,0.075,-1.425,-0.798,0,-0.798,-1.425,0,0,-1.425,0,-1.5,-0.84,0.075,-0.84,-1.5,0.075,0,-1.5,0.075,0.798,-1.425,0,1.425,-0.798,0,0.84,-1.5,0.075,1.5,-0.84,0.075];
{
  // 32 bicubic patches, each tessellated 8 x 8, normals from the patch derivatives
  const SEG = 8, P = [], N = [], F = [];
  const bern = (t, i) => [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3][i];
  const dbern = (t, i) => [-3 * (1 - t) ** 2, 3 * (1 - t) ** 2 - 6 * t * (1 - t), 6 * t * (1 - t) - 3 * t * t, 3 * t * t][i];
  const evalP = (p, u, v) => {
    const o = [0, 0, 0], du = [0, 0, 0], dv = [0, 0, 0];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const q = TP[p * 16 + i * 4 + j] * 3, b = bern(u, i) * bern(v, j), bu = dbern(u, i) * bern(v, j), bv = bern(u, i) * dbern(v, j);
      for (let k = 0; k < 3; k++) { o[k] += TV[q + k] * b; du[k] += TV[q + k] * bu; dv[k] += TV[q + k] * bv; }
    }
    return [o, cross(du, dv)];
  };
  for (let p = 0; p < 32; p++) {
    const base = P.length / 3;
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SEG; j++) {
      const u = i / SEG, v = j / SEG; let [o, n] = evalP(p, u, v);
      // the lid knob and the base close to a single point, where the derivative vanishes: step off it
      if (Math.hypot(...n) < 1e-6) n = evalP(p, u === 0 ? 1e-3 : u === 1 ? 1 - 1e-3 : u, v === 0 ? 1e-3 : v === 1 ? 1 - 1e-3 : v)[1];
      // Newell's z is up; ours is y
      P.push(o[0] - 0.2, o[2] - 1.35, -o[1]); N.push(n[0], n[2], -n[1]);
    }
    for (let i = 0; i < SEG; i++) for (let j = 0; j < SEG; j++) { const a = base + i * (SEG + 1) + j; F.push(a, a + SEG + 1, a + SEG + 2, a, a + SEG + 2, a + 1); }
  }
  const mesh = { P: Float32Array.from(P), N: Float32Array.from(N), F: Uint32Array.from(F) };
  const C = 64, Rw = 46, LOOP = 11000;
  def({ g: G, title: 'Utah teapot', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.35,
    why: 'Martin Newell\'s 1975 teapot, 32 Bézier patches typed in by hand, the first thing half of computer graphics was ever tested on. Glazed china, so it gets a shine.',
    frame: cached(t => {
      const a = t / LOOP * TAU + 0.6, cam = { M: mm(rx(0.4), ry(a)), K: 9.2, D: 18, cx: C / 2, cy: Rw / 2 + 1 };
      const { B } = render(mesh, cam, C, Rw);
      return shadeOut(B, [], (nx, ny, nz) => ink(phong(nx, ny, nz, LIGHT, HALF, 0.1, 0.72, 0.6, 30)));
    }) });
}


/* ─ THE STANFORD BUNNY: the 1994 range scan, cut down to 5,500 triangles ─ */
let BUNNY = null;
asset('/pictures/solids-bunny.json').then(d => {
  const P = Float32Array.from(d.v, v => v / 127), F = Uint32Array.from(d.f);
  BUNNY = { P, F, N: vnormals(P, F) };
});
{
  const C = 54, Rw = 52, LOOP = 13000;
  def({ g: G, title: 'Stanford bunny', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.35,
    why: 'A real ceramic rabbit, laser-scanned at Stanford in 1994 and rendered by every graphics paper since. This is the scan itself, cut down to 5,500 triangles.',
    frame: cached(t => {
      if (!BUNNY) return [];
      const a = -t / LOOP * TAU + 0.9, cam = { M: mm(rx(0.22), ry(a)), K: 22, D: 6, cx: C / 2, cy: Rw / 2 - 1.5 };
      const { B } = render(BUNNY, cam, C, Rw);
      return shadeOut(B, [], (nx, ny, nz) => ink(phong(nx, ny, nz, LIGHT, HALF, 0.1, 0.9, 0.12, 12)));
    }) });
}


/* ─ THE TREFOIL KNOT, as a shaded tube ─ */
{
  const NU = 240, NV = 12, RT = 0.46;
  const knot = u => { const s = u * TAU; return [Math.sin(s) + 2 * Math.sin(2 * s), Math.cos(s) - 2 * Math.cos(2 * s), -Math.sin(3 * s)]; };
  const mesh = gridMesh(NU, NV, (u, v) => {
    const p = knot(u), q = knot(u + 1e-4), r = knot(u - 1e-4);
    const T = norm([q[0] - r[0], q[1] - r[1], q[2] - r[2]]), A = [q[0] + r[0] - 2 * p[0], q[1] + r[1] - 2 * p[1], q[2] + r[2] - 2 * p[2]];
    const Nn = norm(cross(cross(T, A), T)), Bn = cross(T, Nn), c = Math.cos(v * TAU), s = Math.sin(v * TAU);
    const n = [Nn[0] * c + Bn[0] * s, Nn[1] * c + Bn[1] * s, Nn[2] * c + Bn[2] * s];
    return [p[0] + RT * n[0], p[1] + RT * n[1], p[2] + RT * n[2], n[0], n[1], n[2]];
  }, true, true);
  const C = 52, Rw = 52, LOOP = 14000;
  def({ g: G, title: 'Trefoil', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.35,
    why: 'The simplest knot there is: no amount of pulling will untie it without cutting the rope. Here as a tube, turning in the light.',
    frame: cached(t => {
      const u = t / LOOP * TAU, cam = { M: mm(rx(0.55 * Math.sin(u)), mm(ry(0.55 * Math.cos(u)), rz(u / 3))), K: 6.9, D: 12, cx: C / 2, cy: Rw / 2 + 0.5 };
      const { B } = render(mesh, cam, C, Rw);
      return shadeOut(B, [], (nx, ny, nz) => ink(phong(nx, ny, nz, LIGHT, HALF, 0.06, 0.8, 0.45, 18)));
    }) });
}

/* ─ THE MÖBIUS STRIP, and an ant that walks it ─ */
{
  const WD = 0.36;
  // u in laps (keeps going past 1, where the strip has flipped over), v across the strip -1..1
  const mob = (u, v) => { const a = u * TAU, w = v * WD, c = Math.cos(a / 2); return [(1 + w * c) * Math.cos(a), w * Math.sin(a / 2), (1 + w * c) * Math.sin(a)]; };
  const mesh = gridMesh(200, 8, (u, v) => mob(u, v * 2 - 1), false, false);
  // the ant's normal: carried continuously along the middle line, it comes back reversed after one lap
  const side = u => { const p = mob(u, 0), a = mob(u + 1e-4, 0), b = mob(u, 1e-3); return norm(cross([a[0] - p[0], a[1] - p[1], a[2] - p[2]], [b[0] - p[0], b[1] - p[1], b[2] - p[2]])); };
  const C = 58, Rw = 40, LOOP = 20000, EPS = 0.05;
  const mobShade = (nx, ny, nz) => { const l = Math.hypot(nx, ny, nz) || 1, s = nz < 0 ? -1 / l : 1 / l, d = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * s; return 0.1 + 0.9 * Math.pow((d + 1) / 2, 1.6); };
  def({ g: G, title: 'One side', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.35,
    why: 'A strip of paper with one half-twist has only one side. The ant never steps over an edge, yet after one lap it is walking upside down on the back, and after two it is home.',
    frame: cached(t => {
      const cam = { M: mm(rx(0.55), ry(1.95 + 0.55 * Math.sin(t / LOOP * TAU))), K: 18, D: 8, cx: C / 2 - 0.5, cy: Rw / 2 - 3 };
      const { B } = render(mesh, cam, C, Rw), f = shadeOut(B, [], (nx, ny, nz) => ink(0.75 * phong(nx, ny, nz, LIGHT, HALF, 0.12, 0.8, 0.35, 12)));
      // the ant and its footprints, hidden whenever the paper is between it and us
      const uw = t / LOOP * 2, S = new Float32Array(3), Nn = new Float32Array(3);
      const at = (u, r2) => {
        const p = mob(u, 0), n = side(u), q = [p[0] + EPS * n[0], p[1] + EPS * n[1], p[2] + EPS * n[2]];
        project(cam, q, n, S, Nn); if (Nn[2] < 0) return;
        const x = Math.floor(S[0]), y = Math.floor(S[1]); if (x < 0 || y < 0 || x >= C || y >= Rw) return;
        if (S[2] < B.z[y * C + x] - 0.12) return;
        if (r2) { for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) f.push([x + dx, y + dy, 'o']); } else f.push([x, y, 'o']);
      };
      // its one edge, which goes round twice
      const edge = new Set();
      for (let k = 0; k < 900; k++) {
        const p = mob(k / 450, 1); project(cam, p, null, S, Nn);
        const x = Math.floor(S[0]), y = Math.floor(S[1]); if (x < 0 || y < 0 || x >= C || y >= Rw) continue;
        if (S[2] >= B.z[y * C + x] - 0.1) edge.add(y * C + x);
      }
      for (const k of edge) f.push([k % C, (k / C) | 0, 'i']);
      for (let k = 1; k < 150; k++) at(uw - k * 0.009, 0);
      at(uw, 2);
      return f;
    }) });
}


/* ─ THE RUBIK'S CUBE: scrambled, then put back ─ */
{
  const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const rot = (v, ax, a) => { const c = Math.cos(a), s = Math.sin(a), [x, y, z] = v; return ax === 0 ? [x, c * y - s * z, s * y + c * z] : ax === 1 ? [c * x + s * z, y, -s * x + c * z] : [c * x - s * y, s * x + c * y, z]; };
  const colour = n => n[0] > 0 ? 'r' : n[0] < 0 ? 'o' : n[1] > 0 ? 'i' : n[1] < 0 ? 'y' : n[2] > 0 ? 'g' : 'b';
  const STY = ['r', 'o', 'i', 'y', 'g', 'b'];
  const ST0 = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
    const p = [x, y, z]; if (p[a] !== sg) continue; const n = [0, 0, 0]; n[a] = sg; ST0.push({ p, n, c: STY.indexOf(colour(n)) });
  }
  // sixteen outer-face quarter turns, never the same axis twice running; then the same turns undone, last first
  const MOVES = []; for (let i = 0, last = -1; MOVES.length < 16; i++) { const ax = Math.floor(hr(i * 3.7 + 1) * 3); if (ax === last) continue; last = ax; MOVES.push({ ax, l: hr(i * 5.1 + 2) < .5 ? -1 : 1, d: hr(i * 9.3 + 3) < .5 ? -1 : 1 }); }
  const SEQ = MOVES.concat(MOVES.slice().reverse().map(m => ({ ax: m.ax, l: m.l, d: -m.d })));
  const STATES = [ST0];
  for (const m of SEQ) STATES.push(STATES[STATES.length - 1].map(s => s.p[m.ax] !== m.l ? s : { p: rot(s.p, m.ax, m.d * Math.PI / 2).map(Math.round), n: rot(s.n, m.ax, m.d * Math.PI / 2).map(Math.round), c: s.c }));
  const H0 = 1400, MV = 330, MID = 1200, LOOP = H0 + SEQ.length * MV + MID;
  const C = 52, Rw = 50;
  def({ g: G, title: 'Scrambled, then solved', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.3,
    why: 'Sixteen quarter turns scramble a Rubik\'s cube, then the same sixteen run backwards put every sticker home. The black between the stickers is the plastic underneath.',
    frame: cached(t => {
      // which move is under way, and how far through it
      let k = 0, e = 0, tt = t - H0;
      if (tt > 0) { const half = SEQ.length / 2 * MV; if (tt < half) { k = Math.floor(tt / MV); e = (tt % MV) / MV; } else if (tt < half + MID) { k = SEQ.length / 2; } else { const u = tt - half - MID; k = SEQ.length / 2 + Math.floor(u / MV); e = (u % MV) / MV; } }
      if (k >= SEQ.length) { k = SEQ.length; e = 0; }
      const m = SEQ[k], th = m && e > 0 ? m.d * Math.PI / 2 * easeIO(e) : 0;
      const P = [], N = [], F = [], tags = [];
      const quad = (c, n, h, moving, tag) => {
        const a = AX.findIndex(v => Math.abs(dot(v, n)) > .5), t1 = AX[(a + 1) % 3], t2 = AX[(a + 2) % 3], base = P.length / 3;
        for (const [s1, s2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          let q = [c[0] + h * (s1 * t1[0] + s2 * t2[0]), c[1] + h * (s1 * t1[1] + s2 * t2[1]), c[2] + h * (s1 * t1[2] + s2 * t2[2])], nn = n;
          if (moving) { q = rot(q, m.ax, th); nn = rot(n, m.ax, th); }
          P.push(...q); N.push(...nn);
        }
        F.push(base, base + 1, base + 2, base, base + 2, base + 3); tags.push(tag, tag);
      };
      // the black plastic: every cubie's six faces
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        const p = [x, y, z], mov = th && p[m.ax] === m.l;
        for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) { const n = [0, 0, 0]; n[a] = sg; quad([x + n[0] * .5, y + n[1] * .5, z + n[2] * .5], n, .5, mov, 0); }
      }
      for (const s of STATES[k]) quad([s.p[0] + s.n[0] * .51, s.p[1] + s.n[1] * .51, s.p[2] + s.n[2] * .51], s.n, .41, th && s.p[m.ax] === m.l, 1 + s.c);
      const sway = 0.28 * Math.sin(t / LOOP * TAU);
      const cam = { M: mm(rx(0.58), ry(-Math.PI / 4 + sway)), ortho: true, K: 8.4, cx: C / 2, cy: Rw / 2 };
      const { B } = render({ P: Float32Array.from(P), N: Float32Array.from(N), F: Uint32Array.from(F), tags }, cam, C, Rw);
      return shadeOut(B, [], (nx, ny, nz, tag) => tag ? [0.42 + 0.6 * Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]), STY[tag - 1]] : null);
    }) });
}


/* ─ THE PENROSE TRIANGLE: a real object that only looks impossible from one place ─ */
{
  const L = 5, BOX = [[0, L + 1, 0, 1, 0, 1], [L, L + 1, 0, L + 1, 0, 1], [L, L + 1, L, L + 1, 0, L + 1]];
  const P = [], N = [], F = [], tags = [];
  for (const [x0, x1, y0, y1, z0, z1] of BOX) {
    const face = (pts, n) => { const b = P.length / 3; for (const p of pts) { P.push(...p); N.push(...n); } F.push(b, b + 1, b + 2, b, b + 2, b + 3); const tg = n[0] ? 0 : n[1] ? 1 : 2; tags.push(n[0] + n[1] + n[2] > 0 ? tg : 3, n[0] + n[1] + n[2] > 0 ? tg : 3); };
    face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]); face([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]);
    face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]); face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
    face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]); face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
  }
  // three square beams, each turning a right angle: along x, then y, then up z. Its two ends are far apart...
  // ...except when seen exactly along (1,1,1), where the last end lands squarely on top of the first
  const d = norm([1, 1, 1]), U = norm(cross(d, [1, 0, 0])), Rt = cross(U, d);
  const M0 = [...Rt, ...U, ...d];
  const m3 = [(2 * L + 1.5) / 3, (L + 1.5) / 3, 0.5], kk = (1.5 * (L + 1) - (m3[0] + m3[1] + m3[2])) / 3;
  const ctr = [m3[0] + kk, m3[1] + kk, m3[2] + kk];
  const mesh = { P: Float32Array.from(P, (v, i) => v - ctr[i % 3]), N: Float32Array.from(N), F: Uint32Array.from(F), tags };
  // the light is fixed in the room, so each side of a beam keeps its own shade as we walk round: +x, +y, +z, and the backs
  const TONE = [0.52, 1.05, 0.24, 0.14];
  // rotation about the screen's up axis U (Rodrigues)
  const about = (k, a) => { const c = Math.cos(a), s = Math.sin(a), [x, y, z] = k, v = 1 - c; return [c + x * x * v, x * y * v - z * s, x * z * v + y * s, y * x * v + z * s, c + y * y * v, y * z * v - x * s, z * x * v - y * s, z * y * v + x * s, c + z * z * v]; };
  const C = 72, Rw = 48, HOLD = 2600, SW = 4200, LOOP = 2 * (HOLD + SW);
  def({ g: G, title: 'Impossible triangle', small: false, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.3,
    why: 'Three ordinary beams joined at two right angles, with a gap at the third. Turn it until one end hides exactly in front of the other and you get the Penrose triangle, for an instant.',
    frame: cached(t => {
      // rest at the one angle where it works, swing away to one side and back, rest, then the other side
      const half = t < HOLD + SW ? 0 : 1, u = seg(t - half * (HOLD + SW), HOLD, HOLD + SW), sw = Math.sin(Math.PI * easeIO(u)) * (half ? -1 : 1);
      const cam = { M: mm(M0, mm(about(U, 0.95 * sw), about(Rt, 0.3 * Math.abs(sw)))), ortho: true, K: 7, cx: C / 2 + 6, cy: Rw / 2 };
      const { B } = render(mesh, cam, C, Rw);
      return shadeOut(B, [], (nx, ny, nz, tag) => ink(TONE[tag]));
    }) });
}


/* ─ THE MENGER SPONGE: keep cutting the middles out ─ */
{
  // a cube of level n is kept unless, at some scale, two of its three coordinates sit in a middle third
  const keep = (i, j, k, n) => { for (let l = 0; l < n; l++) { const a = (i % 3 === 1) + (j % 3 === 1) + (k % 3 === 1); if (a >= 2) return false; i = (i / 3) | 0; j = (j / 3) | 0; k = (k / 3) | 0; } return true; };
  const LV = [0, 1, 2].map(n => {
    const g = 3 ** n, s = 2 / g, P = [], N = [], F = [], tags = [];
    const solid = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < g && j < g && k < g && keep(i, j, k, n);
    for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) for (let k = 0; k < g; k++) {
      if (!solid(i, j, k)) continue;
      for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
        const o = [i, j, k]; o[a] += sg; if (solid(...o)) continue; // only faces that touch air
        const n = [0, 0, 0]; n[a] = sg; const b1 = (a + 1) % 3, b2 = (a + 2) % 3, base = P.length / 3;
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = [i, j, k]; q[a] += sg > 0 ? 1 : 0; q[b1] += u; q[b2] += v; P.push(q[0] * s - 1, q[1] * s - 1, q[2] * s - 1); N.push(...n); }
        F.push(base, base + 1, base + 2, base, base + 2, base + 3); tags.push(a * 2 + (sg > 0), a * 2 + (sg > 0));
      }
    }
    return { P: Float32Array.from(P), N: Float32Array.from(N), F: Uint32Array.from(F), tags };
  });
  // one light, up and to the left of us; every lit cell checks whether the sponge itself stands between it and the light
  const ML = norm([-0.5, 0.55, 0.67]);
  const C = 70, Rw = 68, LOOP = 16000;
  def({ g: G, title: 'Menger sponge', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Cut a cube into 27, throw away the middle of each face and the very centre, then do the same to every cube that is left. Forever, and it has no volume but infinite surface.',
    frame: cached(t => {
      // four quarter turns; it rests between them, and is cut deeper at each rest
      const q = Math.floor(t / 4000), fr = (t % 4000) / 4000, lv = Math.min(2, q);
      const yaw = Math.PI / 2 * (q + easeIO(seg(fr, 0.42, 1))) - 0.45;
      const cam = { M: mm(rx(0.3), ry(yaw)), K: 21, D: 14, cx: C / 2, cy: Rw / 2 };
      const { B } = render(LV[lv], cam, C, Rw), M = cam.M, g = 3 ** lv, f = [];
      const Lw = [M[0] * ML[0] + M[3] * ML[1] + M[6] * ML[2], M[1] * ML[0] + M[4] * ML[1] + M[7] * ML[2], M[2] * ML[0] + M[5] * ML[1] + M[8] * ML[2]];
      const solid = (x, y, z) => x > -1 && y > -1 && z > -1 && x < 1 && y < 1 && z < 1 && keep(Math.floor((x + 1) / 2 * g), Math.floor((y + 1) / 2 * g), Math.floor((z + 1) / 2 * g), lv);
      for (let k = 0; k < C * Rw; k++) {
        const tg = B.tag[k]; if (tg < 0) continue;
        const x = k % C, y = (k / C) | 0, n = [0, 0, 0]; n[tg >> 1] = tg & 1 ? 1 : -1;
        let d = dot(n, Lw);
        if (d > 0) {
          // back from the screen to the surface point, then walk towards the light
          const vz = B.z[k], kk = cam.K * cam.D / (cam.D - vz), vx = (x + .5 - cam.cx) / kk, vy = (cam.cy - y - .5) / kk;
          let px = M[0] * vx + M[3] * vy + M[6] * vz + n[0] * 0.03, py = M[1] * vx + M[4] * vy + M[7] * vz + n[1] * 0.03, pz = M[2] * vx + M[5] * vy + M[8] * vz + n[2] * 0.03;
          for (let s = 0; s < 90; s++) { px += Lw[0] * 0.04; py += Lw[1] * 0.04; pz += Lw[2] * 0.04; if (Math.abs(px) > 1 || Math.abs(py) > 1 || Math.abs(pz) > 1) break; if (solid(px, py, pz)) { d = 0; break; } }
        }
        const v = 0.08 + 0.86 * Math.max(0, d);
        if (bayer(x, y) < v) f.push([x, y, v > 0.56 ? 'i' : 'm']);
      }
      return f;
    }) });
}


/* ─ SATURN: one Saturn year, 29 of ours ─ */
{
  const C = 80, Rw = 40, LOOP = 22000, S = 15, OBL = 0.9, TILT = 26.7 * Math.PI / 180;
  // optical depth by radius (planet radii): C ring, B ring, Cassini division, A ring with the Encke gap
  const tau = r => r < 1.24 ? 0 : r < 1.53 ? 0.3 : r < 1.95 ? 1 : r < 2.03 ? 0.06 : r < 2.27 ? (Math.abs(r - 2.21) < 0.012 ? 0.15 : 0.72) : 0;
  const hitPlanet = (ox, oy, oz, dx, dy, dz) => { oy /= OBL; dy /= OBL; const b = ox * dx + oy * dy + oz * dz, a = dx * dx + dy * dy + dz * dz, c = ox * ox + oy * oy + oz * oz - 1, D = b * b - a * c; return D < 0 ? -1 : (-b - Math.sqrt(D)) / a; };
  def({ g: G, title: 'Saturn year', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Saturn leans 27 degrees, so over its 29-year orbit we see its rings from above, edge on, from below and back. Edge on, a ring system 280,000 km wide all but disappears.',
    frame: cached(t => {
      const B = TILT * Math.sin(t / LOOP * TAU), cb = Math.cos(B), sb = Math.sin(B);
      const V = [0, sb, cb], Up = [0, cb, -sb], AZ = 0.95, Sn = [-Math.sin(AZ) * cb, sb, Math.cos(AZ) * cb];
      const f = [];
      for (let y = 0; y < Rw; y++) for (let x = 0; x < C; x++) {
        const X = (x + .5 - C / 2) / S, Y = (Rw / 2 - y - .5) / S;
        const ox = X + 10 * V[0], oy = Y * Up[1] + 10 * V[1], oz = Y * Up[2] + 10 * V[2], dx = -V[0], dy = -V[1], dz = -V[2];
        // the planet
        let vp = -1; const tp = hitPlanet(ox, oy, oz, dx, dy, dz);
        if (tp > 0) {
          const px = ox + tp * dx, py = oy + tp * dy, pz = oz + tp * dz, n = norm([px, py / (OBL * OBL), pz]);
          let v = Math.max(0, dot(n, Sn));
          v *= 0.84 + 0.16 * Math.cos(py / OBL * 9.5); // the cloud bands
          if (Math.abs(Sn[1]) > 1e-3) { const ts = -py / Sn[1]; if (ts > 0) v *= 1 - 0.85 * tau(Math.hypot(px + ts * Sn[0], pz + ts * Sn[2])); } // the rings' shadow
          vp = 0.04 + 0.96 * v;
        }
        // the rings
        let vr = -1, tr = 1e9, tq = 0;
        if (Math.abs(dy) > 1e-4) {
          tr = -oy / dy; const qx = ox + tr * dx, qz = oz + tr * dz; tq = tau(Math.hypot(qx, qz));
          if (tq > 0) {
            const lit = Math.min(1, Math.abs(Sn[1]) * 5 + 0.1), shadow = hitPlanet(qx, 0, qz, Sn[0], Sn[1], Sn[2]) > 0;
            vr = shadow ? 0 : tq * lit;
          }
        }
        let v, st;
        if (vr >= 0 && (tp < 0 || tr < tp)) { v = vr + (vp > 0 ? (1 - tq) * vp : 0); st = v > 0.56 ? 'i' : 'm'; }
        else if (vp >= 0) { v = vp; st = v > 0.5 ? 'y' : 'o'; }
        else continue;
        if (bayer(x, y) < v) f.push([x, y, st]);
      }
      return f;
    }) });
}

})();
