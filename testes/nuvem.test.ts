import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, beforeEach, test } from 'node:test';

// Imita a Vercel: o disco é descartável e o arquivo de verdade mora no depósito.
const pasta = mkdtempSync(path.join(tmpdir(), 'money-nuvem-'));
process.env.VERCEL = '1';
process.env.MONEY_DB = path.join(pasta, 'local.db');
const { banco, rodar, transacao, trocarBanco, um } = await import('../src/banco/conexao.ts');
const { CONFIANCA, criarGuardiao } = await import('../src/banco/guardiao.ts');
const { MIGRACOES } = await import('../src/banco/esquema.ts');
const { criarUsuario, lotado, MAXIMO_DE_CONTAS } = await import('../src/banco/usuarios.ts');
after(() => { banco().close(); rmSync(pasta, { recursive: true, force: true }); });
beforeEach(() => trocarBanco(null));

function deposito() {
  const d = {
    bytes: null as Uint8Array | null, n: 0, leituras: 0, gravacoes: 0, falhar: '' as '' | 'antes' | 'depois', noMeio: null as null | (() => void),
    anterior: null as Uint8Array | null, atrasadas: 0,
    async ler(versao: string | null) {
      d.leituras++;
      await new Promise((r) => setTimeout(r, 2));
      // Um depósito atrasado ainda responde com a versão de antes.
      if (d.atrasadas > 0) {
        d.atrasadas--;
        if (!d.anterior) return null;
        return versao === String(d.n - 1) ? ('igual' as const) : { bytes: d.anterior, versao: String(d.n - 1) };
      }
      if (!d.bytes) return null;
      return versao === String(d.n) ? ('igual' as const) : { bytes: d.bytes, versao: String(d.n) };
    },
    async guardar(bytes: Uint8Array, versao: string | null) {
      await new Promise((r) => setTimeout(r, 2));
      d.noMeio?.();
      d.noMeio = null;
      if (d.falhar === 'antes') { d.falhar = ''; throw new Error('sem rede'); }
      if (versao !== (d.bytes ? String(d.n) : null)) return null;
      d.gravacoes++;
      d.anterior = d.bytes;
      d.bytes = new Uint8Array(bytes);
      d.n++;
      // O arquivo chegou, mas a resposta se perdeu e a nova tentativa foi recusada.
      if (d.falhar === 'depois') { d.falhar = ''; return null; }
      return String(d.n);
    },
  };
  return d;
}
/** Outro servidor, com a própria cópia, mexe no arquivo do depósito. */
function outroServidor(d: ReturnType<typeof deposito>, sql: string) {
  const arquivo = path.join(pasta, `outro-${Math.random()}.db`);
  writeFileSync(arquivo, d.bytes!);
  const db = new DatabaseSync(arquivo);
  db.exec(sql);
  db.close();
  d.anterior = d.bytes;
  d.bytes = new Uint8Array(readFileSync(arquivo));
  d.n++;
}
const nova = (nome: string) => rodar("INSERT INTO usuarios (nome, email, senha, termos_aceitos_em) VALUES (?, ?, 'x', '2026-12-30')", nome, `${nome}@exemplo.com`);
const quantos = () => um<{ n: number }>('SELECT COUNT(*) AS n FROM usuarios')!.n;
const nomes = () => banco().prepare('SELECT nome FROM usuarios ORDER BY nome').all().map((l) => l.nome).join(',');

test('o que foi salvo sobrevive a um servidor novo', async () => {
  const d = deposito();
  await criarGuardiao(d).gravar(() => nova('ana'));
  trocarBanco(null);
  assert.equal(quantos(), 0);
  await criarGuardiao(d).preparar();
  assert.equal(nomes(), 'ana');
});

test('sem mudança, nada é enviado', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  await g.gravar(() => quantos());
  assert.equal(d.gravacoes, 1);
});

test('se outra pessoa salvou no meio, as duas mudanças ficam', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  d.noMeio = () => outroServidor(d, "INSERT INTO usuarios (nome, email, senha, termos_aceitos_em) VALUES ('bia', 'bia@exemplo.com', 'x', '2026-12-30')");
  await g.gravar(() => nova('caio'));
  trocarBanco(null);
  await criarGuardiao(d).preparar();
  assert.equal(nomes(), 'ana,bia,caio');
});

test('muitas gravações ao mesmo tempo entram uma por vez', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await Promise.all(Array.from({ length: 12 }, (_, i) => g.gravar(async () => { await new Promise((r) => setTimeout(r, i % 3)); return nova(`p${i}`); })));
  trocarBanco(null);
  await criarGuardiao(d).preparar();
  assert.equal(quantos(), 12);
});

test('se o envio falha, quem salvou é avisado e a mudança não aparece como salva', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  d.falhar = 'antes';
  await assert.rejects(g.gravar(() => nova('bia')), /sem rede/);
  await g.preparar();
  assert.equal(nomes(), 'ana');
  await g.gravar(() => nova('caio'));
  await g.preparar();
  assert.equal(nomes(), 'ana,caio');
});

test('resposta perdida não duplica o lançamento', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  let vezes = 0;
  d.falhar = 'depois';
  await g.gravar(() => { vezes++; return nova('bia'); });
  assert.equal(vezes, 1);
  assert.equal(nomes(), 'ana,bia');
  await g.gravar(() => nova('caio'));
  assert.equal(quantos(), 3);
});

