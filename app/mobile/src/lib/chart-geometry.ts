/**
 * Geometria pura dos gráficos do Painel: arcos da rosca, curva suave entre pontos, escala do eixo e
 * leitura por toque. Sem React nem SVG; consumida pelos gráficos de src/components/dashboard.
 */

export interface Point { x: number; y: number }

const round = (value: number) => Math.round(value * 100) / 100;

/** Porcentagem legível: inteiro, "<1%" para frações pequenas e "0%" para zero. */
export function shareLabel(part: number, total: number): string {
  if (!(total > 0) || !(part > 0)) return "0%";
  const pct = (part / total) * 100;
  return pct < 1 ? "<1%" : `${Math.round(pct)}%`;
}

export interface DonutArc { start: number; length: number }

/**
 * Posição de cada fatia ao longo da circunferência (em unidades da própria circunferência).
 * Entre fatias não vazias fica um vão `gap`; com uma só fatia o anel é completo, sem vão.
 */
export function donutArcs(values: readonly number[], circumference: number, gap: number): DonutArc[] {
  const safe = values.map((value) => (Number.isFinite(value) && value > 0 ? value : 0));
  const total = safe.reduce((sum, value) => sum + value, 0);
  const visible = safe.filter((value) => value > 0).length;
  if (total === 0) return safe.map(() => ({ start: 0, length: 0 }));
  const space = visible > 1 ? gap : 0;
  let cursor = 0;
  return safe.map((value) => {
    const share = (value / total) * circumference;
    const arc = { start: round(cursor), length: value > 0 ? round(Math.max(0.5, share - space)) : 0 };
    cursor += share;
    return arc;
  });
}

/**
 * Curva suave que passa por todos os pontos sem ultrapassá-los (interpolação cúbica monótona):
 * a linha nunca desce abaixo de zero nem cria picos que os dados não têm. Pontos em x crescente.
 */
export function smoothPath(points: readonly Point[]): string {
  const n = points.length;
  if (n === 0) return "";
  const move = `M ${round(points[0].x)} ${round(points[0].y)}`;
  if (n === 1) return move;

  const slope: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x;
    slope.push(dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx);
  }
  const tangent: number[] = new Array<number>(n).fill(0);
  tangent[0] = slope[0];
  tangent[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i += 1) tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  // Fritsch–Carlson: limita as tangentes para a curva continuar monótona em cada trecho.
  for (let i = 0; i < n - 1; i += 1) {
    if (slope[i] === 0) { tangent[i] = 0; tangent[i + 1] = 0; continue; }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const size = a * a + b * b;
    if (size > 9) {
      const scale = 3 / Math.sqrt(size);
      tangent[i] = scale * a * slope[i];
      tangent[i + 1] = scale * b * slope[i];
    }
  }

  const segments: string[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const h = points[i + 1].x - points[i].x;
    const c1 = { x: points[i].x + h / 3, y: points[i].y + (tangent[i] * h) / 3 };
    const c2 = { x: points[i + 1].x - h / 3, y: points[i + 1].y - (tangent[i + 1] * h) / 3 };
    segments.push(`C ${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(points[i + 1].x)} ${round(points[i + 1].y)}`);
  }
  return `${move} ${segments.join(" ")}`;
}

/** Área sob a curva, fechada no eixo base, para o preenchimento em degradê. */
export function areaPath(points: readonly Point[], baselineY: number): string {
  if (points.length < 2) return "";
  const last = points[points.length - 1];
  return `${smoothPath(points)} L ${round(last.x)} ${round(baselineY)} L ${round(points[0].x)} ${round(baselineY)} Z`;
}

/** Eixo vertical com três marcas (0, metade e topo) em números inteiros, nunca com o máximo cortado. */
export function axisTicks(max: number): { ticks: [number, number, number]; scale: number } {
  const safe = Number.isFinite(max) && max > 0 ? Math.ceil(max) : 1;
  const step = Math.ceil(safe / 2);
  return { ticks: [0, step, step * 2], scale: step * 2 };
}

/** Índice da coluna tocada, em `count` colunas iguais numa largura `width`; sempre dentro do intervalo. */
export function nearestIndex(x: number, width: number, count: number): number {
  if (count <= 1 || !(width > 0) || !Number.isFinite(x)) return 0;
  return Math.min(count - 1, Math.max(0, Math.floor((x / width) * count)));
}

/** Centro de cada coluna: onde ficam os pontos do gráfico e a guia da semana escolhida. */
export function columnCenter(index: number, width: number, count: number): number {
  return count > 0 ? ((index + 0.5) * width) / count : 0;
}
