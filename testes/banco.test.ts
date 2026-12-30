import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const pasta = mkdtempSync(path.join(tmpdir(), 'money-'));
process.env.MONEY_DB = path.join(pasta, 'teste.db');
const { banco, rodar, todos, um } = await import('../src/banco/conexao.ts');
const c = await import('../src/banco/consultas.ts');
const l = await import('../src/banco/lancar.ts');
const u = await import('../src/banco/usuarios.ts');
after(() => { banco().close(); rmSync(pasta, { recursive: true, force: true }); });

const HOJE = '2026-12-15';
let n = 0;
function pessoa() {
  const id = u.criarUsuario('Teste', `t${++n}@x.com`, 'aa:bb');
  const conta = um<{ id: number }>('SELECT id FROM contas WHERE usuario_id = ?', id)!.id;
  const cartao = rodar("INSERT INTO cartoes (usuario_id, nome, limite, dia_fechamento, dia_vencimento, cor) VALUES (?, 'Cartão', 100000, 20, 27, '#000')", id).id;
  const mercado = um<{ id: number }>("SELECT id FROM categorias WHERE usuario_id = ? AND nome = 'Mercado'", id)!.id;
  return { id, conta, cartao, mercado };
}
const base = { descricao: 'x', categoriaId: null, pago: true };

test('senha e sessão', async () => {
  const guardada = await u.embaralharSenha('segredo123');
  assert.equal(await u.senhaConfere('segredo123', guardada), true);
  assert.equal(await u.senhaConfere('segredo124', guardada), false);
  const p = pessoa();
  const token = u.abrirSessao(p.id);
  assert.equal(u.usuarioDaSessao(token)?.id, p.id);
  assert.equal(um<{ n: number }>('SELECT COUNT(*) n FROM sessoes WHERE token = ?', token)!.n, 0);
  u.fecharSessao(token);
  assert.equal(u.usuarioDaSessao(token), undefined);
});

test('saldo, pendências, cartão e previsão batem', () => {
  const p = pessoa();
  rodar('UPDATE contas SET saldo_inicial = 100000 WHERE id = ?', p.conta);
  l.inserir(p.id, { ...base, tipo: 'entrada', valor: 50000, data: '2026-12-05', origem: { conta: p.conta } }, HOJE);
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 20000, data: '2026-12-06', origem: { conta: p.conta } }, HOJE);
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 7000, data: '2026-12-20', pago: false, origem: { conta: p.conta } }, HOJE);
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 30000, data: '2026-12-10', origem: { cartao: p.cartao } }, HOJE);
  assert.equal(c.contas(p.id, HOJE)[0].saldo, 130000);
  assert.equal(c.contas(p.id, '2026-12-05')[0].saldo, 150000);
  assert.deepEqual(c.resumo(p.id, '2026-12-01', '2026-12-31', HOJE), { entradas: 50000, saidas: 50000, aReceber: 0, aPagar: 7000 });
  assert.deepEqual(c.previsao(p.id, '2026-12-31', HOJE), { saldo: 130000, aReceber: 0, aPagar: 37000, previsto: 93000 });

  // Pagar a fatura tira da conta sem virar gasto de novo.
  rodar("INSERT INTO lancamentos (usuario_id, tipo, descricao, valor, data, pago_em, conta_id, cartao_id, fatura) VALUES (?, 'fatura', 'f', 30000, ?, ?, ?, ?, '2026-12')", p.id, HOJE, HOJE, p.conta, p.cartao);
  assert.equal(c.contas(p.id, HOJE)[0].saldo, 100000);
  assert.equal(c.resumo(p.id, '2026-12-01', '2026-12-31', HOJE).saidas, 50000);
  assert.equal(c.previsao(p.id, '2026-12-31', HOJE).previsto, 93000);
  assert.equal(c.cartoes(p.id, HOJE)[0].usado, 0);
  assert.equal(c.faturas(p.id, HOJE)[0].resta, 0);
});

test('transferência não é gasto nem entrada, e respeita conta fora da soma', () => {
  const p = pessoa();
  const invest = rodar("INSERT INTO contas (usuario_id, nome, tipo, cor, somar) VALUES (?, 'Corretora', 'investimento', '#000', 0)", p.id).id;
  const transferir = (pago: string | null) => rodar("INSERT INTO lancamentos (usuario_id, tipo, descricao, valor, data, pago_em, conta_id, conta_destino_id) VALUES (?, 'transferencia', 't', 1000, '2026-12-20', ?, ?, ?)", p.id, pago, p.conta, invest);
  transferir(HOJE);
  transferir(null);
  assert.deepEqual(c.contas(p.id, HOJE).map((x) => x.saldo), [-1000, 1000]);
  assert.equal(c.saldoTotal(c.contas(p.id, HOJE)), -1000);
  assert.equal(c.previsao(p.id, '2026-12-31', HOJE).previsto, -2000);
  assert.equal(c.resumo(p.id, '2026-12-01', '2026-12-31', HOJE).saidas, 0);
});

test('parcelas no cartão caem em faturas seguidas e consomem o limite inteiro', () => {
  const p = pessoa();
  l.inserirParcelado(p.id, { ...base, tipo: 'saida', valor: 10000, data: '2026-12-31', origem: { cartao: p.cartao } }, 3, HOJE);
  assert.deepEqual(c.faturas(p.id, HOJE).map((f) => [f.fatura, f.total]), [['2027-01', 3334], ['2027-02', 3333], ['2027-03', 3333]]);
  assert.equal(c.cartoes(p.id, HOJE)[0].usado, 10000);
});

