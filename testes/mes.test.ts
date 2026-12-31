import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, test } from 'node:test';
import { MIGRACOES } from '../src/banco/esquema.ts';

const pasta = mkdtempSync(path.join(tmpdir(), 'money-mes-'));
process.env.MONEY_DB = path.join(pasta, 'antigo.db');

// Um banco da versão anterior, já em uso, antes de o Money abrir.
const antigo = new DatabaseSync(process.env.MONEY_DB);
antigo.exec(MIGRACOES[0]);
antigo.exec("PRAGMA user_version = 1; INSERT INTO usuarios (nome, email, senha, termos_aceitos_em) VALUES ('Antiga', 'antiga@x.com', 'aa:bb', '2026-01-01')");
antigo.close();

const { banco, rodar, um } = await import('../src/banco/conexao.ts');
const c = await import('../src/banco/consultas.ts');
const u = await import('../src/banco/usuarios.ts');
const { inserir } = await import('../src/banco/lancar.ts');
const { escolhas, guardarEscolhas } = await import('../src/banco/aparelhos.ts');
const { situacaoDoMes } = await import('../src/lib/mes.ts');
const { avisoDasContas, avisoDoGasto, avisoDoResumo, comoEstaOMes } = await import('../src/lib/notificacoes.ts');
const { servicoConhecido } = await import('../src/lib/envio.ts');
const { textosDe } = await import('../src/lib/idioma/index.ts');
after(() => { banco().close(); rmSync(pasta, { recursive: true, force: true }); });

const pt = textosDe('pt');
/** O espaço entre R$ e o número é especial; aqui tanto faz. */
const limpo = (s: string | undefined) => s?.replace(/\s/g, ' ');
let n = 0;
function pessoa(limite: number | null) {
  const id = u.criarUsuario('Teste', `mes${++n}@x.com`, 'aa:bb');
  if (limite) rodar('UPDATE usuarios SET limite_mensal = ? WHERE id = ?', limite, id);
  const conta = um<{ id: number }>('SELECT id FROM contas WHERE usuario_id = ?', id)!.id;
  const gastar = (valor: number, data: string, pago = true, descricao = 'x') =>
    inserir(id, { tipo: 'saida', descricao, valor, data, pago, origem: { conta }, categoriaId: null }, data);
  return { id, gastar };
}

test('banco da versão anterior ganha o limite e os avisos sem perder nada', () => {
  assert.equal(um<{ nome: string }>("SELECT nome FROM usuarios WHERE email = 'antiga@x.com'")!.nome, 'Antiga');
  assert.equal(um<{ user_version: number }>('PRAGMA user_version')!.user_version, MIGRACOES.length);
  assert.equal(c.situacao(1, '2026-12-15'), null);
  assert.deepEqual(escolhas(1), { gastos: true, contas: true, resumo: true });
  guardarEscolhas(1, { gastos: true, contas: false, resumo: true });
  assert.deepEqual(escolhas(1), { gastos: true, contas: false, resumo: true });
});

test('vermelho começa exatamente no limite', () => {
  assert.equal(situacaoDoMes(50000, 49999, 0, '2026-12-31').estado, 'atencao');
  const s = situacaoDoMes(50000, 50000, 0, '2026-12-10');
  assert.deepEqual([s.estado, s.resta, s.porDia], ['vermelho', 0, 0]);
  assert.equal(situacaoDoMes(50000, 90000, 0, '2026-12-10').resta, -40000);
});

test('o ritmo decide entre ir bem e ir com calma', () => {
  // Abril tem 30 dias: R$ 300 dão R$ 10 por dia.
  assert.equal(situacaoDoMes(30000, 0, 0, '2026-04-01').estado, 'bem');
  assert.equal(situacaoDoMes(30000, 10000, 0, '2026-04-16').estado, 'otimo');
  assert.equal(situacaoDoMes(30000, 25000, 0, '2026-04-16').estado, 'atencao');
  const s = situacaoDoMes(30000, 10000, 5000, '2026-04-16');
  assert.deepEqual([s.resta, s.dias, s.porDia, s.estado], [15000, 15, 1000, 'bem']);
  // O que já está agendado conta, mas o vermelho é só o que saiu de verdade.
  assert.equal(situacaoDoMes(30000, 20000, 15000, '2026-04-16').estado, 'atencao');
});

