/**
 * Desenha a Vuvu em WebGL a partir das camadas da arte original e redesenha o rosto em vetor.
 * Só mantém requestAnimationFrame enquanto está ativo; consumido por assistant-mascot.tsx.
 */
import head from "../../assets/vuvu/layers/head.webp";
import body from "../../assets/vuvu/layers/body.webp";
import armL from "../../assets/vuvu/layers/armL.webp";
import armR from "../../assets/vuvu/layers/armR.webp";
import shoulders from "../../assets/vuvu/layers/shoulders.webp";
import {
  VUVU_BASE_POSE, VUVU_BOX, VUVU_LAYERS, VUVU_POSE_KEYS, VUVU_RIG_STATES, VUVU_SEGMENTS,
  ease, vuvuEyePoints, vuvuFraming, vuvuRigFrame, vuvuTransforms, withPitch,
  type Box, type Transform, type VuvuLayer, type VuvuPose, type VuvuRigState,
} from "./vuvu-rig";
import { vuvuCanLook, vuvuRigState, type VuvuActivity } from "./vuvu-activity";

const SOURCES: Record<VuvuLayer, string> = { head, body, armL, armR, shoulders };
const BLEND_S = 0.4;
const [FX0, FY0, FX1, FY1] = VUVU_BOX.face;

let images: Promise<Record<VuvuLayer, HTMLImageElement>> | null = null;
function loadImages() {
  images ??= Promise.all(VUVU_LAYERS.map((name) => new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = SOURCES[name];
  }))).then((list) => Object.fromEntries(VUVU_LAYERS.map((name, i) => [name, list[i]])) as Record<VuvuLayer, HTMLImageElement>)
    .catch((error) => { images = null; throw error; });
  return images;
}

interface Mesh { src: Float32Array; data: Float32Array; vb: WebGLBuffer; ib: WebGLBuffer; count: number; n: number; tex: WebGLTexture | null; alpha: number }
interface Gl { gl: WebGLRenderingContext; aP: number; aT: number; uV: WebGLUniformLocation; uA: WebGLUniformLocation }

function createGl(canvas: HTMLCanvasElement): Gl | null {
  let gl: WebGLRenderingContext | null = null;
  try { gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true }); } catch { return null; }
  if (!gl) return null;
  const shader = (type: number, source: string) => { const s = gl!.createShader(type)!; gl!.shaderSource(s, source); gl!.compileShader(s); return s; };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, "attribute vec2 p;attribute vec2 t;uniform vec4 v;varying vec2 u;void main(){u=t;gl_Position=vec4(p*v.xy+v.zw,0.,1.);}"));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D s;uniform float a;void main(){gl_FragColor=texture2D(s,u)*a;}"));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return { gl, aP: gl.getAttribLocation(program, "p"), aT: gl.getAttribLocation(program, "t"), uV: gl.getUniformLocation(program, "v")!, uA: gl.getUniformLocation(program, "a")! };
}

function texture(gl: WebGLRenderingContext, source: TexImageSource, mipmap: boolean) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (mipmap) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return t;
}

/** WebGL 1 só gera mipmap em potência de dois: a camada é copiada para uma tela maior e o UV encolhe. */
function powerOfTwo(image: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = 2 ** Math.ceil(Math.log2(image.width)); c.height = 2 ** Math.ceil(Math.log2(image.height));
  c.getContext("2d")!.drawImage(image, 0, 0);
  return { canvas: c, u: image.width / c.width, v: image.height / c.height };
}

function mesh(g: Gl, [x0, y0, x1, y1]: Box, nx: number, ny: number, uMax: number, vMax: number): Mesh {
  const n = (nx + 1) * (ny + 1), src = new Float32Array(n * 2), data = new Float32Array(n * 4), idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i;
    src[k * 2] = x0 + (x1 - x0) * i / nx; src[k * 2 + 1] = y0 + (y1 - y0) * j / ny;
    data[k * 4 + 2] = uMax * i / nx; data[k * 4 + 3] = vMax * j / ny;
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const vb = g.gl.createBuffer()!, ib = g.gl.createBuffer()!;
  g.gl.bindBuffer(g.gl.ELEMENT_ARRAY_BUFFER, ib);
  g.gl.bufferData(g.gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), g.gl.STATIC_DRAW);
  return { src, data, vb, ib, count: idx.length, n, tex: null, alpha: 1 };
}