test('erro no meio da gravação descarta o que ficou pela metade', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  await assert.rejects(g.gravar(() => { nova('bia'); throw new Error('parou'); }), /parou/);
  await g.preparar();
  assert.equal(nomes(), 'ana');
  await assert.rejects(g.gravar(() => transacao(() => { nova('caio'); throw new Error('parou'); })), /parou/);
  await g.preparar();
  assert.equal(nomes(), 'ana');
});

test('leitura confia na cópia por um tempo, mas nunca esconde o que a pessoa acabou de salvar', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  const antes = d.leituras;
  await g.preparar();
  await g.preparar();
  assert.equal(d.leituras, antes);
  outroServidor(d, "UPDATE usuarios SET nome = 'ANA'");
  await g.preparar(g.numero() + 1);
  assert.equal(nomes(), 'ANA');
  assert.ok(CONFIANCA <= 90_000, 'o cookie que lembra a gravação dura 90 segundos');
});

test('resposta atrasada do depósito não faz o que foi salvo sumir', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  await g.gravar(() => nova('bia'));
  // Quem acabou de salvar cai em outro servidor, que recebe a versão velha duas vezes.
  const outro = criarGuardiao(d);
  d.atrasadas = 2;
  await outro.preparar(g.numero());
  assert.equal(nomes(), 'ana,bia');
  // O servidor que já tinha essa versão também não volta para a anterior.
  d.atrasadas = 2;
  await assert.rejects(outro.gravar(() => { nova('x'); throw new Error('parou'); }), /parou/);
  await outro.preparar();
  assert.equal(nomes(), 'ana,bia');
  assert.equal(d.atrasadas, 0);
});

test('salvar com a resposta atrasada não perde nem repete nada', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  outroServidor(d, "INSERT INTO usuarios (nome, email, senha, termos_aceitos_em) VALUES ('bia', 'bia@exemplo.com', 'x', '2026-12-30')");
  d.atrasadas = 2;
  await g.gravar(() => nova('caio'));
  assert.equal(nomes(), 'ana,bia,caio');
  let vezes = 0;
  d.falhar = 'depois';
  d.noMeio = () => { d.atrasadas = 2; };
  await g.gravar(() => { vezes++; return nova('davi'); });
  assert.equal(vezes, 1);
  trocarBanco(null);
  await criarGuardiao(d).preparar();
  assert.equal(nomes(), 'ana,bia,caio,davi');
});

test('se uma cópia antiga for posta de volta, ela passa a valer', async () => {
  const d = deposito();
  const g = criarGuardiao(d);
  await g.gravar(() => nova('ana'));
  const copia = d.bytes;
  await g.gravar(() => nova('bia'));
  d.bytes = copia;
  d.n++;
  await g.gravar(() => nova('caio'));
  assert.equal(nomes(), 'ana,caio');
});

test('leituras juntas em um servidor recém-ligado buscam o arquivo uma vez só', async () => {
  const d = deposito();
  await criarGuardiao(d).gravar(() => nova('ana'));
  trocarBanco(null);
  const g = criarGuardiao(d);
  const antes = d.leituras;
  await Promise.all(Array.from({ length: 8 }, () => g.preparar()));
  assert.equal(d.leituras, antes + 1);
  assert.equal(nomes(), 'ana');
});

test('na nuvem, o número de contas tem limite', async () => {
  const g = criarGuardiao(deposito());
  await g.gravar(() => { for (let i = 0; i < MAXIMO_DE_CONTAS; i++) { assert.equal(lotado(), false); criarUsuario(`p${i}`, `p${i}@exemplo.com`, 'x'); } });
  assert.equal(lotado(), true);
});

test('banco guardado pela versão anterior do Money é atualizado sem perder nada', async () => {
  const d = deposito();
  const arquivo = path.join(pasta, 'versao-1.db');
  const antigo = new DatabaseSync(arquivo);
  antigo.exec(MIGRACOES[0]);
  antigo.exec("PRAGMA user_version = 1; INSERT INTO usuarios (nome, email, senha, termos_aceitos_em) VALUES ('ana', 'ana@exemplo.com', 'x', '2026-12-30')");
  antigo.close();
  Object.assign(d, { bytes: new Uint8Array(readFileSync(arquivo)), n: 1 });

  const [g, outro] = [criarGuardiao(d), criarGuardiao(d)];
  await g.preparar();
  assert.equal(um<{ limite_mensal: null }>('SELECT limite_mensal FROM usuarios')!.limite_mensal, null);
  await g.preparar(0, 0);
  assert.equal(d.gravacoes, 0, 'só ler não grava');
  await g.gravar(() => rodar('UPDATE usuarios SET limite_mensal = 50000'));
  assert.equal(d.gravacoes, 1);

  // A versão antiga ainda no ar por um instante, durante a publicação, salva por cima sem desfazer o formato.
  outroServidor(d, "INSERT INTO usuarios (nome, email, senha, termos_aceitos_em) VALUES ('bia', 'bia@exemplo.com', 'x', '2026-12-31')");
  await outro.preparar();
  assert.equal(nomes(), 'ana,bia');
  assert.equal(um<{ limite_mensal: number }>("SELECT limite_mensal FROM usuarios WHERE nome = 'ana'")!.limite_mensal, 50000);
});
