/**
 * Descreve o esqueleto 2D da Vuvu: camadas recortadas da arte original, poses por estado e o desenho do rosto.
 * Funções puras, sem DOM nem WebGL; consumido por vuvu-renderer.ts e pelos testes.
 */

/** Coordenadas em pixels da arte original (1254 × 1254). Caixa = [x0, y0, x1, y1]. */
export type Box = readonly [number, number, number, number];
export const VUVU_LAYERS = ["body", "shoulders", "armL", "armR", "head"] as const;
export type VuvuLayer = (typeof VUVU_LAYERS)[number];
export const VUVU_BOX: Record<VuvuLayer | "face", Box> = {
  head: [200, 30, 1000, 770],
  body: [240, 560, 980, 1215],
  armL: [250, 735, 430, 1000],
  armR: [780, 735, 960, 1000],
  shoulders: [250, 735, 960, 840],
  face: [340, 180, 900, 680],
};
/** Densidade da malha de cada camada; braços giram inteiros, então só precisam dos cantos. */
export const VUVU_SEGMENTS: Record<VuvuLayer | "face", readonly [number, number]> = {
  body: [20, 20], shoulders: [24, 4], armL: [4, 4], armR: [4, 4], head: [44, 40], face: [28, 26],
};

const BOTTOM = 1198, MIDX = 608, NECKY = 745;
const HEAD_CENTER = [603, 470] as const, HEAD_RADIUS = [372, 285] as const;
const EARS = [{ base: [432, 236], tip: [352, 58], side: -1 }, { base: [858, 292], tip: [948, 210], side: 1 }] as const;
const ARMS = [[392, 826], [816, 826]] as const;
/** Converte as unidades das poses (≈ raio da cabeça) em pixels da arte. */
const UNIT = 300;

export interface VuvuPose {
  y: number; x: number; rz: number; sq: number; yaw: number; pitch: number; hz: number; byaw: number;
  aL: number; aR: number; eL: number; eR: number;
  eyeC: number; eyeT: number; eyeTilt: number; eyeY: number; mS: number; mW: number;
  glow: number; bar: number; look: number; lx: number; ly: number; aura: number;
}
export const VUVU_BASE_POSE: Readonly<VuvuPose> = {
  y: 0, x: 0, rz: 0, sq: 1, yaw: 0, pitch: 0, hz: 0, byaw: 0, aL: 0, aR: 0, eL: 0, eR: 0,
  eyeC: 1, eyeT: 1, eyeTilt: 0, eyeY: 0, mS: 1, mW: 1, glow: 1, bar: 1, look: 1, lx: 0, ly: 0, aura: 0,
};
export const VUVU_POSE_KEYS = Object.keys(VUVU_BASE_POSE) as (keyof VuvuPose)[];

const { sin, abs } = Math;
export const ease = (k: number) => k * k * (3 - 2 * k);
const pose = (over: Partial<VuvuPose>): VuvuPose => ({ ...VUVU_BASE_POSE, ...over });

function walk(t: number, direction: number): VuvuPose {
  const w = sin(t * 7);
  return pose({ yaw: 0.75 * direction, byaw: 0.6 * direction, rz: -0.07 * direction, y: 0.14 * abs(w), sq: 1 + 0.03 * (abs(w) - 0.4),
    aL: 0.25 + 0.3 * w, aR: 0.25 - 0.3 * w, hz: 0.05 * w, eL: 0.08 * sin(t * 14), eR: 0.08 * sin(t * 14 + 1), look: 0.15, eyeC: 1.05 });
}