test('depois do gasto, a notificação diz quanto falta para o vermelho', () => {
  const p = pessoa(50000);
  p.gastar(20000, '2026-12-22');
  const a = avisoDoGasto(pt, p.id, { descricao: 'Mercado', valor: 20000 }, '2026-12-22');
  assert.deepEqual([limpo(a.titulo), limpo(a.corpo), a.url], ['Mercado, R$ 200,00', 'Você está indo muito bem. Ainda pode gastar R$ 300,00 este mês, R$ 30,00 por dia.', '/inicio']);
  p.gastar(30000, '2026-12-22');
  const b = avisoDoGasto(pt, p.id, { descricao: 'Tênis', valor: 30000 }, '2026-12-22');
  assert.deepEqual([limpo(b.titulo), limpo(b.corpo), b.url], ['Você está no vermelho', 'Tênis, R$ 300,00. O mês chegou a R$ 500,00 e o limite é R$ 500,00.', '/orcamento']);
  const sem = avisoDoGasto(pt, pessoa(null).id, { descricao: 'Pão', valor: 900 }, '2026-12-22');
  assert.equal(sem.corpo, 'Escolha um limite do mês para saber quanto ainda pode gastar.');
});

test('contas: só a véspera, o dia e o dia seguinte', () => {
  const p = pessoa(null);
  assert.equal(avisoDasContas(pt, p.id, '2026-12-10'), null);
  p.gastar(12000, '2026-12-11', false, 'Luz');
  const luz = avisoDasContas(pt, p.id, '2026-12-10')!;
  assert.deepEqual([limpo(luz.titulo), limpo(luz.corpo)], ['Luz vence amanhã', 'São R$ 120,00.']);
  assert.equal(avisoDasContas(pt, p.id, '2026-12-09'), null);
  assert.equal(limpo(avisoDasContas(pt, p.id, '2026-12-12')!.titulo), 'Luz venceu ontem');
  assert.equal(avisoDasContas(pt, p.id, '2026-12-13'), null);
  p.gastar(8000, '2026-12-11', false, 'Água');
  assert.equal(avisoDasContas(pt, p.id, '2026-12-11')!.titulo, '2 contas para verificar');
});

test('resumo: primeiro dia do mês e segundas-feiras', () => {
  const p = pessoa(100000);
  p.gastar(120000, '2026-11-10');
  const virada = avisoDoResumo(pt, p.id, '2026-12-01')!;
  assert.equal(limpo(virada.titulo), 'Este mês você pode gastar R$ 1.000,00');
  assert.equal(limpo(virada.corpo), 'Em novembro, você gastou R$ 1.200,00 e entrou no vermelho.');
  assert.equal(avisoDoResumo(pt, p.id, '2026-12-08'), null, 'terça não tem resumo');
  assert.equal(avisoDoResumo(pt, p.id, '2026-12-07')!.titulo, 'Você está se saindo muito bem');
  p.gastar(90000, '2026-12-08');
  assert.equal(avisoDoResumo(pt, p.id, '2026-12-14')!.titulo, 'Vá com calma este mês');
  assert.equal(avisoDoResumo(pt, pessoa(null).id, '2026-12-14'), null);
});

test('os textos saem inteiros nos três idiomas', () => {
  for (const idioma of ['pt', 'es', 'en'] as const) {
    for (const [limite, gasto, previsto] of [[100, 100, 0], [100, 50, 80], [100, 50, 50], [100, 10, 0], [100, 90, 0]]) {
      for (const dia of ['2026-12-02', '2026-12-31']) assert.doesNotMatch(comoEstaOMes(textosDe(idioma), situacaoDoMes(limite, gasto, previsto, dia)), /[{}]|undefined|NaN/);
    }
  }
});

test('só manda notificação para os serviços dos navegadores', () => {
  for (const bom of ['https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/abc', 'https://updates.push.services.mozilla.com/wpush/v2/a', 'https://wns2-par02p.notify.windows.com/w/?token=a']) assert.equal(servicoConhecido(bom), true, bom);
  for (const ruim of ['http://fcm.googleapis.com/a', 'https://fcm.googleapis.com.exemplo.com/a', 'https://xfcm.googleapis.com/', 'https://127.0.0.1/a', 'https://fcm.googleapis.com:8080/a', 'https://a@fcm.googleapis.com/', '']) assert.equal(servicoConhecido(ruim), false, ruim);
});
