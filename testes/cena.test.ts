import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abertura, CHEGA, DECOLA, espera, fimDasFrases, lancamentos, letra, ROLOU, voar } from '../src/lib/cena.ts';
import type { Pose } from '../src/lib/moeda.ts';

const PALCO = { x: 600, chao: 400, raio: 120 };
const FINAL = { x: 380, raio: 70 };
const VOLTA = Math.PI * 2;
const QUADRO = 1 / 240;

/** Percorre a cena e confere que nada pula de um quadro para o outro nem afunda no chão. */
function conferir(cena: (t: number) => Pose, ate: number) {
  let antes = cena(0);
  for (let t = QUADRO; t < ate; t += QUADRO) {
    const p = cena(t);
    const onde = `aos ${t.toFixed(3)} s`;
    for (const v of [p.x, p.y, p.raio, p.forma, p.giroX, p.giroY, p.giroZ, p.estica]) assert.ok(Number.isFinite(v), onde);
    assert.ok(Math.hypot(p.x - antes.x, p.y - antes.y) < 14, `a moeda saltou ${onde}`);
    assert.ok(Math.abs(p.raio - antes.raio) < 4, `o tamanho saltou ${onde}`);
    assert.ok(Math.abs(p.giroX - antes.giroX) < 0.2 && Math.abs(p.giroY - antes.giroY) < 0.2 && Math.abs(p.giroZ - antes.giroZ) < 0.2, `o giro saltou ${onde}`);
    assert.ok(p.y + p.raio * p.estica <= p.chao + 0.5, `a moeda afundou no chão ${onde}`);
    antes = p;
  }
}

test('abertura: contínua, e o logo termina parado com o símbolo de pé', () => {
  conferir((t) => abertura(t, PALCO, FINAL), CHEGA);
  const p = abertura(DECOLA, PALCO, FINAL);
  assert.deepEqual([p.x, p.raio, p.forma], [FINAL.x, FINAL.raio, 1]);
  assert.ok(Math.abs(Math.sin(p.giroX)) < 0.01 && Math.cos(p.giroX) > 0.99, 'de frente, mostrando o símbolo');
  assert.ok(Math.abs(Math.sin(p.giroZ * 2)) < 1e-9, 'rolou quartos de volta inteiros');
  assert.ok([0, 1, 2, 3, 4].every((i) => letra(ROLOU + 0.25, i) > 0.99 && letra(2, i) === 0));
});

test('entrada: contínua por quantos lançamentos precisar, e a última frase cai com o símbolo para cima', () => {
  conferir((t) => lancamentos(t, PALCO), 12);
  const p = lancamentos(fimDasFrases(3), PALCO);
  assert.ok(Math.cos(p.giroX) > 0.95);
});

test('voo: sai da pose em que a moeda está e pousa do tamanho exato do logo', () => {
  const alvo = { x: 40, y: 42, lado: 40 };
  for (const inicio of [0.3, 0.7, 1.1, 2, fimDasFrases(3)]) {
    const p = lancamentos(inicio, PALCO);
    const [saida, chegada] = [voar(p, alvo, 0, 1), voar(p, alvo, 1, 1)];
    assert.deepEqual([saida.x, saida.y, saida.raio, saida.giroX], [p.x, p.y, p.raio, p.giroX]);
    assert.ok(Math.abs(chegada.raio * 2 - alvo.lado) < 1e-9 && chegada.x === alvo.x && Math.abs(chegada.y - alvo.y) < 1e-9);
    assert.ok(Math.abs(chegada.giroX / VOLTA - Math.round(chegada.giroX / VOLTA)) < 1e-9 && chegada.alfa === 0);
  }
  // A entrada do dia a dia sai no meio de um pião: a moeda completa a volta pelo lado mais curto e pousa de frente.
  for (const inicio of [0.5, 0.75, 1.6, 2.2]) {
    const p = espera(inicio, PALCO);
    const chegada = voar(p, alvo, 1, 1);
    assert.ok(Math.abs(Math.sin(chegada.giroY)) < 1e-9 && Math.cos(chegada.giroY) > 0.99 && Math.abs(chegada.giroY - p.giroY) <= Math.PI + 1e-9);
  }
});

test('espera: o ciclo recomeça sem emenda', () => {
  // O pião dá uma volta inteira por ciclo, então entre um ciclo e outro o giro volta a zero sem mudar a imagem.
  conferir((t) => { const p = espera(t, PALCO); return { ...p, giroY: p.giroY + VOLTA * Math.floor(t / 1.15) }; }, 6);
});
