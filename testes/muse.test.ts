import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { createMcpHandler } from '@modelcontextprotocol/server';

const pasta = mkdtempSync(path.join(tmpdir(), 'money-muse-'));
process.env.MONEY_DB = path.join(pasta, 'teste.db');
const { banco, rodar, todos, um } = await import('../src/banco/conexao.ts');
const u = await import('../src/banco/usuarios.ts');
const chaves = await import('../src/banco/chaves.ts');
const k = await import('../src/banco/conexoes.ts');
const { deQuemE, recursoCerto, voltaValida } = await import('../src/lib/oauth.ts');
const { criarServidor } = await import('../src/muse/servidor.ts');
const { hoje, somarDias } = await import('../src/lib/datas.ts');
after(() => { banco().close(); rmSync(pasta, { recursive: true, force: true }); });

chaves.criarSegredo();
const VOLTA = 'https://agent.meta.ai/api/hatch/oauth/callback';
const verificador = 'v'.repeat(50);
const desafio = createHash('sha256').update(verificador).digest('base64url');
const cliente = k.registrarCliente({ retornos: [VOLTA], nome: 'Muse' });
let n = 0;
const pessoa = () => u.criarUsuario('Teste', `muse${++n}@x.com`, 'aa:bb');
const convidar = (usuario: number, anotar = true) => k.criarConvite({ usuario, anotar, nome: 'Muse', cliente, retorno: VOLTA, desafio });
const conectar = (usuario: number, anotar = true) => k.aceitarConvite(convidar(usuario, anotar), cliente, VOLTA, verificador)!;

test('lacres: ninguém lê, muda ou troca um pelo outro', () => {
  const lacre = chaves.lacrar('convite', { a: 1 });
  assert.deepEqual(chaves.abrirLacre('convite', lacre), { a: 1 });
  assert.equal(chaves.abrirLacre('cliente', lacre), null);
  const estragado = Buffer.from(lacre, 'base64url'); estragado[estragado.length - 1] ^= 1;
  assert.equal(chaves.abrirLacre('convite', estragado.toString('base64url')), null);
  assert.equal(chaves.abrirLacre('convite', 'qualquer'), null);
  assert.equal(chaves.codigoNosso(chaves.novoCodigo()), true);
  assert.equal(chaves.codigoNosso(`${'a'.repeat(43)}.${'b'.repeat(22)}`), false);
});

test('convite vale uma vez, só para quem pediu e com o verificador certo', () => {
  const id = pessoa();
  const convite = convidar(id);
  const outro = k.registrarCliente({ retornos: [VOLTA], nome: 'Outro' });
  assert.equal(k.aceitarConvite(convite, outro, VOLTA, verificador), null);
  assert.equal(k.aceitarConvite(convite, cliente, `${VOLTA}/`, verificador), null);
  assert.equal(k.aceitarConvite(convite, cliente, VOLTA, 'x'.repeat(50)), null);
  const codigos = k.aceitarConvite(convite, cliente, VOLTA, verificador)!;
  assert.equal(k.abrirAcesso(codigos.acesso)?.usuario.id, id);
  assert.equal(k.aceitarConvite(convite, cliente, VOLTA, verificador), null, 'segunda vez');
  assert.equal(JSON.stringify(todos('SELECT * FROM conexoes')).includes(codigos.acesso), false, 'o banco guarda só o resumo');
});

test('convite vencido, renovação e desconexão', () => {
  const id = pessoa();
  const convite = convidar(id);
  const relogio = Date.now;
  Date.now = () => relogio() + 6 * 60_000;
  try { assert.equal(k.aceitarConvite(convite, cliente, VOLTA, verificador), null); } finally { Date.now = relogio; }

  const primeiro = conectar(id);
  const segundo = k.renovarConexao(primeiro.renovacao, cliente)!;
  assert.equal(k.abrirAcesso(primeiro.acesso), null);
  assert.equal(k.renovarConexao(primeiro.renovacao, cliente), null);
  assert.equal(k.renovarConexao(segundo.renovacao, k.registrarCliente({ retornos: [VOLTA], nome: 'Outro' })), null);
  const { conexao } = k.abrirAcesso(segundo.acesso)!;
  assert.equal(k.desligarConexao(pessoa(), conexao), false, 'ninguém desliga a conexão de outra pessoa');
  assert.equal(k.desligarConexao(id, conexao), true);
  assert.equal(k.abrirAcesso(segundo.acesso), null);
  assert.equal(k.renovarConexao(segundo.renovacao, cliente), null);
});