test('estorno no cartão abate do gasto e da fatura', () => {
  const p = pessoa();
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 9000, data: '2026-12-02', origem: { cartao: p.cartao }, categoriaId: p.mercado }, HOJE);
  l.inserir(p.id, { ...base, tipo: 'entrada', valor: 4000, data: '2026-12-03', origem: { cartao: p.cartao }, categoriaId: p.mercado }, HOJE);
  assert.deepEqual(c.resumo(p.id, '2026-12-01', '2026-12-31', HOJE), { entradas: 0, saidas: 5000, aReceber: 0, aPagar: 0 });
  assert.equal(c.porCategoria(p.id, '2026-12-01', '2026-12-31', HOJE)[0].total, 5000);
  assert.equal(c.faturas(p.id, HOJE)[0].total, 5000);
});

test('recorrência: não repete, edita só o futuro, pausa e apaga guardando o histórico', () => {
  const p = pessoa();
  const dados = { tipo: 'saida' as const, descricao: 'Aluguel', valor: 1000, categoriaId: null, origem: { conta: p.conta }, frequencia: 'mensal' as const, inicio: '2026-11-10', fim: null };
  l.criarRecorrencia(p.id, dados, HOJE, true);
  const linhas = () => todos<{ data: string; valor: number; pago_em: string | null }>('SELECT data, valor, pago_em FROM lancamentos WHERE usuario_id = ? ORDER BY data', p.id);
  const id = c.recorrencias(p.id, HOJE)[0].id;
  assert.equal(linhas().length, 14);
  assert.deepEqual(linhas().slice(0, 3).map((x) => x.pago_em), ['2026-11-10', '2026-12-10', null]);
  l.lancarRecorrencias(p.id, HOJE);
  assert.equal(linhas().length, 14);
  l.lancarRecorrencias(p.id, '2027-01-02');
  assert.equal(linhas().length, 15);

  rodar("UPDATE lancamentos SET pago_em = ? WHERE recorrencia_id = ? AND data = '2027-01-10'", HOJE, id);
  l.editarRecorrencia(p.id, id, { ...dados, valor: 1200 }, HOJE);
  assert.deepEqual(linhas().slice(0, 4).map((x) => [x.data, x.valor]), [['2026-11-10', 1000], ['2026-12-10', 1000], ['2027-01-10', 1000], ['2027-02-10', 1200]]);

  l.pausarRecorrencia(p.id, id, false, HOJE);
  assert.equal(linhas().length, 3);
  l.pausarRecorrencia(p.id, id, true, HOJE);
  assert.equal(linhas().length, 14);
  l.apagarRecorrencia(p.id, id, HOJE);
  assert.equal(linhas().length, 3);
});

test('orçamento separa gasto de previsto, inclusive categoria sem movimento', () => {
  const p = pessoa();
  rodar('INSERT INTO orcamentos (usuario_id, categoria_id, valor) VALUES (?, ?, 10000)', p.id, p.mercado);
  assert.deepEqual(c.orcamentos(p.id, '2026-12', HOJE).map((o) => [o.gasto, o.previsto]), [[0, 0]]);
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 3000, data: '2026-12-02', origem: { conta: p.conta }, categoriaId: p.mercado }, HOJE);
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 2000, data: '2026-12-22', pago: false, origem: { conta: p.conta }, categoriaId: p.mercado }, HOJE);
  assert.deepEqual(c.orcamentos(p.id, '2026-12', HOJE).map((o) => [o.gasto, o.previsto]), [[3000, 2000]]);
});

test('ritmo acumula por dia e para em hoje', () => {
  const p = pessoa();
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 100, data: '2026-12-02', origem: { conta: p.conta } }, HOJE);
  l.inserir(p.id, { ...base, tipo: 'saida', valor: 50, data: '2026-12-14', origem: { conta: p.conta } }, HOJE);
  const r = c.ritmo(p.id, '2026-12-01', '2026-12-31', HOJE);
  assert.equal(r.length, 15);
  assert.deepEqual([r[0], r[1], r[12], r[14]], [0, 100, 100, 150]);
  assert.deepEqual(c.ritmo(p.id, '2026-12-13', '2026-12-14', HOJE), [0, 50]);
  assert.deepEqual(c.ritmo(p.id, '2026-12-20', '2026-12-25', HOJE), []);
});

test('uma pessoa não enxerga a outra, e apagar a conta leva tudo junto', () => {
  const a = pessoa();
  const b = pessoa();
  l.criarRecorrencia(a.id, { tipo: 'saida', descricao: 'Plano', valor: 10, categoriaId: a.mercado, origem: { cartao: a.cartao }, frequencia: 'mensal', inicio: HOJE, fim: null }, HOJE, false);
  assert.equal(c.lancamentos(b.id, {}).length, 0);
  assert.equal(c.faturas(b.id, HOJE).length, 0);
  rodar('DELETE FROM usuarios WHERE id = ?', a.id);
  for (const t of ['contas', 'cartoes', 'categorias', 'lancamentos', 'recorrencias']) {
    assert.equal(um<{ n: number }>(`SELECT COUNT(*) n FROM ${t} WHERE usuario_id = ?`, a.id)!.n, 0, t);
  }
});

test('busca ignora acentos', () => {
  const p = pessoa();
  l.inserir(p.id, { ...base, descricao: 'Pão de açúcar', tipo: 'saida', valor: 100, data: HOJE, origem: { conta: p.conta } }, HOJE);
  assert.equal(c.lancamentos(p.id, { busca: 'pao de acucar' }).length, 1);
});