/** Poses contínuas por estado do esqueleto, em função do tempo (s) desde que o estado começou. */
export const VUVU_RIG_STATES = {
  // Repouso: respira de leve, sem flutuar nem passear (decisão de 2026-11-27).
  rest: (t: number) => pose({ sq: 1 + 0.012 * sin(t * 1.9), aL: 0.03 * sin(t * 1.9 + 0.4), aR: 0.03 * sin(t * 1.9 + 0.9) }),
  thinking: (t: number) => pose({ y: 0.04 * sin(t * 2.4), sq: 1 + 0.012 * sin(t * 2.4), rz: -0.03, hz: 0.12 + 0.03 * sin(t * 1.3), pitch: -0.3 + 0.05 * sin(t * 2.6),
    aR: -2.35 + 0.07 * sin(t * 3), aL: 0.05, eyeC: 0.14, eyeT: 0.75, eyeY: 0.2, mS: 0.3, mW: 0.75,
    bar: 1 + 0.6 * (0.5 + 0.5 * sin(t * 5)), look: 0.3, lx: 0.35 }),
  waiting: (t: number) => pose({ rz: 0.06 * sin(t * 1.6), x: 0.05 * sin(t * 1.6), y: 0.05 * abs(sin(t * 3.2)), hz: -0.07 * sin(t * 1.6),
    aL: 0.22 + 0.12 * sin(t * 3.2), aR: 0.22 + 0.12 * sin(t * 3.2 + 1), look: 0.4, lx: 0.8 * sin(t * 0.7), ly: 0.1, eyeC: 0.95, mS: 0.8 }),
  review: (t: number) => {
    const p = (t * 0.55) % 1, sweep = p < 0.8 ? -0.35 + 0.7 * ease(p / 0.8) : 0.35 - 0.7 * ease((p - 0.8) / 0.2);
    return pose({ pitch: 0.35, yaw: sweep, hz: 0.04, y: 0.02 * sin(t * 2), aL: -0.7, aR: -0.7, eyeC: 0.1, eyeT: 0.8,
      mS: 0.25, mW: 0.65, bar: 1.1 + 0.2 * sin(t * 3), look: 0.1, lx: sweep * 0.6, ly: -0.6 });
  },
  waving: (t: number) => pose({ rz: -0.05, hz: -0.1 + 0.04 * sin(t * 4.5), yaw: -0.15, y: 0.04 * sin(t * 2.2), aL: 2.25 + 0.38 * sin(t * 9),
    aR: 0.1, eyeC: 1.1, eyeT: 1.05, mS: 1.35, mW: 1.15, glow: 1.08, eL: 0.07 * sin(t * 9) }),
  jumping: (t: number) => {
    const p = t % 1.4, P = pose({ eyeC: 1.1, mS: 1.3 });
    if (p < 0.2) { const k = p / 0.2; P.sq = 1 - 0.08 * ease(k); P.aL = P.aR = -0.15 * k; P.eL = P.eR = 0.1 * k; }
    else if (p < 0.75) {
      const k = (p - 0.2) / 0.55;
      P.y = 0.95 * 4 * k * (1 - k); P.sq = 1 + 0.07 * Math.max(0, 1 - 2 * k) + 0.03 * Math.max(0, 2 * k - 1);
      P.aL = P.aR = 1.3 * sin(Math.PI * k); P.pitch = -0.2 * sin(Math.PI * k); P.eL = P.eR = -0.12 * sin(Math.PI * k); P.mS = 1.6; P.glow = 1.15;
    } else if (p < 0.95) { const k = (p - 0.75) / 0.2; P.sq = 1 - 0.09 * sin(Math.PI * k); P.eL = P.eR = 0.12 * sin(Math.PI * k); }
    else { const k = p - 0.95; P.sq = 1 + 0.03 * sin(k * 16) * Math.exp(-k * 6); }
    return P;
  },
  failed: (t: number) => {
    const shiver = Math.exp(-3 * t) * sin(t * 28) * 0.06, flicker = 0.08 * sin(t * 7) * sin(t * 3.1);
    return pose({ rz: shiver, y: -0.04 + 0.015 * sin(t * 1.2), sq: 0.965 + 0.02 * sin(t * 1.2), pitch: 0.32, hz: 0.08,
      eL: 0.16, eR: 0.16, aL: -0.12, aR: -0.12, eyeC: -0.65, eyeT: 0.8, eyeTilt: 0.22, eyeY: -0.3, mS: -0.75, mW: 0.8,
      glow: 0.6 + flicker, bar: 0.5 + flicker * 2, look: 0.15 });
  },
  "six-seven": (t: number) => {
    const phase = t * 2 * Math.PI / 0.96, swing = sin(phase), beat = abs(sin(phase));
    return pose({ aL: 1.35 + 0.5 * swing, aR: 1.35 - 0.5 * swing, rz: -0.05 * swing, x: 0.03 * swing, y: 0.035 * beat, sq: 1 + 0.02 * beat,
      hz: 0.07 * swing, yaw: 0.12 * swing, eL: 0.08 * sin(phase * 2), eR: -0.08 * sin(phase * 2), eyeC: 1.1, mS: 1.25, mW: 1.05,
      glow: 1.1, bar: 1.1 + 0.3 * beat, look: 0.25, aura: 1 });
  },
  // Chamada de voz: atenta enquanto escuta e animada enquanto fala (a boca vem do volume do áudio).
  listening: (t: number) => pose({ rz: 0.035 * sin(t * 1.3), hz: 0.07 + 0.02 * sin(t * 0.9), y: 0.015 * sin(t * 2.1), sq: 1 + 0.012 * sin(t * 1.9),
    aL: 0.05 + 0.03 * sin(t * 1.9 + 0.4), aR: 0.05 + 0.03 * sin(t * 1.9 + 0.9), eyeC: 1.08, eyeT: 1.03, look: 0.3, eL: 0.04 * sin(t * 2.6), eR: -0.04 * sin(t * 2.6), bar: 1.05 }),
  speaking: (t: number) => pose({ y: 0.03 * abs(sin(t * 5.2)), sq: 1 + 0.014 * sin(t * 5.2), rz: 0.03 * sin(t * 2.3), hz: 0.05 * sin(t * 3.1), yaw: 0.07 * sin(t * 1.7),
    aL: 0.14 + 0.1 * sin(t * 4.2), aR: 0.14 + 0.1 * sin(t * 4.2 + 1.3), eL: 0.06 * sin(t * 7), eR: 0.06 * sin(t * 7 + 1), eyeC: 1.12, eyeT: 1.05, mW: 1.1, glow: 1.06, look: 0.2 }),
  "walk-left": (t: number) => walk(t, -1),
  "walk-right": (t: number) => walk(t, 1),
} satisfies Record<string, (t: number) => VuvuPose>;
export type VuvuRigState = keyof typeof VUVU_RIG_STATES;