test('no máximo cinco conexões, e apagar a conta leva todas', () => {
  const id = pessoa();
  for (let i = 0; i < 7; i++) conectar(id);
  assert.equal(k.conexoes(id).length, 5);
  rodar('DELETE FROM usuarios WHERE id = ?', id);
  assert.equal(k.conexoes(id).length, 0);
});

test('endereços aceitos', () => {
  assert.equal(deQuemE(VOLTA), 'muse');
  assert.equal(deQuemE('http://127.0.0.1:5173/volta'), 'computador');
  for (const ruim of ['https://exemplo.com/oauth/callback', 'http://agent.meta.ai/api/hatch/oauth/callback', 'https://agent.meta.ai.exemplo.com/oauth/callback', 'https://agent.meta.ai/outra', 'https://agent.meta.ai@exemplo.com/oauth/callback', 'javascript:alert(1)', 'https://localhost.exemplo.com/', '']) assert.equal(deQuemE(ruim), null, ruim);
  assert.equal(voltaValida('/conectar?client_id=a'), '/conectar?client_id=a');
  for (const ruim of ['//exemplo.com', 'https://exemplo.com', '/inicio', '/conectar', '/conectar?a=\\x', undefined]) assert.equal(voltaValida(ruim), null);
  assert.equal(recursoCerto('https://money.app/mcp', 'https://money.app'), true);
  assert.equal(recursoCerto('https://outro.app/mcp', 'https://money.app'), false);
});

