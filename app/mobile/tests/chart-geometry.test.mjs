/** Confere a geometria dos gráficos do Painel: rosca, curva suave, eixo e toque, sem React nem SVG. */
import test from "node:test";
import assert from "node:assert/strict";
import { areaPath, axisTicks, columnCenter, donutArcs, nearestIndex, shareLabel, smoothPath } from "../src/lib/chart-geometry.ts";

test("porcentagens legíveis", () => {
  assert.equal(shareLabel(0, 10), "0%");
  assert.equal(shareLabel(5, 0), "0%");
  assert.equal(shareLabel(1, 200), "<1%");
  assert.equal(shareLabel(1, 4), "25%");
  assert.equal(shareLabel(2, 3), "67%");
});

test("rosca: fatias seguidas com vão e soma igual à circunferência", () => {
  const circumference = 100;
  const arcs = donutArcs([1, 1, 2, 0], circumference, 2);
  assert.deepEqual(arcs.map((arc) => arc.start), [0, 25, 50, 100]);
  assert.deepEqual(arcs.map((arc) => arc.length), [23, 23, 48, 0]);
  const used = arcs.reduce((sum, arc) => sum + arc.length, 0) + 3 * 2;
  assert.equal(used, circumference);
});

test("rosca: uma fatia só vira anel completo e sem dados vira anel vazio", () => {
  assert.deepEqual(donutArcs([0, 5, 0], 80, 3), [{ start: 0, length: 0 }, { start: 0, length: 80 }, { start: 80, length: 0 }]);
  assert.deepEqual(donutArcs([0, 0], 80, 3), [{ start: 0, length: 0 }, { start: 0, length: 0 }]);
  assert.deepEqual(donutArcs([-4, Number.NaN, 2], 40, 2).map((arc) => arc.length), [0, 0, 40]);
});

test("curva suave começa no primeiro ponto, termina no último e usa um trecho por intervalo", () => {
  const path = smoothPath([{ x: 0, y: 10 }, { x: 10, y: 20 }, { x: 20, y: 5 }, { x: 30, y: 5 }]);
  assert.match(path, /^M 0 10 C /);
  assert.equal((path.match(/C /g) ?? []).length, 3);
  assert.match(path, /30 5$/);
  assert.equal(smoothPath([]), "");
  assert.equal(smoothPath([{ x: 3, y: 4 }]), "M 3 4");
});

test("curva suave não ultrapassa os pontos (monótona): trecho plano continua plano", () => {
  const path = smoothPath([{ x: 0, y: 50 }, { x: 10, y: 50 }, { x: 20, y: 10 }]);
  const numbers = path.match(/-?\d+(\.\d+)?/g).map(Number);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  assert.ok(Math.max(...ys) <= 50 && Math.min(...ys) >= 10, `fora do intervalo: ${ys}`);
  const first = /C (\S+) (\S+) (\S+) (\S+) 10 50/.exec(path);
  assert.equal(Number(first[2]), 50);
  assert.equal(Number(first[4]), 50);
});

test("área fecha no eixo base", () => {
  const area = areaPath([{ x: 0, y: 10 }, { x: 10, y: 4 }], 100);
  assert.match(area, /L 10 100 L 0 100 Z$/);
  assert.equal(areaPath([{ x: 0, y: 1 }], 100), "");
});

test("eixo sempre mostra o máximo e usa inteiros", () => {
  assert.deepEqual(axisTicks(0), { ticks: [0, 1, 2], scale: 2 });
  assert.deepEqual(axisTicks(5), { ticks: [0, 3, 6], scale: 6 });
  assert.deepEqual(axisTicks(8), { ticks: [0, 4, 8], scale: 8 });
  assert.deepEqual(axisTicks(Number.NaN), { ticks: [0, 1, 2], scale: 2 });
});

test("toque escolhe a coluna certa, mesmo nas bordas e fora do gráfico", () => {
  assert.equal(nearestIndex(0, 400, 4), 0);
  assert.equal(nearestIndex(99, 400, 4), 0);
  assert.equal(nearestIndex(100, 400, 4), 1);
  assert.equal(nearestIndex(399, 400, 4), 3);
  assert.equal(nearestIndex(900, 400, 4), 3);
  assert.equal(nearestIndex(-30, 400, 4), 0);
  assert.equal(nearestIndex(Number.NaN, 400, 4), 0);
  assert.equal(nearestIndex(50, 0, 4), 0);
  assert.equal(columnCenter(0, 400, 4), 50);
  assert.equal(columnCenter(3, 400, 4), 350);
});
