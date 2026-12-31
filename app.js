(() => {
  "use strict";

  const WIDTH = 1080;
  const HEIGHT = 1920;
  const BACKGROUND = [5, 5, 5];
  const SEED = 7;

  const TULIPS = [
    [0.05, -1.05], [-1.00, -0.85], [0.98, -0.72], [-1.60, -0.15],
    [1.55, -0.15], [-0.52, -0.20], [0.55, -0.15], [-1.12, 0.62],
    [1.08, 0.66], [0.08, 0.62], [-0.45, 1.25], [0.62, 1.30]
  ];
  const TULIP_HEIGHT = 1.24;
  const TULIP_WIDTH = 1.16;
  const DEW_PER_PETAL = 3;
  const LEAF_COUNT = 20;
  const SPRAY_COUNT = 40;
  const BLOSSOMS_PER_SPRAY = 11;

  const TURN_ANGLE = -22.77;
  const SWAY = 0.14;
  const LEAN = 4.570;
  const BREATH = 0.25;
  const CAMERA_TILT = 20.0;
  const CAMERA_DISTANCE = 17.0;
  const VIEW_WIDTH = 5.7;
  const CENTER_HEIGHT = -0.55;

  const SUN_SHADOW = 0.30;
  const SUN_SHIFT = -0.891;
  const DUST_COUNT = 95;
  const DUST_SIZE = 24;
  const RAY_LIGHT = 0.30;

  const PETAL_COUNT = 30;
  const PETAL_SIZE = [0.17, 0.30];

  const CHAR_SIZE = 13;
  const LINE_HEIGHT = 0.95;
  const BRIGHTNESS = 1.55;
  const OUTLINE = 0.52;
  const OCCLUSION = 0.62;
  const TRANSLUCENCY = 0.42;

  const PETAL_PINK = [246, 112, 146];
  const PETAL_DEEP = [206, 30, 86];
  const PETAL_PALE = [255, 230, 226];
  const PETAL_BASE = [244, 226, 170];
  const STEM_COLOR = [112, 150, 70];
  const LEAF_LIGHT = [116, 160, 66];
  const LEAF_DARK = [22, 56, 26];
  const TWIG_COLOR = [116, 136, 60];
  const BLOSSOM_COLORS = [
    [255, 246, 224],
    [255, 246, 224],
    [236, 150, 168],
    [188, 196, 134]
  ];
  const PAPER_LIGHT = [250, 228, 196];
  const PAPER_DARK = [150, 108, 76];
  const RIBBON_LIGHT = [255, 176, 180];
  const RIBBON_DARK = [176, 78, 92];
  const SUN_COLOR = [255, 232, 198];
  const SHADE_COLOR = [228, 184, 170];
  const DUST_COLOR = [255, 206, 130];
  const RAY_COLOR = [255, 176, 104];
  const ANTHER_COLOR = [92, 62, 40];
  const PISTIL_COLOR = [222, 218, 132];

  const EMPTY_M = 0, TULIP_M = 1, STEM_M = 2, LEAF_M = 3, BLOSSOM_M = 4, PAPER_M = 5, RIBBON_M = 6, PETAL_M = 7;
  const TOKENS = [
    " ", " ", " ",
    "(;)", "tulip()", "tulip{}bloom()",
    "|;", "stem|", "stem()",
    ";,", "leaf;", "leaf()",
    "*", "*o", "@*",
    ":;", "wrap=", "paper[]=",
    "=-", "bow()", "ribbon[]",
    "~", "petal", "petal"
  ];

  const TAU = Math.PI * 2;
  const KNOT = [0.0, -2.30, 0.0];
  const KEY_LIGHT = norm3([-0.62, 0.55, 0.56]);

  const DEFAULT_GREETING = {
    to: "My Friend",
    title: "Happy New Year 2027!",
    msg: "May your year bloom with joy, peace, and bright beginnings.",
    from: ""
  };

  function norm3(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1e-9;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function clamp(x, lo, hi) {
    return x < lo ? lo : x > hi ? hi : x;
  }

  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    const rand = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      random: rand,
      uniform(lo, hi) {
        return lo + (hi - lo) * rand();
      },
      int(n) {
        return Math.floor(rand() * n);
      },
      normal() {
        const u1 = Math.max(rand(), 1e-9);
        const u2 = rand();
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
      }
    };
  }

  function polyfit4(xs, ys) {
    const n = 5;
    const A = Array.from({ length: n }, (_, i) => {
      const row = new Float64Array(n + 1);
      let p = 1;
      for (let j = n - 1; j >= 0; j--) {
        row[j] = p;
        p *= xs[i];
      }
      row[n] = ys[i];
      return row;
    });
    for (let i = 0; i < n; i++) {
      let piv = i;
      for (let r = i + 1; r < n; r++) {
        if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
      }
      [A[i], A[piv]] = [A[piv], A[i]];
      const div = A[i][i];
      for (let j = i; j <= n; j++) A[i][j] /= div;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = A[r][i];
        for (let j = i; j <= n; j++) A[r][j] -= f * A[i][j];
      }
    }
    return A.map((r) => r[n]);
  }

  function polyval4(c, x) {
    return (((c[0] * x + c[1]) * x + c[2]) * x + c[3]) * x + c[4];
  }

  function flowerFrame(axis, spin) {
    const ref = Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const side = norm3(cross3(ref, axis));
    const other = cross3(side, axis);
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    return [
      [c * side[0] + s * other[0], c * side[1] + s * other[1], c * side[2] + s * other[2]],
      axis,
      [c * other[0] - s * side[0], c * other[1] - s * side[1], c * other[2] - s * side[2]]
    ];
  }

  function bezier(pts, n) {
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const u = 1 - t;
      const w0 = u * u * u;
      const w1 = 3 * t * u * u;
      const w2 = 3 * t * t * u;
      const w3 = t * t * t;
      out[i] = [
        w0 * pts[0][0] + w1 * pts[1][0] + w2 * pts[2][0] + w3 * pts[3][0],
        w0 * pts[0][1] + w1 * pts[1][1] + w2 * pts[2][1] + w3 * pts[3][1],
        w0 * pts[0][2] + w1 * pts[1][2] + w2 * pts[2][2] + w3 * pts[3][2]
      ];
    }
    return out;
  }

  function pathLength(path) {
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += Math.hypot(
        path[i][0] - path[i - 1][0],
        path[i][1] - path[i - 1][1],
        path[i][2] - path[i - 1][2]
      );
    }
    return total;
  }

  function resample(path, n) {
    const oldLen = path.length;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const pos = n === 1 ? 0 : (i / (n - 1)) * (oldLen - 1);
      const idx = Math.min(Math.floor(pos), oldLen - 2);
      const frac = pos - idx;
      out[i] = [
        path[idx][0] + (path[idx + 1][0] - path[idx][0]) * frac,
        path[idx][1] + (path[idx + 1][1] - path[idx][1]) * frac,
        path[idx][2] + (path[idx + 1][2] - path[idx][2]) * frac
      ];
    }
    return out;
  }

  function gradient1D(arr) {
    const n = arr.length;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = arr[Math.max(0, i - 1)];
      const b = arr[Math.min(n - 1, i + 1)];
      const d = i === 0 || i === n - 1 ? 1 : 2;
      out[i] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d];
    }
    return out;
  }

  function sheetNormals(grid, rows, cols) {
    const nrm = new Float32Array(rows * cols * 3);
    for (let r = 0; r < rows; r++) {
      const r0 = Math.max(0, r - 1);
      const r1 = Math.min(rows - 1, r + 1);
      const dr = r === 0 || r === rows - 1 ? 1 : 2;
      for (let c = 0; c < cols; c++) {
        const c0 = Math.max(0, c - 1);
        const c1 = Math.min(cols - 1, c + 1);
        const dc = c === 0 || c === cols - 1 ? 1 : 2;
        const i00 = (r0 * cols + c) * 3;
        const i10 = (r1 * cols + c) * 3;
        const i01 = (r * cols + c0) * 3;
        const i11 = (r * cols + c1) * 3;
        const ax = (grid[i10] - grid[i00]) / dr;
        const ay = (grid[i10 + 1] - grid[i00 + 1]) / dr;
        const az = (grid[i10 + 2] - grid[i00 + 2]) / dr;
        const bx = (grid[i11] - grid[i01]) / dc;
        const by = (grid[i11 + 1] - grid[i01 + 1]) / dc;
        const bz = (grid[i11 + 2] - grid[i01 + 2]) / dc;
        const cx = ay * bz - az * by;
        const cy = az * bx - ax * bz;
        const cz = ax * by - ay * bx;
        const len = Math.hypot(cx, cy, cz) || 1e-9;
        const idx = (r * cols + c) * 3;
        nrm[idx] = cx / len;
        nrm[idx + 1] = cy / len;
        nrm[idx + 2] = cz / len;
      }
    }
    return nrm;
  }

  function domeHeight(x, z) {
    return 1.55 - 0.24 * x * x - 0.62 * z;
  }

  class PointCloud {
    constructor(cap = 16384) {
      this.cap = cap;
      this.len = 0;
      this.offset = new Float32Array(cap * 3);
      this.local = new Float32Array(cap * 3);
      this.opening = new Float32Array(cap * 3);
      this.nrm = new Float32Array(cap * 3);
      this.nrmOpen = new Float32Array(cap * 3);
      this.color = new Float32Array(cap * 3);
      this.material = new Int8Array(cap);
      this.item = new Int32Array(cap);
    }

    ensure(extra) {
      if (this.len + extra <= this.cap) return;
      let next = this.cap;
      while (next < this.len + extra) next *= 2;
      const grow3 = (arr) => {
        const out = new Float32Array(next * 3);
        out.set(arr.subarray(0, this.len * 3));
        return out;
      };
      this.offset = grow3(this.offset);
      this.local = grow3(this.local);
      this.opening = grow3(this.opening);
      this.nrm = grow3(this.nrm);
      this.nrmOpen = grow3(this.nrmOpen);
      this.color = grow3(this.color);
      const m = new Int8Array(next);
      m.set(this.material.subarray(0, this.len));
      this.material = m;
      const it = new Int32Array(next);
      it.set(this.item.subarray(0, this.len));
      this.item = it;
      this.cap = next;
    }

    pushPoint(ox, oy, oz, lx, ly, lz, dx, dy, dz, nx, ny, nz, nox, noy, noz, r, g, b, mat, itemId) {
      this.ensure(1);
      const i = this.len;
      const i3 = i * 3;
      this.offset[i3] = ox; this.offset[i3 + 1] = oy; this.offset[i3 + 2] = oz;
      this.local[i3] = lx; this.local[i3 + 1] = ly; this.local[i3 + 2] = lz;
      this.opening[i3] = dx; this.opening[i3 + 1] = dy; this.opening[i3 + 2] = dz;
      this.nrm[i3] = nx; this.nrm[i3 + 1] = ny; this.nrm[i3 + 2] = nz;
      this.nrmOpen[i3] = nox; this.nrmOpen[i3 + 1] = noy; this.nrmOpen[i3 + 2] = noz;
      this.color[i3] = r; this.color[i3 + 1] = g; this.color[i3 + 2] = b;
      this.material[i] = mat;
      this.item[i] = itemId;
      this.len++;
    }
  }

  class Bouquet {
    constructor(spacing) {
      this.spacing = spacing;
      this.rng = makeRng(SEED);
      this.grain = makeRng(SEED + 2);
      this.cloud = new PointCloud(65536);
      this.kinds = [];

      this._paper();
      this._ribbon();
      for (const [x, z] of TULIPS) {
        this._tulip([x, domeHeight(x, z), z]);
      }
      for (let k = 0; k < LEAF_COUNT; k++) this._leaf(k);
      for (let k = 0; k < SPRAY_COUNT; k++) this._spray(k);

      const nItems = this.kinds.length;
      this.phase = new Float32Array(nItems);
      this.open = new Float32Array(nItems);
      this.lean = new Float32Array(nItems * 3);
      for (let i = 0; i < nItems; i++) {
        this.phase[i] = this.rng.uniform(0, TAU);
      }
      this.update(0);

      const n = this.cloud.len;
      this.bend = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const m = this.cloud.material[i];
        if (m === TULIP_M || m === STEM_M || m === LEAF_M || m === BLOSSOM_M) {
          const b = clamp(this.cloud.offset[i * 3 + 1] / 4.0, 0, 1.3);
          this.bend[i] = b * b;
        }
      }
    }

    update(t) {
      const nItems = this.kinds.length;
      for (let i = 0; i < nItems; i++) {
        const a = this.phase[i];
        this.open[i] = 1.0 - BREATH * (0.5 - 0.5 * Math.cos(LEAN + t * 0.85 + a * 0.3));
        this.lean[i * 3] = SWAY * Math.sin(2 * LEAN + t * 1.15 + a);
        this.lean[i * 3 + 1] = 0;
        this.lean[i * 3 + 2] = SWAY * Math.cos(LEAN + t * 0.95 + a);
      }
    }

    _item(kind) {
      this.kinds.push(kind);
      return this.kinds.length - 1;
    }

    _addGrid(offset, grid, nrm, color, rows, cols, material, itemId, opened = null, nrmOpen = null, keep = null) {
      const c = this.cloud;
      for (let i = 0; i < rows * cols; i++) {
        if (keep && !keep[i]) continue;
        const i3 = i * 3;
        const ox = offset ? offset[0] : grid[i3];
        const oy = offset ? offset[1] : grid[i3 + 1];
        const oz = offset ? offset[2] : grid[i3 + 2];
        const lx = offset ? grid[i3] : 0;
        const ly = offset ? grid[i3 + 1] : 0;
        const lz = offset ? grid[i3 + 2] : 0;
        const dx = opened ? opened[i3] - lx : 0;
        const dy = opened ? opened[i3 + 1] - ly : 0;
        const dz = opened ? opened[i3 + 2] - lz : 0;
        const nox = nrmOpen ? nrmOpen[i3] : nrm[i3];
        const noy = nrmOpen ? nrmOpen[i3 + 1] : nrm[i3 + 1];
        const noz = nrmOpen ? nrmOpen[i3 + 2] : nrm[i3 + 2];
        c.pushPoint(
          ox, oy, oz, lx, ly, lz, dx, dy, dz,
          nrm[i3], nrm[i3 + 1], nrm[i3 + 2],
          nox, noy, noz,
          color[i3], color[i3 + 1], color[i3 + 2],
          material, itemId
        );
      }
    }

    _paper() {
      const itemId = this._item(PAPER_M);
      const layers = [[5, 0.5], [7, 0.1]];
      for (let layer = 0; layer < 2; layer++) {
        const [corners, turn] = layers[layer];
        const cols = Math.max(8, Math.floor((TAU * 2.6) / this.spacing));
        const rows = Math.max(8, Math.floor(5.8 / this.spacing));
        const grid = new Float32Array(rows * cols * 3);
        const col = new Float32Array(rows * cols * 3);
        const keep = new Uint8Array(rows * cols);
        for (let ri = 0; ri < rows; ri++) {
          const s = ri / (rows - 1);
          for (let ci = 0; ci < cols; ci++) {
            const a = -Math.PI + (TAU * ci) / cols;
            const side = Math.abs(a) / Math.PI;
            const wedge = Math.abs((((a / TAU) * corners + turn) % 1 + 1) % 1 * 2 - 1);
            const limit = 0.35 + 0.50 * smoothstep(0.0, 0.55, side) + 0.10 * smoothstep(0.5, 1.0, side);
            const q = s * (limit + 0.12 * wedge * smoothstep(0.05, 0.3, side) - 0.05 * layer);
            const fold = Math.sin(a * 9 + 1.4 * layer) + 0.5 * Math.sin(a * 16 + 2.0);
            const lip = smoothstep(0.80, 1.0, s) * (1.0 - smoothstep(0.35, 0.75, side));
            let r = 0.30 + 2.35 * Math.pow(q, 0.80) + 0.10 * layer * smoothstep(0.1, 0.5, q) + 0.14 * lip;
            r += 0.055 * fold * smoothstep(0.0, 0.2, q) * (1 - 0.6 * q);
            const y = 5.0 * q - 0.16 * lip * lip;
            const idx = ri * cols + ci;
            const i3 = idx * 3;
            grid[i3] = r * Math.sin(a);
            grid[i3 + 1] = y;
            grid[i3 + 2] = r * Math.cos(a);
            const tone = clamp(0.66 + 0.16 * fold * (1 - 0.6 * q) + 0.10 * s - 0.35 * Math.exp(-((q / 0.07) ** 2)), 0, 1);
            let rgbC = mix3(PAPER_DARK, PAPER_LIGHT, tone);
            rgbC = mix3(rgbC, [255, 244, 216], 0.8 * smoothstep(0.975, 0.99, s));
            col[i3] = rgbC[0]; col[i3 + 1] = rgbC[1]; col[i3 + 2] = rgbC[2];
            keep[idx] = (layer === 1 && side > 0.62 && s < 0.80) ? 0 : 1;
          }
        }
        const nrm = sheetNormals(grid, rows, cols);
        this._addGrid(null, grid, nrm, col, rows, cols, PAPER_M, itemId, null, null, keep);
      }

      const cols = Math.max(8, Math.floor((TAU * 1.4) / this.spacing));
      const rows = Math.max(8, Math.floor(2.5 / this.spacing));
      const grid = new Float32Array(rows * cols * 3);
      const col = new Float32Array(rows * cols * 3);
      const keep = new Uint8Array(rows * cols);
      for (let ri = 0; ri < rows; ri++) {
        const s = ri / (rows - 1);
        for (let ci = 0; ci < cols; ci++) {
          const a = (TAU * ci) / cols;
          const fold = Math.sin(a * 7) + 0.5 * Math.sin(a * 12 + 1.0);
          const r = (0.30 + 0.72 * Math.sin((Math.PI / 2) * Math.pow(s, 0.8))) * (1 + 0.10 * fold * (1 - 0.4 * s));
          const idx = ri * cols + ci;
          const i3 = idx * 3;
          grid[i3] = r * Math.sin(a);
          grid[i3 + 1] = -1.75 * s + 0.05 * fold * s;
          grid[i3 + 2] = r * Math.cos(a);
          const rgbC = mix3(PAPER_DARK, PAPER_LIGHT, clamp(0.55 + 0.26 * fold + 0.15 * s, 0, 1));
          col[i3] = rgbC[0]; col[i3 + 1] = rgbC[1]; col[i3 + 2] = rgbC[2];
          keep[idx] = Math.cos(a) > -0.55 ? 1 : 0;
        }
      }
      const nrm = sheetNormals(grid, rows, cols);
      this._addGrid(null, grid, nrm, col, rows, cols, PAPER_M, itemId, null, null, keep);
    }

    _ribbon() {
      const itemId = this._item(RIBBON_M);
      const cols = Math.max(8, Math.floor((TAU * 0.5) / this.spacing));
      const rows = Math.max(6, Math.floor(0.30 / this.spacing));
      const band = new Float32Array(rows * cols * 3);
      const col = new Float32Array(rows * cols * 3);
      for (let ri = 0; ri < rows; ri++) {
        const h = -1 + (2 * ri) / (rows - 1);
        const rgbC = mix3(RIBBON_DARK, RIBBON_LIGHT, 0.6 + 0.3 * Math.cos(h * 7));
        for (let ci = 0; ci < cols; ci++) {
          const a = (TAU * ci) / cols;
          const i3 = (ri * cols + ci) * 3;
          band[i3] = 0.40 * Math.sin(a);
          band[i3 + 1] = 0.13 * h;
          band[i3 + 2] = 0.40 * Math.cos(a);
          col[i3] = rgbC[0]; col[i3 + 1] = rgbC[1]; col[i3 + 2] = rgbC[2];
        }
      }
      this._addGrid([0, 0, 0], band, sheetNormals(band, rows, cols), col, rows, cols, RIBBON_M, itemId);

      const front = [0.0, 0.02, 0.46];
      for (const sign of [-1, 1]) {
        const loop = bezier([[0, 0, 0], [sign * 1.25, 0.95, 0.20], [sign * 1.75, -0.70, 0.34], [0, 0, 0.10]], 80);
        const tail = bezier([[0, 0, 0.05], [sign * 0.35, -0.50, 0.42], [sign * 0.50, -1.15, 0.75], [sign * 1.05, -2.05, 0.80]], 60);
        for (const [path, width] of [[loop, 0.14], [tail, 0.15]]) {
          const n = Math.max(4, Math.floor((pathLength(path) / this.spacing) * 1.2));
          const center = resample(path, n);
          const grad = gradient1D(center);
          const m = Math.max(7, Math.floor((2 * width / this.spacing) * 1.2));
          const grid = new Float32Array(n * m * 3);
          const gCol = new Float32Array(n * m * 3);
          for (let ri = 0; ri < n; ri++) {
            const t = ri / (n - 1);
            const flat = norm3(cross3(grad[ri], [0, 0, 1]));
            const across = norm3([0.8 * flat[0], 0.8 * flat[1], 0.8 * flat[2] + 0.5]);
            const w = width * (0.35 + 0.65 * smoothstep(0, 0.2, t));
            for (let ci = 0; ci < m; ci++) {
              const v = -1 + (2 * ci) / (m - 1);
              const i3 = (ri * m + ci) * 3;
              grid[i3] = front[0] + center[ri][0] + across[0] * w * v;
              grid[i3 + 1] = front[1] + center[ri][1] + across[1] * w * v;
              grid[i3 + 2] = front[2] + center[ri][2] + across[2] * w * v;
              const tone = clamp(0.55 + 0.35 * Math.sin(9 * t + sign) + 0.25 * Math.pow(Math.abs(v), 4), 0, 1);
              const rgbC = mix3(RIBBON_DARK, RIBBON_LIGHT, tone);
              gCol[i3] = rgbC[0]; gCol[i3 + 1] = rgbC[1]; gCol[i3 + 2] = rgbC[2];
            }
          }
          this._addGrid([0, 0, 0], grid, sheetNormals(grid, n, m), gCol, n, m, RIBBON_M, itemId);
        }
      }

      for (let i = 0; i < 650; i++) {
        const b = norm3([this.grain.normal(), this.grain.normal(), this.grain.normal()]);
        this.cloud.pushPoint(
          0, 0, 0,
          front[0] + b[0] * 0.15, front[1] + b[1] * 0.14, front[2] + 0.08 + b[2] * 0.10,
          0, 0, 0,
          b[0], b[1], b[2], b[0], b[1], b[2],
          RIBBON_LIGHT[0], RIBBON_LIGHT[1], RIBBON_LIGHT[2],
          RIBBON_M, itemId
        );
      }
    }

    _tube(path, radiusProfile, material, itemId, colorFn, offset = null) {
      const n = Math.max(3, Math.floor(pathLength(path) / this.spacing));
      const center = resample(path, n);
      const prof = Array.isArray(radiusProfile) ? radiusProfile : [radiusProfile];
      const maxR = Math.max(...prof);
      const m = Math.max(6, Math.floor((TAU * maxR) / this.spacing));
      const grad = gradient1D(center);
      for (let ri = 0; ri < n; ri++) {
        const t = ri / (n - 1);
        const pPos = t * (prof.length - 1);
        const pi = Math.min(Math.floor(pPos), prof.length - 1);
        const pf = pPos - pi;
        const r = prof.length === 1 ? prof[0] : prof[pi] + (prof[Math.min(pi + 1, prof.length - 1)] - prof[pi]) * pf;
        const tang = norm3(grad[ri]);
        const side = norm3(cross3(tang, [0.31, 0.22, 0.92]));
        const up = cross3(side, tang);
        const rgbC = colorFn(t);
        for (let ci = 0; ci < m; ci++) {
          const a = (TAU * ci) / m;
          const ca = Math.cos(a), sa = Math.sin(a);
          const nx = side[0] * ca + up[0] * sa;
          const ny = side[1] * ca + up[1] * sa;
          const nz = side[2] * ca + up[2] * sa;
          const px = center[ri][0] + nx * r;
          const py = center[ri][1] + ny * r;
          const pz = center[ri][2] + nz * r;
          if (offset) {
            this.cloud.pushPoint(
              offset[0], offset[1], offset[2], px, py, pz, 0, 0, 0,
              nx, ny, nz, nx, ny, nz, rgbC[0], rgbC[1], rgbC[2], material, itemId
            );
          } else {
            this.cloud.pushPoint(
              px, py, pz, 0, 0, 0, 0, 0, 0,
              nx, ny, nz, nx, ny, nz, rgbC[0], rgbC[1], rgbC[2], material, itemId
            );
          }
        }
      }
      return path;
    }

    _stem(end, radius, color, material, itemId) {
      const e = [end[0] - KNOT[0], end[1] - KNOT[1], end[2] - KNOT[2]];
      const path = bezier([
        [0, 0, 0],
        [e[0] * 0.15, e[1] * 0.35, e[2] * 0.15],
        [e[0] * 0.75, e[1] * 0.68, e[2] * 0.75],
        e
      ], 40);
      return this._tube(path, radius, material, itemId, () => color);
    }

    _tulip(base) {
      const itemId = this._item(TULIP_M);
      const rng = this.rng;
      const size = rng.uniform(0.88, 1.10);
      const deep = rng.uniform(0.0, 0.55);
      const loose = rng.uniform(0.35, 1.0);
      const path = this._stem(base, 0.055, STEM_COLOR, STEM_M, itemId);
      const last = path[path.length - 1];
      const prev = path[path.length - 6];
      const dir = norm3([last[0] - prev[0], last[1] - prev[1], last[2] - prev[2]]);
      const axis = norm3([
        dir[0] + rng.uniform(-0.20, 0.20),
        dir[1] + rng.uniform(-0.20, 0.20),
        dir[2] + rng.uniform(-0.20, 0.20) + 0.12
      ]);
      const frame = flowerFrame(axis, rng.uniform(0, TAU));

      const knots = [0.0, 0.14, 0.42, 0.75, 1.0];
      const closed = [0.04, 0.25, 0.35, 0.27, 0.08];
      const openedTargets = [0.04, 0.29, 0.43, 0.41, 0.35];
      const opened = closed.map((v, i) => v + loose * (openedTargets[i] - v));
      const polyClosed = polyfit4(knots, closed);
      const polyOpened = polyfit4(knots, opened);

      const rows = Math.max(8, Math.floor((1.25 * TULIP_HEIGHT) / this.spacing));
      const cols = Math.max(8, Math.floor(1.15 / this.spacing));

      for (let petal = 0; petal < 6; petal++) {
        const outer = petal % 2 === 0;
        const turn = rng.uniform(-0.10, 0.10);
        const tall = rng.uniform(0.93, 1.06);
        const lean = rng.uniform(-0.03, 0.05);
        const wave = rng.uniform(0, TAU);

        const g0 = new Float32Array(rows * cols * 3);
        const g1 = new Float32Array(rows * cols * 3);
        const col = new Float32Array(rows * cols * 3);

        const dews = [];
        if (outer) {
          for (let d = 0; d < DEW_PER_PETAL; d++) {
            dews.push([rng.uniform(0.25, 0.85), rng.uniform(-0.7, 0.7), rng.uniform(0.026, 0.040)]);
          }
        }

        for (let ri = 0; ri < rows; ri++) {
          const s = ri / (rows - 1);
          const outline = Math.pow(Math.sin(Math.PI * (0.15 + 0.62 * s)), 0.65) * Math.pow(1 - Math.pow(s, 6), 0.55);
          const polyC = polyval4(polyClosed, s) * TULIP_WIDTH;
          const polyO = polyval4(polyOpened, s) * TULIP_WIDTH;
          const border = 0.70 + 0.07 * Math.sin(17 * s + wave) - 0.30 * smoothstep(0.55, 1.0, s);

          for (let ci = 0; ci < cols; ci++) {
            const u = -1 + (2 * ci) / (cols - 1);
            const angle = (TAU * petal) / 6 + turn + ((62 * Math.PI) / 180) * outline * u;
            const ca = Math.cos(angle), sa = Math.sin(angle);
            const uFactor = (outer ? 1.07 : 0.90) + 0.060 * u - 0.07 * u * u;
            const midRidge = 0.020 * Math.exp(-((u / 0.10) ** 2)) * Math.sin(Math.PI * s);
            const rib = 0.010 * Math.cos(u * 11) * Math.sin(Math.PI * s);

            for (let pass = 0; pass < 2; pass++) {
              const flare = pass === 0 ? 0.0 : loose;
              let r = (pass === 0 ? polyC : polyO) * uFactor;
              r += lean * flare * s * s + midRidge + rib;
              r += (0.012 * Math.sin(5 * u + wave) * Math.abs(u) + 0.05 * flare * (1 - u * u)) * Math.pow(s, 5);
              const h = TULIP_HEIGHT * tall * s * (outer ? 1.0 : 1.04) - 0.035 * flare * Math.pow(s, 6);
              const lx = r * ca * size;
              const ly = h * size;
              const lz = r * sa * size;
              const wx = lx * frame[0][0] + ly * frame[1][0] + lz * frame[2][0];
              const wy = lx * frame[0][1] + ly * frame[1][1] + lz * frame[2][1];
              const wz = lx * frame[0][2] + ly * frame[1][2] + lz * frame[2][2];
              const target = pass === 0 ? g0 : g1;
              const i3 = (ri * cols + ci) * 3;
              target[i3] = wx; target[i3 + 1] = wy; target[i3 + 2] = wz;
            }

            const b = border + 0.05 * Math.sin(31 * s + 2 * wave * Math.sign(u));
            const flame = smoothstep(b + 0.20, b - 0.22, Math.abs(u));
            let c = mix3(PETAL_PALE, PETAL_PINK, flame * (0.55 + 0.45 * smoothstep(1.0, 0.6, s)));
            const heart = Math.exp(-((u / (0.48 - 0.22 * s)) ** 2)) * smoothstep(0.98, 0.40, s);
            c = mix3(c, PETAL_DEEP, clamp(0.72 * heart + deep * 0.45 * flame, 0, 1));
            const vein = Math.pow(0.5 + 0.5 * Math.cos(u * 14 * (1 - 0.2 * s) + 0.5 * Math.sin(5 * s + wave)), 3);
            c = mix3(c, PETAL_DEEP, 0.30 * vein * flame);
            c = mix3(c, PETAL_PALE, 0.35 * Math.exp(-((u / 0.07) ** 2)) * smoothstep(0.95, 0.5, s) * smoothstep(0.1, 0.3, s));
            c = mix3(c, PETAL_BASE, 0.85 * smoothstep(0.22, 0.02, s));
            if (!outer) {
              const shade = 0.92 - 0.34 * smoothstep(0.35, 0.95, Math.abs(u)) * smoothstep(0.98, 0.70, s);
              c = [c[0] * shade, c[1] * shade, c[2] * shade];
            }
            for (const [ds0, du0, drop] of dews) {
              const ds = (s - ds0) * TULIP_HEIGHT;
              const du = (u - du0) * 0.42;
              const sh = 1.0 - 0.30 * Math.exp(-(((ds + 0.9 * drop) ** 2 + du * du) / (drop * drop)));
              c = [c[0] * sh, c[1] * sh, c[2] * sh];
              c = mix3(c, [255, 255, 255], 0.92 * Math.exp(-((ds * ds + du * du) / ((0.75 * drop) ** 2))));
            }
            const i3 = (ri * cols + ci) * 3;
            col[i3] = c[0]; col[i3 + 1] = c[1]; col[i3 + 2] = c[2];
          }
        }
        this._addGrid(last, g0, sheetNormals(g0, rows, cols), col, rows, cols, TULIP_M, itemId, g1, sheetNormals(g1, rows, cols));
      }

      for (let j = 0; j < 7; j++) {
        const rad = j === 6 ? 0.0 : 0.13;
        const out = [Math.cos((TAU * j) / 6) * rad, 0.0, Math.sin((TAU * j) / 6) * rad];
        const tall = j === 6 ? 0.46 : 0.50;
        const raw = [
          [out[0] * 0.4, out[1] * 0.4, out[2] * 0.4],
          [out[0], tall * 0.5, out[2]],
          [out[0] * 1.15, tall, out[2] * 1.15]
        ];
        const line = raw.map(([lx, ly, lz]) => [
          (lx * frame[0][0] + ly * frame[1][0] + lz * frame[2][0]) * size,
          (lx * frame[0][1] + ly * frame[1][1] + lz * frame[2][1]) * size,
          (lx * frame[0][2] + ly * frame[1][2] + lz * frame[2][2]) * size
        ]);
        const prof = j === 6 ? [0.05, 0.05, 0.07] : [0.014, 0.018, 0.036];
        this._tube(line, prof, STEM_M, itemId, (t) => (j === 6 || t <= 0.45 ? PISTIL_COLOR : ANTHER_COLOR), last);
      }
    }

    _leaf(k) {
      const rng = this.rng;
      const azimuth = TAU * k * 0.618;
      const reach = rng.uniform(0.7, 1.75);
      const x = reach * Math.sin(azimuth);
      const z = reach * Math.cos(azimuth) * 0.8;
      const end = [x - KNOT[0], domeHeight(x, z) - rng.uniform(0, 0.55) - KNOT[1], z - KNOT[2]];
      const itemId = this._item(LEAF_M);
      const rows = Math.max(8, Math.floor(5.0 / this.spacing));
      const cols = Math.max(6, Math.floor(0.55 / this.spacing));
      const path = resample(bezier([[0, 0, 0], [end[0] * 0.2, end[1] * 0.35, end[2] * 0.2], [end[0] * 0.6, end[1] * 0.75, end[2] * 0.6], end], 60), rows);
      const out = norm3([x + 1e-6, 0, z + 1e-6]);
      const upOut = cross3([0, 1, 0], out);
      const rndOff = rng.uniform(-0.5, 0.5);
      const side = norm3([upOut[0] + rndOff * out[0], upOut[1] + rndOff * out[1], upOut[2] + rndOff * out[2]]);
      const wScale = rng.uniform(0.17, 0.25);

      const grid = new Float32Array(rows * cols * 3);
      const col = new Float32Array(rows * cols * 3);
      for (let ri = 0; ri < rows; ri++) {
        const t = ri / (rows - 1);
        const width = wScale * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 1.5)), 0.8);
        for (let ci = 0; ci < cols; ci++) {
          const v = -1 + (2 * ci) / (cols - 1);
          const i3 = (ri * cols + ci) * 3;
          grid[i3] = path[ri][0] + side[0] * width * v + out[0] * 0.10 * v * v;
          grid[i3 + 1] = path[ri][1] + side[1] * width * v + out[1] * 0.10 * v * v;
          grid[i3 + 2] = path[ri][2] + side[2] * width * v + out[2] * 0.10 * v * v;
          const tone = clamp(0.20 + 0.60 * t - 0.30 * Math.exp(-((v / 0.16) ** 2)) + 0.12 * Math.cos(v * 16), 0, 1);
          const rgbC = mix3(LEAF_DARK, LEAF_LIGHT, tone);
          col[i3] = rgbC[0]; col[i3 + 1] = rgbC[1]; col[i3 + 2] = rgbC[2];
        }
      }
      this._addGrid(null, grid, sheetNormals(grid, rows, cols), col, rows, cols, LEAF_M, itemId);
    }

    _spray(k) {
      const rng = this.rng;
      const azimuth = TAU * k * 0.618;
      const reach = 1.85 * Math.sqrt((k + 0.5) / SPRAY_COUNT);
      let x = reach * Math.sin(azimuth);
      const z = reach * Math.cos(azimuth) * (Math.cos(azimuth) > 0 ? 0.55 : 0.85);
      if (z > 0) x *= 0.82;
      const lift = z < -0.3 ? 0.75 + 0.35 * rng.random() : 0.30 * rng.random() + 0.42;
      const end = [x, domeHeight(x, z) + lift, z];
      const itemId = this._item(BLOSSOM_M);
      const path = this._stem(end, 0.014, TWIG_COLOR, STEM_M, itemId);
      const baseColor = BLOSSOM_COLORS[rng.int(BLOSSOM_COLORS.length)];
      const nBall = Math.max(24, Math.floor(0.10 / (this.spacing * this.spacing)));
      const ball = Array.from({ length: nBall }, () => norm3([this.grain.normal(), this.grain.normal(), this.grain.normal()]));

      for (let j = 0; j < BLOSSOMS_PER_SPRAY; j++) {
        const root = path[Math.floor(path.length * rng.uniform(0.80, 0.99))];
        const dir = norm3([rng.normal(), rng.normal() + 0.9, rng.normal()]);
        const len = rng.uniform(0.16, 0.44);
        const bEnd = [root[0] + dir[0] * len, root[1] + dir[1] * len, root[2] + dir[2] * len];
        const steps = Math.max(4, Math.floor(0.5 / this.spacing));
        for (let s = 0; s < steps; s++) {
          const f = s / (steps - 1);
          this.cloud.pushPoint(
            root[0] + (bEnd[0] - root[0]) * f,
            root[1] + (bEnd[1] - root[1]) * f,
            root[2] + (bEnd[2] - root[2]) * f,
            0, 0, 0, 0, 0, 0,
            0, 0.5, 0.8, 0, 0.5, 0.8,
            TWIG_COLOR[0] * 0.9, TWIG_COLOR[1] * 0.9, TWIG_COLOR[2] * 0.9,
            STEM_M, itemId
          );
        }
        const bRad = rng.uniform(0.032, 0.054);
        const bTint = rng.uniform(0.85, 1.05);
        for (const bv of ball) {
          this.cloud.pushPoint(
            bEnd[0], bEnd[1], bEnd[2],
            bv[0] * bRad, bv[1] * bRad, bv[2] * bRad,
            0, 0, 0,
            bv[0], bv[1], bv[2], bv[0], bv[1], bv[2],
            baseColor[0] * bTint, baseColor[1] * bTint, baseColor[2] * bTint,
            BLOSSOM_M, itemId
          );
        }
      }
    }
  }

  class Petals {
    constructor() {
      const ROWS = 13, COLS = 10;
      const rng = makeRng(SEED + 3);
      this.shape = new Float32Array(ROWS * COLS * 3);
      this.tone = new Float32Array(ROWS * COLS * 3);
      for (let ri = 0; ri < ROWS; ri++) {
        const s = ri / (ROWS - 1);
        const width = 0.40 * Math.pow(Math.sin(Math.PI * (0.10 + 0.82 * s)), 0.7);
        for (let ci = 0; ci < COLS; ci++) {
          const u = -1 + (2 * ci) / (COLS - 1);
          const i3 = (ri * COLS + ci) * 3;
          this.shape[i3] = width * u;
          this.shape[i3 + 1] = 0.16 * u * u + 0.22 * (s - 0.5) * (s - 0.5);
          this.shape[i3 + 2] = s - 0.5;
          let c = mix3(PETAL_BASE, PETAL_PINK, smoothstep(0.0, 0.35, s));
          c = mix3(c, PETAL_PALE, 0.7 * u * u);
          this.tone[i3] = c[0]; this.tone[i3 + 1] = c[1]; this.tone[i3 + 2] = c[2];
        }
      }
      this.normal = sheetNormals(this.shape, ROWS, COLS);
      this.per = ROWS * COLS;
      this.meta = [];
      for (let k = 0; k < PETAL_COUNT; k++) {
        this.meta.push({
          size: rng.uniform(PETAL_SIZE[0], PETAL_SIZE[1]),
          axis: norm3([rng.normal(), rng.normal(), rng.normal()]),
          baseAngle: rng.uniform(0, TAU),
          spinSpeed: rng.uniform(-1.3, 1.3),
          baseLevel: (k * 0.618) % 1.0,
          fallSpeed: rng.uniform(0.032, 0.058),
          home: (k % 2 === 0 ? 1.0 : -1.0) * Math.pow(rng.uniform(0.2, 1.0), 0.6) * VIEW_WIDTH * 0.52,
          depth: k % 4 === 0 ? 2.7 : -3.2,
          tint: rng.uniform(0.82, 1.05)
        });
      }
      const maxTotal = PETAL_COUNT * this.per;
      this.pos = new Float32Array(maxTotal * 3);
      this.nrm = new Float32Array(maxTotal * 3);
      this.col = new Float32Array(maxTotal * 3);
      this.len = 0;
    }

    update(t) {
      let count = 0;
      const per = this.per;
      for (let k = 0; k < PETAL_COUNT; k++) {
        const m = this.meta[k];
        const level = (m.baseLevel + t * m.fallSpeed) % 1.0;
        const py = 5.7 - 11.6 * level;
        const home = m.home + 0.16 * Math.sin(t * 1.1 + k);
        let sz = m.size * smoothstep(0.0, 0.03, level) * smoothstep(1.0, 0.97, level);
        sz *= 1.0 - smoothstep(0.2, -0.5, home) * smoothstep(-4.0, -4.7, py);
        if (sz <= 0.01) continue;

        const angle = m.baseAngle + t * m.spinSpeed;
        const c = Math.cos(angle), s = Math.sin(angle);
        const ic = 1 - c;
        const [ax, ay, az] = m.axis;
        const R00 = c + ax * ax * ic, R01 = ax * ay * ic - az * s, R02 = ax * az * ic + ay * s;
        const R10 = ay * ax * ic + az * s, R11 = c + ay * ay * ic, R12 = ay * az * ic - ax * s;
        const R20 = az * ax * ic - ay * s, R21 = az * ay * ic + ax * s, R22 = c + az * az * ic;

        for (let p = 0; p < per; p++) {
          const p3 = p * 3;
          const out3 = count * 3;
          const sx = this.shape[p3], sy = this.shape[p3 + 1], sz0 = this.shape[p3 + 2];
          this.pos[out3] = (sx * R00 + sy * R10 + sz0 * R20) * sz + home;
          this.pos[out3 + 1] = (sx * R01 + sy * R11 + sz0 * R21) * sz + py;
          this.pos[out3 + 2] = (sx * R02 + sy * R12 + sz0 * R22) * sz + m.depth;

          const nx = this.normal[p3], ny = this.normal[p3 + 1], nz = this.normal[p3 + 2];
          this.nrm[out3] = nx * R00 + ny * R10 + nz * R20;
          this.nrm[out3 + 1] = nx * R01 + ny * R11 + nz * R21;
          this.nrm[out3 + 2] = nx * R02 + ny * R12 + nz * R22;

          this.col[out3] = this.tone[p3] * m.tint;
          this.col[out3 + 1] = this.tone[p3 + 1] * m.tint;
          this.col[out3 + 2] = this.tone[p3 + 2] * m.tint;
          count++;
        }
      }
      this.len = count;
    }
  }

  function boxBlur2D(field, out, rows, cols, radius, axis) {
    const span = 2 * radius + 1;
    if (axis === 1) {
      for (let r = 0; r < rows; r++) {
        const base = r * cols;
        let sum = field[base] * (radius + 1);
        for (let i = 0; i < radius; i++) sum += field[base + Math.min(i, cols - 1)];
        for (let c = 0; c < cols; c++) {
          const addC = Math.min(cols - 1, c + radius);
          const remC = Math.max(0, c - radius - 1);
          if (c > 0) sum += field[base + addC] - field[base + remC];
          out[base + c] = sum / span;
        }
      }
    } else {
      for (let c = 0; c < cols; c++) {
        let sum = field[c] * (radius + 1);
        for (let i = 0; i < radius; i++) sum += field[Math.min(i, rows - 1) * cols + c];
        for (let r = 0; r < rows; r++) {
          const addR = Math.min(rows - 1, r + radius);
          const remR = Math.max(0, r - radius - 1);
          if (r > 0) sum += field[addR * cols + c] - field[remR * cols + c];
          out[r * cols + c] = sum / span;
        }
      }
    }
  }

  class SceneRenderer {
    constructor(cellW, cellH) {
      this.cellW = cellW;
      this.cellH = cellH;
      this.cols = Math.ceil(WIDTH / cellW);
      this.rows = Math.ceil(HEIGHT / cellH);
      this.total = this.rows * this.cols;
      this.cx = WIDTH / 2;
      this.cy = HEIGHT / 2;
      this.focal = (WIDTH * CAMERA_DISTANCE) / VIEW_WIDTH;

      this.bouquet = new Bouquet((0.97 * cellW) / this.focal * CAMERA_DISTANCE);
      this.petals = new Petals();

      const yaw = (TURN_ANGLE * Math.PI) / 180;
      const tilt = (CAMERA_TILT * Math.PI) / 180;
      const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
      const ctilt = Math.cos(tilt), stilt = Math.sin(tilt);
      this.T = [
        [cyaw, syaw * stilt, -syaw * ctilt],
        [0, ctilt, stilt],
        [syaw, -cyaw * stilt, cyaw * ctilt]
      ];

      this.solid = this.bouquet.cloud.len;
      const maxAll = this.solid + PETAL_COUNT * this.petals.per;
      this.pos = new Float32Array(maxAll * 3);
      this.nrm = new Float32Array(maxAll * 3);
      this.cellArr = new Int32Array(maxAll);
      this.depthArr = new Float32Array(maxAll);
      this.insideArr = new Uint8Array(maxAll);

      this.near = new Float32Array(this.total);
      this.colorSum = new Float32Array(this.total * 3);
      this.count = new Int32Array(this.total);
      this.material = new Uint8Array(this.total);
      this.filled = new Float32Array(this.total);
      this.depthC = new Float32Array(this.total);
      this.blurTmp = new Float32Array(this.total);
      this.around = new Float32Array(this.total);

      this.rayCanvas = document.createElement("canvas");
      this.rayCanvas.width = WIDTH;
      this.rayCanvas.height = HEIGHT;
      this._buildRays();
    }

    _buildRays() {
      const small = document.createElement("canvas");
      small.width = 108;
      small.height = 192;
      const rCtx = small.getContext("2d");
      const imgData = rCtx.createImageData(108, 192);
      const grainRng = makeRng(SEED + 1);
      for (let y = 0; y < 192; y++) {
        const ny = (y / 191) * (HEIGHT / WIDTH);
        for (let x = 0; x < 108; x++) {
          const nx = x / 107;
          const angle = Math.atan2(ny + 0.20, nx + 0.25);
          const fade = smoothstep(2.0, 0.25, Math.hypot(nx + 0.25, ny + 0.20));
          const halo = Math.exp(-(((nx - 0.5) ** 2) / 0.16 + ((ny - 0.72) ** 2) / 0.30));
          const shafts = 0.5 + 0.28 * Math.sin(angle * 23 - 0.891) + 0.22 * Math.sin(angle * 41 + 0.851);
          const beams = clamp(shafts, 0, 1) ** 2 * fade;
          const glow = RAY_LIGHT * (0.75 * beams + 0.55 * halo);
          const g = grainRng.random();
          const p = (y * 108 + x) * 4;
          imgData.data[p] = clamp(Math.max(glow * RAY_COLOR[0], BACKGROUND[0]) + g, 0, 255);
          imgData.data[p + 1] = clamp(Math.max(glow * RAY_COLOR[1], BACKGROUND[1]) + g, 0, 255);
          imgData.data[p + 2] = clamp(Math.max(glow * RAY_COLOR[2], BACKGROUND[2]) + g, 0, 255);
          imgData.data[p + 3] = 255;
        }
      }
      rCtx.putImageData(imgData, 0, 0);
      const ctx = this.rayCanvas.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, WIDTH, HEIGHT);

      this.dust = [];
      const glyphs = [".", "+", "*"];
      for (let i = 0; i < DUST_COUNT; i++) {
        this.dust.push({
          px: grainRng.random() * WIDTH,
          py: grainRng.random() * HEIGHT,
          y: grainRng.random(),
          phase: grainRng.random() * TAU,
          speed: 0.9 + grainRng.random() * 1.5,
          ch: glyphs[Math.floor(grainRng.random() * 3)]
        });
      }
    }

    drawFrame(ctx, t) {
      this.bouquet.update(t);
      this.petals.update(t);

      const { cols, rows, total, cx, cy, focal, cellW, cellH, T, solid } = this;
      const allCount = solid + this.petals.len;
      const cl = this.bouquet.cloud;

      this.near.fill(Infinity);
      this.colorSum.fill(0);
      this.count.fill(0);
      this.material.fill(0);

      for (let i = 0; i < solid; i++) {
        const i3 = i * 3;
        const itemId = cl.item[i];
        const op = this.bouquet.open[itemId];
        const bend = this.bouquet.bend[i];
        const wx = KNOT[0] + cl.offset[i3] + cl.local[i3] + cl.opening[i3] * op + this.bouquet.lean[itemId * 3] * bend;
        const wy = KNOT[1] + cl.offset[i3 + 1] + cl.local[i3 + 1] + cl.opening[i3 + 1] * op + this.bouquet.lean[itemId * 3 + 1] * bend;
        const wz = KNOT[2] + cl.offset[i3 + 2] + cl.local[i3 + 2] + cl.opening[i3 + 2] * op + this.bouquet.lean[itemId * 3 + 2] * bend;

        const rx = wx * T[0][0] + wy * T[1][0] + wz * T[2][0];
        const ry = wx * T[0][1] + wy * T[1][1] + wz * T[2][1];
        const rz = wx * T[0][2] + wy * T[1][2] + wz * T[2][2];
        this.pos[i3] = rx; this.pos[i3 + 1] = ry; this.pos[i3 + 2] = rz;

        const nx0 = cl.nrm[i3] + (cl.nrmOpen[i3] - cl.nrm[i3]) * op;
        const ny0 = cl.nrm[i3 + 1] + (cl.nrmOpen[i3 + 1] - cl.nrm[i3 + 1]) * op;
        const nz0 = cl.nrm[i3 + 2] + (cl.nrmOpen[i3 + 2] - cl.nrm[i3 + 2]) * op;
        this.nrm[i3] = nx0 * T[0][0] + ny0 * T[1][0] + nz0 * T[2][0];
        this.nrm[i3 + 1] = nx0 * T[0][1] + ny0 * T[1][1] + nz0 * T[2][1];
        this.nrm[i3 + 2] = nx0 * T[0][2] + ny0 * T[1][2] + nz0 * T[2][2];

        const d = CAMERA_DISTANCE - rz;
        const sc = focal / d;
        const col = Math.floor((cx + sc * rx) / cellW);
        const row = Math.floor((cy - sc * (ry - CENTER_HEIGHT)) / cellH);
        this.depthArr[i] = d;
        if (col >= 0 && col < cols && row >= 0 && row < rows) {
          const ci = row * cols + col;
          this.insideArr[i] = 1;
          this.cellArr[i] = ci;
          if (d < this.near[ci]) this.near[ci] = d;
        } else {
          this.insideArr[i] = 0;
        }
      }

      for (let j = 0; j < this.petals.len; j++) {
        const i = solid + j;
        const i3 = i * 3;
        const j3 = j * 3;
        const rx = this.petals.pos[j3], ry = this.petals.pos[j3 + 1], rz = this.petals.pos[j3 + 2];
        this.pos[i3] = rx; this.pos[i3 + 1] = ry; this.pos[i3 + 2] = rz;
        this.nrm[i3] = this.petals.nrm[j3]; this.nrm[i3 + 1] = this.petals.nrm[j3 + 1]; this.nrm[i3 + 2] = this.petals.nrm[j3 + 2];
        const d = CAMERA_DISTANCE - rz;
        const sc = focal / d;
        const col = Math.floor((cx + sc * rx) / cellW);
        const row = Math.floor((cy - sc * (ry - CENTER_HEIGHT)) / cellH);
        this.depthArr[i] = d;
        if (col >= 0 && col < cols && row >= 0 && row < rows) {
          const ci = row * cols + col;
          this.insideArr[i] = 1;
          this.cellArr[i] = ci;
          if (d < this.near[ci]) this.near[ci] = d;
        } else {
          this.insideArr[i] = 0;
        }
      }

      const shineTable = [0, 0.10, 0.08, 0.12, 0.05, 0.08, 0.40, 0.10];
      const ambientTable = [0, 0.50, 0.42, 0.36, 0.66, 0.42, 0.50, 0.60];

      for (let i = 0; i < allCount; i++) {
        if (!this.insideArr[i]) continue;
        const ci = this.cellArr[i];
        const d = this.depthArr[i];
        if (d > this.near[ci] + 0.045) continue;

        const i3 = i * 3;
        const px = this.pos[i3], py = this.pos[i3 + 1], pz = this.pos[i3 + 2];
        let nx = this.nrm[i3], ny = this.nrm[i3 + 1], nz = this.nrm[i3 + 2];
        const nLen = Math.hypot(nx, ny, nz) || 1e-9;
        nx /= nLen; ny /= nLen; nz /= nLen;

        const vx = -px, vy = -py, vz = CAMERA_DISTANCE - pz;
        const vLen = Math.hypot(vx, vy, vz) || 1e-9;
        const ux = vx / vLen, uy = vy / vLen, uz = vz / vLen;
        if (nx * ux + ny * uy + nz * uz < 0) {
          nx = -nx; ny = -ny; nz = -nz;
        }

        const ndotl = nx * KEY_LIGHT[0] + ny * KEY_LIGHT[1] + nz * KEY_LIGHT[2];
        const diffuse = Math.max((ndotl + 0.30) / 1.30, 0);
        const hx = KEY_LIGHT[0] + ux, hy = KEY_LIGHT[1] + uy, hz = KEY_LIGHT[2] + uz;
        const hLen = Math.hypot(hx, hy, hz) || 1e-9;
        const mirror = Math.max((nx * hx + ny * hy + nz * hz) / hLen, 0);

        const mat = i < solid ? cl.material[i] : PETAL_M;
        const shine = shineTable[mat];
        const ambient = ambientTable[mat];
        const across = px * 0.80 + py * 0.60 - pz * 0.25 + SUN_SHIFT;
        const sun = smoothstep(-0.35, 0.35, Math.sin(across * 1.55 + 0.9) + 0.45);
        const transFlag = (mat === TULIP_M || mat === PETAL_M || mat === LEAF_M) ? 1 : 0;
        const through = Math.max(-ndotl, 0) * transFlag;
        const light = (ambient + (1.12 - ambient) * diffuse + TRANSLUCENCY * through) * (1.0 - SUN_SHADOW * (1.0 - sun));

        const baseR = i < solid ? cl.color[i3] : this.petals.col[(i - solid) * 3];
        const baseG = i < solid ? cl.color[i3 + 1] : this.petals.col[(i - solid) * 3 + 1];
        const baseB = i < solid ? cl.color[i3 + 2] : this.petals.col[(i - solid) * 3 + 2];
        const tint = mix3(SHADE_COLOR, SUN_COLOR, sun);
        const spec = 255.0 * shine * sun * Math.pow(mirror, 20);

        const ci3 = ci * 3;
        this.colorSum[ci3] += (baseR * light * tint[0]) / 255.0 + spec;
        this.colorSum[ci3 + 1] += (baseG * light * tint[1]) / 255.0 + spec;
        this.colorSum[ci3 + 2] += (baseB * light * tint[2]) / 255.0 + spec;
        this.count[ci]++;
        if (d === this.near[ci]) this.material[ci] = mat;
      }

      for (let i = 0; i < total; i++) {
        const ok = Number.isFinite(this.near[i]) && this.material[i] !== PETAL_M;
        this.filled[i] = ok ? this.near[i] : 99.0;
        this.depthC[i] = Math.min(this.filled[i], CAMERA_DISTANCE + 3.0);
      }

      const rx = Math.max(2, Math.round((0.16 / VIEW_WIDTH) * cols));
      const ry = Math.max(1, Math.round((rx * cellW) / cellH));
      boxBlur2D(this.depthC, this.blurTmp, rows, cols, rx, 1);
      boxBlur2D(this.blurTmp, this.around, rows, cols, ry, 0);

      ctx.drawImage(this.rayCanvas, 0, 0);
      ctx.font = `bold ${CHAR_SIZE}px Consolas, "Courier New", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const cnt = this.count[i];
          if (cnt === 0) continue;

          let cr = this.colorSum[i * 3] / cnt;
          let cg = this.colorSum[i * 3 + 1] / cnt;
          let cb = this.colorSum[i * 3 + 2] / cnt;

          if (this.material[i] !== PETAL_M) {
            const f = this.filled[i];
            const up = r > 0 ? this.filled[i - cols] : 99.0;
            const dn = r < rows - 1 ? this.filled[i + cols] : 99.0;
            const lf = c > 0 ? this.filled[i - 1] : 99.0;
            const rt = c < cols - 1 ? this.filled[i + 1] : 99.0;
            const closest = Math.min(up, dn, lf, rt);
            const soft = 1.0 - OCCLUSION * smoothstep(0.02, 0.85, this.depthC[i] - this.around[i]);
            const contact = soft * (1.0 - OUTLINE * smoothstep(0.06, 0.35, f - closest));
            cr *= contact; cg *= contact; cb *= contact;
          }

          cr *= BRIGHTNESS; cg *= BRIGHTNESS; cb *= BRIGHTNESS;
          const peak = Math.max(cr, cg, cb, 255.0);
          const normScale = 255.0 / peak;
          cr = clamp(cr * normScale, 0, 255);
          cg = clamp(cg * normScale, 0, 255);
          cb = clamp(cb * normScale, 0, 255);

          const light = cr * 0.30 + cg * 0.59 + cb * 0.11;
          if (light < 6) continue;

          const tier = (light > 52 ? 1 : 0) + (light > 118 ? 1 : 0);
          const tok = TOKENS[this.material[i] * 3 + tier];
          const ch = tok[(c + 5 * r) % tok.length];
          if (ch === " ") continue;

          ctx.fillStyle = `rgb(${Math.round(cr)}, ${Math.round(cg)}, ${Math.round(cb)})`;
          ctx.fillText(ch, c * cellW, r * cellH);
        }
      }

      ctx.font = `${DUST_SIZE}px Consolas, "Courier New", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const d of this.dust) {
        const row = Math.floor(d.py / cellH);
        const col = Math.floor(d.px / cellW);
        if (row >= 0 && row < rows && col >= 0 && col < cols && this.material[row * cols + col] !== EMPTY_M) {
          continue;
        }
        const shine = Math.pow(0.5 + 0.5 * Math.sin(d.phase + t * d.speed), 2) * Math.sin(Math.PI * d.y);
        ctx.fillStyle = `rgba(${DUST_COLOR[0]}, ${DUST_COLOR[1]}, ${DUST_COLOR[2]}, ${shine.toFixed(3)})`;
        ctx.fillText(d.ch, d.px, d.py);
      }
    }
  }

  function wrapText(ctx, text, maxWidth) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const cand = `${current} ${words[i]}`;
      if (ctx.measureText(cand).width <= maxWidth) {
        current = cand;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  }

  function drawGreeting(ctx, greeting) {
    const cx = WIDTH / 2;
    const blit = (font, text, y, color) => {
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(10, 6, 8, 0.9)";
      ctx.fillText(text, cx + 3, y + 3);
      ctx.fillStyle = color;
      ctx.fillText(text, cx, y);
    };

    let y = 68;
    const to = greeting.to.trim();
    const title = greeting.title.trim();
    if (to) {
      blit('bold 34px Consolas, "Courier New", monospace', `Dear ${to},`, y, "#ffd4da");
      y += 46;
    }
    if (title) {
      blit('bold 52px Consolas, "Courier New", monospace', title, y, "#ffe8b9");
    }

    const bottomLines = [];
    ctx.font = '26px Consolas, "Courier New", monospace';
    for (const line of wrapText(ctx, greeting.msg, WIDTH * 0.86)) {
      bottomLines.push({ font: '26px Consolas, "Courier New", monospace', text: line, color: "#d2c3af", h: 32 });
    }
    const from = greeting.from.trim();
    if (from) {
      bottomLines.push({ font: 'bold 30px Consolas, "Courier New", monospace', text: from, color: "#ffd4da", h: 38 });
    }

    if (bottomLines.length) {
      const gap = 10;
      const totalH = bottomLines.reduce((acc, l) => acc + l.h, 0) + gap * (bottomLines.length - 1);
      let curY = HEIGHT - 64 - totalH;
      for (const l of bottomLines) {
        blit(l.font, l.text, curY, l.color);
        curY += l.h + gap;
      }
    }
  }

  function readQueryGreeting() {
    const p = new URLSearchParams(window.location.search);
    return {
      to: p.has("to") ? p.get("to") : DEFAULT_GREETING.to,
      title: p.has("title") ? p.get("title") : DEFAULT_GREETING.title,
      msg: p.has("msg") ? p.get("msg") : DEFAULT_GREETING.msg,
      from: p.has("from") ? p.get("from") : DEFAULT_GREETING.from
    };
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function init() {
    const canvas = document.getElementById("cardCanvas");
    const ctx = canvas.getContext("2d");
    const badge = document.getElementById("loadingBadge");

    ctx.font = `bold ${CHAR_SIZE}px Consolas, "Courier New", monospace`;
    const cellW = Math.max(6, Math.round(ctx.measureText("0").width));
    const cellH = Math.max(1, Math.round(CHAR_SIZE * LINE_HEIGHT));

    let greeting = readQueryGreeting();
    let renderer = null;

    setTimeout(() => {
      renderer = new SceneRenderer(cellW, cellH);
      badge.classList.add("hidden");

      const start = performance.now();
      const frame = (now) => {
        const t = (now - start) * 0.001;
        renderer.drawFrame(ctx, t);
        drawGreeting(ctx, greeting);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }, 20);

    const dialog = document.getElementById("customizeDialog");
    const form = document.getElementById("customizeForm");
    const inTo = document.getElementById("inputTo");
    const inTitle = document.getElementById("inputTitle");
    const inMsg = document.getElementById("inputMsg");
    const inFrom = document.getElementById("inputFrom");

    document.getElementById("customizeBtn").addEventListener("click", () => {
      inTo.value = greeting.to;
      inTitle.value = greeting.title;
      inMsg.value = greeting.msg;
      inFrom.value = greeting.from;
      dialog.showModal();
    });

    document.getElementById("cancelBtn").addEventListener("click", () => dialog.close());

    form.addEventListener("submit", () => {
      greeting = {
        to: inTo.value,
        title: inTitle.value || DEFAULT_GREETING.title,
        msg: inMsg.value,
        from: inFrom.value
      };
      const params = new URLSearchParams();
      if (greeting.to.trim()) params.set("to", greeting.to.trim());
      if (greeting.title.trim() && greeting.title.trim() !== DEFAULT_GREETING.title) {
        params.set("title", greeting.title.trim());
      }
      if (greeting.msg.trim() && greeting.msg.trim() !== DEFAULT_GREETING.msg) {
        params.set("msg", greeting.msg.trim());
      }
      if (greeting.from.trim()) params.set("from", greeting.from.trim());
      const qs = params.toString();
      const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
      showToast("Greeting updated");
    });

    document.getElementById("copyLinkBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Personalized link copied!");
      } catch {
        showToast("Copy the URL from your address bar");
      }
    });

    document.getElementById("downloadBtn").addEventListener("click", () => {
      const slug = greeting.to.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      const link = document.createElement("a");
      link.download = slug ? `happy_new_year_${slug}.png` : "happy_new_year_bouquet.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    });
  }

  window.addEventListener("DOMContentLoaded", init);
})();