const out = [0, 0];
function deform(m: Mesh, xf: Transform) {
  for (let k = 0; k < m.n; k++) { xf(m.src[k * 2], m.src[k * 2 + 1], out); m.data[k * 4] = out[0]; m.data[k * 4 + 1] = out[1]; }
}

function draw(g: Gl, m: Mesh) {
  const gl = g.gl;
  gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(g.aP); gl.vertexAttribPointer(g.aP, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(g.aT); gl.vertexAttribPointer(g.aT, 2, gl.FLOAT, false, 16, 8);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1f(g.uA, m.alpha);
  gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
}

function glow(c: CanvasRenderingContext2D, scale: number, path: Path2D, stroke: boolean, width: number, strength: number, top: number, bottom: number) {
  c.save(); c.lineJoin = "round"; c.lineCap = "round";
  const gradient = c.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, "#d7a6fb"); gradient.addColorStop(1, "#c287f7");
  c.shadowColor = `rgba(140,70,255,${Math.min(1, 0.8 * strength)})`; c.shadowBlur = 18 * scale * strength;
  c.strokeStyle = c.fillStyle = "#8f4fe6";
  if (stroke) { c.lineWidth = width + 4; c.stroke(path); } else { c.lineWidth = 3.5; c.fill(path); c.stroke(path); }
  c.shadowBlur = 0; c.strokeStyle = c.fillStyle = gradient;
  if (stroke) { c.lineWidth = width; c.stroke(path); } else c.fill(path);
  c.strokeStyle = "rgba(244,222,255,0.6)";
  if (stroke) { c.lineWidth = width * 0.3; c.translate(0, -width * 0.18); c.stroke(path); }
  else { c.clip(path); c.lineWidth = 7; c.stroke(path); }
  c.restore();
  if (strength < 0.98) {
    // Brilho fraco escurece o traço em vez de só perder a aura, como uma luz que falha.
    c.save(); c.globalAlpha = Math.min(0.85, (1 - strength) * 1.1); c.strokeStyle = c.fillStyle = "#3a2a4c";
    if (stroke) { c.lineWidth = width + 3; c.lineCap = "round"; c.stroke(path); } else c.fill(path);
    c.restore();
  }
}

function drawFace(c: CanvasRenderingContext2D, scale: number, boost: number, P: VuvuPose, gx: number, gy: number, speech: number) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(scale, 0, 0, scale, -FX0 * scale, -FY0 * scale);
  const bar = new Path2D(); bar.moveTo(573, 238); bar.lineTo(722, 393);
  glow(c, scale, bar, true, 37, P.bar * P.glow, 230, 400);
  const arch = 89 * P.eyeC, thick = 52 * P.eyeT * boost * (0.45 + 0.55 * Math.min(1, Math.abs(P.eyeC)));
  for (const [cx, w, side] of [[469, 166, -1], [772, 160, 1]] as const) {
    const by = 559 + gy - P.eyeY * 40, eye = new Path2D();
    vuvuEyePoints(cx + gx, by, w, arch, thick, P.eyeTilt * side).forEach(([x, y], i) => (i ? eye.lineTo(x, y) : eye.moveTo(x, y)));
    eye.closePath();
    glow(c, scale, eye, false, 0, P.glow, by - 90, by);
  }
  const mouth = new Path2D(), mw = 46 * P.mW, mx = 621 + gx * 0.7, my = 600 + gy * 0.7;
  if (speech > 0.03) {
    // Falando: o sorriso vira uma boca aberta cuja altura acompanha o volume da voz.
    mouth.ellipse(mx, my + 8 + 14 * speech, mw * (0.72 + 0.32 * speech), 4 + 27 * speech, 0, 0, Math.PI * 2);
    glow(c, scale, mouth, false, 0, P.glow, my - 10, my + 60);
    return;
  }
  mouth.moveTo(mx - mw, my); mouth.bezierCurveTo(mx - mw * 0.55, my + 31 * P.mS, mx + mw * 0.55, my + 31 * P.mS, mx + mw, my);
  glow(c, scale, mouth, true, 20 * boost, P.glow, my - 10, my + 40);
}

