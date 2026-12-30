import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nomes, textos } from '../src/lib/idioma/dicionario.ts';
import { mesmoNome, textosDe } from '../src/lib/idioma/index.ts';
import { interpretar } from '../src/lib/interpretar.ts';
import { lerPeriodo, periodoAnterior } from '../src/lib/periodo.ts';

const HOJE = '2026-12-30';

test('as traduções trocam exatamente os mesmos pedaços do português', () => {
  const pedacos = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
  for (const [pt, [es, en]] of Object.entries(textos)) {
    assert.ok(es && en, pt);
    assert.equal(pedacos(es), pedacos(pt), pt);
    assert.equal(pedacos(en), pedacos(pt), pt);
  }
});

test('textos, valores e datas em cada idioma', () => {
  const [pt, es, en] = [textosDe('pt'), textosDe('es'), textosDe('en')];
  assert.equal(pt.t('Restam {valor}', { valor: 'R$ 1,00' }), 'Restam R$ 1,00');
  assert.equal(es.t('Restam {valor}', { valor: 'R$ 1,00' }), 'Quedan R$ 1,00');
  assert.equal(en.t('Restam {valor}', { valor: 'R$ 1.00' }), 'R$ 1.00 left');
  assert.deepEqual([pt, es, en].map((x) => x.formatarNumero(123456)), ['1.234,56', '1.234,56', '1,234.56']);
  assert.deepEqual([pt, es, en].map((x) => x.diaPorExtenso('2026-12-01', HOJE)), ['1º de dezembro', '1 de diciembre', '1 December']);
  assert.deepEqual([pt, es, en].map((x) => x.distancia('2026-12-27', HOJE)), ['há 3 dias', 'hace 3 días', '3 days ago']);
});

test('nomes criados pelo Money são traduzidos; os da pessoa, não', () => {
  assert.equal(textosDe('en').dado('Mercado'), 'Groceries');
  assert.equal(textosDe('en').dado('Mercado do bairro'), 'Mercado do bairro');
  assert.equal(mesmoNome('Mercado', 'Groceries'), true);
  assert.equal(mesmoNome('Mercado', 'Feira'), false);
  assert.ok(Object.values(nomes).every((n) => n.length === 2));
});

test('lançamento em uma linha também em espanhol e inglês', () => {
  const ctx = { hoje: HOJE, contas: [{ id: 1, nome: 'Conta' }], cartoes: [{ id: 7, nome: 'Visa' }], categorias: [{ id: 10, nome: 'Mercado', tipo: 'saida' as const }], historico: {} };
  const ler = (linha: string) => {
    const { tipo, descricao, valor, data, parcelas, cartaoId, categoriaId } = interpretar(linha, ctx);
    return [tipo, descricao, valor, data, parcelas, cartaoId, categoriaId];
  };
  assert.deepEqual(ler('supermercado 52,90 ayer'), ['saida', 'Supermercado', 5290, '2026-12-29', null, null, 10]);
  assert.deepEqual(ler('groceries 52.90 yesterday'), ['saida', 'Groceries', 5290, '2026-12-29', null, null, 10]);
  assert.deepEqual(ler('zapatillas 3x de 120 con tarjeta'), ['saida', 'Zapatillas', 36000, null, 3, 7, null]);
  assert.deepEqual(ler('shoes 3x 120 on card'), ['saida', 'Shoes', 36000, null, 3, 7, null]);
  assert.deepEqual(ler('cobré 300 día 10'), ['entrada', '', 30000, '2026-12-10', null, null, null]);
  assert.deepEqual(ler('received 300 day 10'), ['entrada', '', 30000, '2026-12-10', null, null, null]);
});

test('período: atalhos, datas do calendário e comparação', () => {
  assert.deepEqual(lerPeriodo({}, HOJE), { de: '2026-12-01', ate: HOJE, dias: 30 });
  assert.deepEqual(lerPeriodo({ dias: '7' }, HOJE), { de: '2026-12-24', ate: HOJE, dias: 7 });
  assert.deepEqual(lerPeriodo({ dias: '12' }, HOJE), { de: '2026-12-01', ate: HOJE, dias: 30 });
  assert.deepEqual(lerPeriodo({ de: '2026-12-10', ate: '2026-11-05' }, HOJE), { de: '2026-11-05', ate: '2026-12-10', dias: null });
  assert.equal(lerPeriodo({ de: '2026-13-10', ate: '2026-11-05' }, HOJE).dias, 30);
  assert.equal(lerPeriodo({ de: '1990-01-01', ate: HOJE }, HOJE).de, '2021-12-26');
  assert.deepEqual(periodoAnterior({ de: '2026-12-24', ate: HOJE, dias: 7 }, HOJE), { de: '2026-12-17', ate: '2026-12-23', tamanho: 7 });
  // Período que ainda não acabou: compara só com o mesmo trecho do anterior.
  assert.deepEqual(periodoAnterior({ de: '2026-12-26', ate: '2027-01-04', dias: null }, HOJE), { de: '2026-12-16', ate: '2026-12-20', tamanho: 10 });
});