/** Conversa com o servidor do jeito que o assistente faz, por HTTP. */
function assistente(codigo: string) {
  const avisos: unknown[] = [];
  const tratador = createMcpHandler(() => criarServidor(k.abrirAcesso(codigo)!, {
    conferir: async () => k.abrirAcesso(codigo), gravar: async (fn) => fn(), avisar: (id, gasto) => avisos.push([id, gasto]),
  }));
  const pedir = async (method: string, params: object) => {
    const r = await tratador.fetch(new Request('http://localhost/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }));
    const texto = await r.text();
    return JSON.parse(texto.startsWith('{') ? texto : texto.split('\n').find((l) => l.startsWith('data: {'))!.slice(6));
  };
  return {
    avisos,
    ferramentas: async () => (await pedir('tools/list', {})).result.tools.map((f: { name: string }) => f.name) as string[],
    usar: async (name: string, args: object = {}) => {
      const { result, error } = await pedir('tools/call', { name, arguments: args });
      if (error) return { recado: error.message as string };
      const texto = result.content[0].text;
      return result.isError ? { recado: texto as string } : JSON.parse(texto);
    },
  };
}

test('Muse anota, responde quanto falta e desfaz', async () => {
  const id = pessoa();
  const muse = assistente(conectar(id).acesso);
  assert.match((await muse.usar('ver_mes')).limite_do_mes.frase, /não escolheu um limite/);
  await muse.usar('mudar_limite_do_mes', { valor: 500 });
  const r = await muse.usar('anotar_lancamento', { descricao: 'mercado', valor: 52.9 });
  assert.deepEqual([r.anotado.descricao, r.anotado.categoria, r.anotado.valor, r.mes.gasto, r.mes.ainda_pode_gastar], ['Mercado', 'Mercado', 52.9, 52.9, 447.1]);
  assert.deepEqual(muse.avisos, [[id, { descricao: 'Mercado', valor: 5290 }]]);

  const repetido = await muse.usar('anotar_lancamento', { descricao: 'mercado', valor: 52.9 });
  assert.match(repetido.atencao, /nada foi repetido/);
  assert.equal(repetido.codigo_para_desfazer, r.codigo_para_desfazer);
  assert.equal((await muse.usar('ver_lancamentos', { busca: 'mercado' })).encontrados, 1);
  assert.equal((await muse.usar('anotar_lancamento', { descricao: 'mercado', valor: 52.9, repetido: true })).mes.gasto, 105.8);

  const vermelho = await muse.usar('anotar_lancamento', { descricao: 'Tênis', valor: 394.2 });
  assert.equal(vermelho.mes.situacao, 'no vermelho');
  assert.equal((await muse.usar('desfazer_lancamento', { codigo: vermelho.codigo_para_desfazer })).mes.gasto, 105.8);
  assert.match((await muse.usar('desfazer_lancamento', { codigo: vermelho.codigo_para_desfazer })).recado, /não existe mais/);
});

test('Muse: cartão pelo nome, parcelas e nomes que não existem', async () => {
  const id = pessoa();
  rodar("INSERT INTO cartoes (usuario_id, nome, limite, dia_fechamento, dia_vencimento, cor) VALUES (?, 'Roxinho', 100000, 20, 27, '#000'), (?, 'Azul', 100000, 20, 27, '#000')", id, id);
  const muse = assistente(conectar(id).acesso);
  const r = await muse.usar('anotar_lancamento', { descricao: 'Celular', valor: 1000, parcelas: 3, conta_ou_cartao: 'roxinho' });
  assert.equal(r.anotado.conta_ou_cartao, 'Roxinho');
  assert.equal(r.mes.limite, null);
  const parcelas = todos<{ valor: number }>('SELECT valor FROM lancamentos WHERE usuario_id = ? ORDER BY data', id).map((l) => l.valor);
  assert.equal(parcelas.length, 3);
  assert.equal(parcelas.reduce((a, b) => a + b), 100000);
  assert.match((await muse.usar('anotar_lancamento', { descricao: 'x', valor: 1, conta_ou_cartao: 'Banco Tal' })).recado, /Roxinho/);
  assert.equal((await muse.usar('desfazer_lancamento', { codigo: r.codigo_para_desfazer })).desfeito, true);
  assert.equal(todos('SELECT 1 FROM lancamentos WHERE usuario_id = ?', id).length, 0);
  assert.equal((await muse.usar('ver_contas_e_cartoes')).cartoes.length, 2);
});

test('Muse só enxerga e mexe no que é da própria pessoa', async () => {
  const [ana, bia] = [pessoa(), pessoa()];
  const daAna = assistente(conectar(ana).acesso);
  const daBia = assistente(conectar(bia).acesso);
  const r = await daAna.usar('anotar_lancamento', { descricao: 'Luz', valor: 90, data: somarDias(hoje(), 1), pago: false });
  const { itens } = await daAna.usar('ver_vencimentos');
  assert.equal(itens.length, 1);
  assert.equal((await daBia.usar('ver_vencimentos')).itens.length, 0);
  assert.equal((await daBia.usar('ver_lancamentos', { ate: somarDias(hoje(), 5) })).encontrados, 0);
  assert.match((await daBia.usar('marcar_como_pago', { id: itens[0].id })).recado, /Não achei/);
  assert.match((await daBia.usar('desfazer_lancamento', { codigo: r.codigo_para_desfazer })).recado, /não existe/);
  assert.equal((await daAna.usar('marcar_como_pago', { id: itens[0].id })).pago, 'Luz');
  // O que a pessoa fez pelo aplicativo não é do Muse para apagar.
  rodar("UPDATE lancamentos SET id_externo = 'ofx:1' WHERE usuario_id = ?", ana);
  assert.ok((await daAna.usar('desfazer_lancamento', { codigo: 'ofx:1' })).recado);
  assert.equal(um<{ n: number }>('SELECT COUNT(*) AS n FROM lancamentos WHERE usuario_id = ?', ana)!.n, 1);
});

test('só ver não mostra nem aceita as ferramentas que mudam algo', async () => {
  const id = pessoa();
  const { acesso } = conectar(id, false);
  const muse = assistente(acesso);
  assert.deepEqual((await muse.ferramentas()).sort(), ['ver_contas_e_cartoes', 'ver_lancamentos', 'ver_mes', 'ver_vencimentos']);
  assert.ok((await muse.usar('anotar_lancamento', { descricao: 'x', valor: 1 })).recado);
  assert.equal(todos('SELECT 1 FROM lancamentos WHERE usuario_id = ?', id).length, 0);
  assert.equal((await assistente(conectar(id).acesso).ferramentas()).length, 8);
});

test('valores e datas impossíveis são recusados', async () => {
  const id = pessoa();
  const muse = assistente(conectar(id).acesso);
  for (const errado of [{ valor: 0 }, { valor: -5 }, { valor: 0.001 }, { valor: 10, data: '2026-02-30' }, { valor: 10, parcelas: 1 }, { valor: 10, descricao: ' ' }]) {
    assert.ok((await muse.usar('anotar_lancamento', { descricao: 'x', ...errado })).recado, JSON.stringify(errado));
  }
  assert.equal(todos('SELECT 1 FROM lancamentos WHERE usuario_id = ?', id).length, 0);
});