function radialCanvas(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d")!); return c;
}

export interface VuvuRendererOptions {
  /** Chamado quando WebGL ou as imagens falham; o componente troca por uma imagem estática. */
  onFail: () => void;
}

export class VuvuRenderer {
  private g: Gl;
  private meshes: Partial<Record<VuvuLayer | "face" | "shadow" | "aura1" | "aura2", Mesh>> = {};
  private faceCanvas = document.createElement("canvas");
  private faceKey = "";
  private ready = false;
  private raf = 0;
  private last = 0;
  private time = 0;
  private activity: VuvuActivity = "idle";
  private activityStart = 0;
  private rigState: VuvuRigState = "rest";
  private rigStart = 0;
  private previous: { state: VuvuRigState; start: number; at: number } | null = null;
  private paused = false;
  private tracking = false;
  private pointer: { x: number; y: number } | null = null;
  // Volume da fala (0 a 1) vindo do áudio; `mouth` é o valor suavizado que a boca desenha.
  private mouthTarget = 0;
  private mouth = 0;
  private movingLeft: () => boolean = () => false;
  private look = [0, 0];
  private blinkAt = 1.2 + Math.random() * 2;
  private blinkTwice = false;
  private destroyed = false;
  private dt = 1 / 60;
  private view = { s: 1, cy: 640, css: 1, boost: 1, face: 1 };

  private constructor(private canvas: HTMLCanvasElement, g: Gl, private options: VuvuRendererOptions) {
    this.g = g;
    canvas.addEventListener("webglcontextlost", this.lost);
    loadImages().then((list) => this.build(list)).catch(() => this.fail());
  }

  /** Devolve `null` quando o navegador não oferece WebGL; o chamador mostra a imagem estática. */
  static create(canvas: HTMLCanvasElement, options: VuvuRendererOptions): VuvuRenderer | null {
    const g = createGl(canvas);
    return g ? new VuvuRenderer(canvas, g, options) : null;
  }

  setActivity(activity: VuvuActivity) {
    this.activity = activity;
    this.activityStart = this.time;
    this.wake();
  }
  setMovingLeft(getter: (() => boolean) | undefined) { this.movingLeft = getter ?? (() => false); }
  setTracking(on: boolean) { this.tracking = on; if (!on) this.pointer = null; }
  setPointer(point: { x: number; y: number } | null) { this.pointer = point; }
  /** Abre a boca conforme o volume da voz (0 a 1); 0 volta ao sorriso do estado atual. */
  setMouth(level: number) { this.mouthTarget = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0; }