/** Valores derivados da pose a cada quadro, lidos pelas funções de deformação. */
export interface VuvuRigFrame {
  gx: number; gy: number; gc: number; gs: number; sq: number; sqx: number; byaw: number;
  hsx: number; hsy: number; hc: number; hs: number; hpy: number; yaw: number; pitch: number;
  earL: number; earR: number; aL: number; aR: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function vuvuRigFrame(P: VuvuPose, lookX: number, earTwitch: [number, number]): VuvuRigFrame {
  const headSquash = 1 + (P.sq - 1) * 0.3;
  return {
    gx: P.x * UNIT, gy: P.y * UNIT, gc: Math.cos(P.rz), gs: Math.sin(P.rz), sq: P.sq, sqx: 1 / Math.sqrt(P.sq), byaw: P.byaw + lookX * 0.12,
    hsx: 1 / Math.sqrt(headSquash), hsy: headSquash, hc: Math.cos(P.hz), hs: Math.sin(P.hz), hpy: (BOTTOM - NECKY) * P.sq,
    yaw: clamp(P.yaw + lookX * 0.55, -0.85, 0.85), pitch: 0, earL: P.eL + earTwitch[0], earR: P.eR + earTwitch[1], aL: P.aL, aR: P.aR,
  };
}

export type Transform = (sx: number, sy: number, out: number[]) => void;

/**
 * Funções que levam um ponto da arte (pixels, y para baixo) ao mundo (pixels, y para cima, origem no pé).
 * A cabeça "vira" com deslocamento rígido mais uma deformação curta; deformação forte esticava a pelúcia.
 */
export function vuvuTransforms(R: VuvuRigFrame): Record<VuvuLayer | "face", Transform> {
  const tmp = [0, 0];
  const world = (x: number, y: number, o: number[]) => { o[0] = x * R.gc - y * R.gs + R.gx; o[1] = x * R.gs + y * R.gc + R.gy; };
  const bodyLocal = (lx: number, ly: number, o: number[]) => {
    const nx = lx / 267, ny = (ly - 267) / 267, w = Math.max(0, 1 - nx * nx - ny * ny);
    o[0] = (lx + R.byaw * (14 + 0.13 * 267 * w)) * R.sqx; o[1] = ly * R.sq;
  };
  const head: Transform = (sx, sy, o) => {
    for (const ear of EARS) {
      const ax = ear.tip[0] - ear.base[0], ay = ear.tip[1] - ear.base[1], L2 = ax * ax + ay * ay, dx = sx - ear.base[0], dy = sy - ear.base[1];
      const t = ((dx * ax + dy * ay) / L2 + 0.4) / 1.4;
      if (t <= 0) continue;
      const perp = Math.abs(dx * ay - dy * ax) / Math.sqrt(L2), lateral = clamp(1 - (perp - 90) / 170, 0, 1);
      const tt = Math.min(1, t * 0.9), w = ease(tt) * lateral * lateral;
      if (!w) continue;
      const angle = (ear.side < 0 ? -R.earL : R.earR) * w, c = Math.cos(angle), s = Math.sin(angle);
      sx = ear.base[0] + dx * c - dy * s; sy = ear.base[1] + dx * s + dy * c;
    }
    const nx = (sx - HEAD_CENTER[0]) / HEAD_RADIUS[0], ny = (sy - HEAD_CENTER[1]) / HEAD_RADIUS[1], r2 = nx * nx + ny * ny;
    const w = r2 < 1 ? 1 - r2 : -0.18 * Math.min(1, r2 - 1);
    sx += R.yaw * (40 + 0.14 * HEAD_RADIUS[0] * w); sy += R.pitch * (26 + 0.13 * HEAD_RADIUS[1] * w);
    const lx = (sx - MIDX) * R.hsx, ly = (NECKY - sy) * R.hsy;
    world(lx * R.hc - ly * R.hs, lx * R.hs + ly * R.hc + R.hpy, o);
  };
  const body: Transform = (sx, sy, o) => { bodyLocal(sx - MIDX, BOTTOM - sy, tmp); world(tmp[0], tmp[1], o); };
  const arm = (i: 0 | 1): Transform => (sx, sy, o) => {
    const [px, py] = ARMS[i], dx = sx - px, dy = py - sy, angle = i ? R.aR : -R.aL, c = Math.cos(angle), s = Math.sin(angle);
    bodyLocal(px - MIDX, BOTTOM - py, tmp);
    world(tmp[0] + (dx * c - dy * s) * R.sqx, tmp[1] + (dx * s + dy * c) * R.sq, o);
  };
  return { head, face: head, body, shoulders: body, armL: arm(0), armR: arm(1) };
}

/** Aplica a inclinação da cabeça (pitch) depois de vuvuRigFrame, porque depende também do olhar vertical. */
export function withPitch(R: VuvuRigFrame, P: VuvuPose, lookY: number): VuvuRigFrame {
  R.pitch = clamp(P.pitch - lookY * 0.35, -0.7, 0.7);
  return R;
}

/** Contorno de um olho em lua crescente: faixa de espessura afinando nas pontas ao redor de um arco elíptico. */
export function vuvuEyePoints(cx: number, by: number, w: number, arch: number, thick: number, tilt: number): [number, number][] {
  const N = 44, sg = clamp(arch / 20, -1, 1), rx = w * 0.485, ry = arch - thick * 0.5 * sg, up: [number, number][] = [], down: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const a = Math.PI * i / N, x = cx - rx * Math.cos(a), y = by - ry * Math.sin(a);
    const dx = rx * Math.sin(a), dy = -ry * Math.cos(a), l = Math.hypot(dx, dy) || 1;
    let nx = dy / l, ny = -dx / l;
    if (ry < 0) { nx = -nx; ny = -ny; }
    const h = thick * 0.5 * Math.pow(Math.sin(a), 0.8);
    up.push([x - nx * h, y - ny * h]); down.push([x + nx * h, y + ny * h]);
  }
  const ox = cx, oy = by - arch * 0.5, c = Math.cos(tilt), s = Math.sin(tilt);
  return up.concat(down.reverse()).map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]);
}

/** Enquadramento: a área desenhada inclui folga para pulos; telas pequenas aproximam a câmera. */
export function vuvuFraming(cssHeight: number, aspect: number) {
  const small = cssHeight < 140;
  const fh = small ? 1300 : 1550, fw = Math.max(small ? 900 : 1000, fh * aspect), cy = small ? 600 : 640;
  return { fw, fh, cy, small };
}