  /** Pausado (movimento reduzido, aba oculta ou pausa contextual) mostra a pose neutra e para o laço. */
  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) { cancelAnimationFrame(this.raf); this.raf = 0; this.renderStill(); }
    else this.wake();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const frame = vuvuFraming(rect.height, rect.width / rect.height);
    const s = Math.min(this.canvas.width / frame.fw, this.canvas.height / frame.fh);
    this.view = { s, cy: frame.cy, css: s / dpr, boost: Math.min(1.6, Math.max(1, 130 / rect.height)), face: Math.max(0.2, Math.min(1.5, s)) };
    this.faceCanvas.width = Math.ceil((FX1 - FX0) * this.view.face);
    this.faceCanvas.height = Math.ceil((FY1 - FY0) * this.view.face);
    this.faceKey = "";
    if (this.ready && (this.paused || !this.raf)) this.renderStill();
  }

  destroy() {
    cancelAnimationFrame(this.raf); this.raf = 0; this.ready = false;
    if (this.destroyed) return;
    this.destroyed = true;
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    this.g.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  private lost = (event: Event) => { event.preventDefault(); this.fail(); };
  private fail() { this.destroy(); this.options.onFail(); }

  private build(list: Record<VuvuLayer, HTMLImageElement>) {
    if (this.destroyed) return;
    const gl = this.g.gl;
    for (const name of VUVU_LAYERS) {
      const p = powerOfTwo(list[name]), [nx, ny] = VUVU_SEGMENTS[name], m = mesh(this.g, VUVU_BOX[name], nx, ny, p.u, p.v);
      m.tex = texture(gl, p.canvas, true); this.meshes[name] = m;
    }
    this.resize();
    const [fx, fy] = VUVU_SEGMENTS.face;
    this.meshes.face = mesh(this.g, VUVU_BOX.face, fx, fy, 1, 1);
    this.meshes.face.tex = texture(gl, this.faceCanvas, false);
    this.meshes.shadow = mesh(this.g, [0, 0, 1, 1], 1, 1, 1, 1);
    this.meshes.shadow.tex = texture(gl, radialCanvas(128, 32, (g) => {
      const r = g.createRadialGradient(64, 16, 0, 64, 16, 64); r.addColorStop(0, "rgba(20,8,32,0.42)"); r.addColorStop(1, "rgba(20,8,32,0)");
      g.setTransform(1, 0, 0, 0.25, 0, 12); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    }), false);
    const aura = texture(gl, radialCanvas(256, 256, (g) => {
      // Nuvem determinística: a aura é igual em toda visita.
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 46; i++) {
        const a = rnd() * 6.283, rr = 30 + rnd() * 58, x = 128 + Math.cos(a) * rr, y = 128 + Math.sin(a) * rr * 1.05, r0 = 26 + rnd() * 34;
        const r = g.createRadialGradient(x, y, 0, x, y, r0); r.addColorStop(0, `rgba(176,112,255,${0.16 + rnd() * 0.12})`); r.addColorStop(1, "rgba(176,112,255,0)");
        g.fillStyle = r; g.fillRect(0, 0, 256, 256);
      }
      const r = g.createRadialGradient(128, 128, 20, 128, 128, 105); r.addColorStop(0, "rgba(190,140,255,0.45)"); r.addColorStop(1, "rgba(190,140,255,0)");
      g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    }), true);
    this.meshes.aura1 = mesh(this.g, [0, 0, 1, 1], 1, 1, 1, 1); this.meshes.aura1.tex = aura;
    this.meshes.aura2 = mesh(this.g, [0, 0, 1, 1], 1, 1, 1, 1); this.meshes.aura2.tex = aura;
    this.ready = true;
    if (this.paused) this.renderStill(); else this.wake();
  }

  private wake() {
    if (!this.ready || this.paused || this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (!this.ready || this.paused) return;
    this.dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.time += this.dt;
    this.last = now;
    this.render(false);
    this.raf = requestAnimationFrame(this.tick);
  };

  private renderStill() { if (this.ready) this.render(true); }

  private poseAt(still: boolean): VuvuPose {
    if (still) return { ...VUVU_BASE_POSE };
    const elapsedMs = (this.time - this.activityStart) * 1000;
    const state = vuvuRigState(this.activity, elapsedMs, this.movingLeft());
    if (state !== this.rigState) {
      this.previous = { state: this.rigState, start: this.rigStart, at: this.time };
      this.rigState = state; this.rigStart = this.time;
    }
    const current = VUVU_RIG_STATES[this.rigState](this.time - this.rigStart);
    const p = this.previous, w = p ? (this.time - p.at) / BLEND_S : 1;
    if (!p || w >= 1) { this.previous = null; return current; }
    const before = VUVU_RIG_STATES[p.state](this.time - p.start), k = ease(w);
    for (const key of VUVU_POSE_KEYS) current[key] = before[key] + (current[key] - before[key]) * k;
    return current;
  }

  private render(still: boolean) {
    const g = this.g, gl = g.gl, m = this.meshes, P = this.poseAt(still);
    const dt = this.dt;
    // Olhar: só com mouse perto e quando a atividade permite; sem cursor ele volta ao centro.
    let tx = 0, ty = 0;
    const elapsedMs = (this.time - this.activityStart) * 1000;
    if (!still && this.tracking && this.pointer && vuvuCanLook(this.activity, elapsedMs)) {
      const r = this.canvas.getBoundingClientRect(), headY = r.top + r.height / 2 - (728 - this.view.cy) * this.view.css;
      const dx = this.pointer.x - (r.left + r.width / 2), dy = headY - this.pointer.y, d = Math.hypot(dx, dy, 220);
      if (Math.hypot(dx, dy) < 720) { tx = Math.max(-1, Math.min(1, dx / d * 1.5)); ty = Math.max(-1, Math.min(1, dy / d * 1.5)); }
    }
    const follow = still ? 1 : 1 - Math.exp(-dt * 8);
    this.look[0] += (tx - this.look[0]) * follow; this.look[1] += (ty - this.look[1]) * follow;
    const lx = Math.max(-1, Math.min(1, P.lx + this.look[0] * P.look)), ly = Math.max(-1, Math.min(1, P.ly + this.look[1] * P.look));
    if (!still) {
      if (this.time > this.blinkAt + 0.16) { this.blinkAt = this.time + (this.blinkTwice ? 0.22 : 2.2 + Math.random() * 3); this.blinkTwice = !this.blinkTwice && Math.random() < 0.25; }
      const b = (this.time - this.blinkAt) / 0.16, blink = b >= 0 && b < 1 ? Math.sin(Math.PI * b) : 0;
      P.eyeC *= 1 - 0.85 * blink; P.eyeT *= 1 - 0.5 * blink;
    }
    const R = withPitch(vuvuRigFrame(P, lx, [0, 0]), P, ly), xf = vuvuTransforms(R);
    for (const name of [...VUVU_LAYERS, "face"] as const) deform(m[name]!, xf[name]);
    const gx = lx * 26, gy = -ly * 16;
    this.mouth = still ? 0 : this.mouth + (this.mouthTarget - this.mouth) * (1 - Math.exp(-dt * 24));
    if (this.mouth < 0.01) this.mouth = 0;
    const key = [P.eyeC, P.eyeT, P.eyeTilt, P.eyeY, P.mS, P.mW, P.glow, P.bar, gx, gy, this.view.face, this.mouth].map((v) => v.toFixed(3)).join();
    if (key !== this.faceKey) {
      this.faceKey = key;
      const c = this.faceCanvas.getContext("2d");
      if (c) drawFace(c, this.view.face, this.view.boost, P, gx, gy, this.mouth);
      gl.bindTexture(gl.TEXTURE_2D, m.face!.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.faceCanvas);
    }
    const air = Math.max(0, R.gy), ss = 1 / (1 + air / 260);
    m.shadow!.alpha = ss;
    deform(m.shadow!, (sx, sy, o) => { o[0] = (sx - 0.5) * 560 * ss + R.gx * 0.6; o[1] = (sy - 0.5) * -70 * ss - 4; });
    if (P.aura > 0.01) {
      const pulse = 1 + 0.04 * Math.sin(this.time * 6.5), cx = R.gx, cy = R.gy + 560 * P.sq;
      ([[m.aura1!, this.time * 0.35, 1], [m.aura2!, -this.time * 0.5 + 1.7, 0.93]] as const).forEach(([mm, rot, sc]) => {
        const c = Math.cos(rot), s = Math.sin(rot), size = 1180 * pulse * sc;
        mm.alpha = P.aura * (0.85 + 0.15 * Math.sin(this.time * 4 + sc * 5));
        deform(mm, (sx, sy, o) => { const x = (sx - 0.5) * size, y = (0.5 - sy) * size * 1.05; o[0] = cx + x * c - y * s; o[1] = cy + x * s + y * c; });
      });
    }
    const W = this.canvas.width, H = this.canvas.height, v = this.view;
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(g.uV, 2 * v.s / W, 2 * v.s / H, 0, -v.cy * 2 * v.s / H);
    if (P.aura > 0.01) { draw(g, m.aura1!); draw(g, m.aura2!); }
    draw(g, m.shadow!);
    for (const name of ["body", "shoulders", "head", "face", "armL", "armR"] as const) draw(g, m[name]!);
  }
}
