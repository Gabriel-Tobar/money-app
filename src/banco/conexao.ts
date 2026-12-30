import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { threadId } from 'node:worker_threads';
import { MIGRACOES } from './esquema.ts';

/** Na Vercel o disco é temporário: o arquivo de verdade fica guardado fora dele (veja nuvem.ts). */
export const NUVEM = Boolean(process.env.VERCEL);

// Na nuvem, cada processo tem o seu arquivo: dois no mesmo disco não podem trocar o banco um do outro.
export const CAMINHO_DO_BANCO = process.env.MONEY_DB ?? (NUVEM ? path.join(tmpdir(), `money-${process.pid}-${threadId}.db`) : path.join(process.cwd(), 'data', 'money.db'));

function abrir(): DatabaseSync {
  mkdirSync(path.dirname(CAMINHO_DO_BANCO), { recursive: true });
  const db = new DatabaseSync(CAMINHO_DO_BANCO);
  // WAL usa arquivos ao lado; na nuvem o banco precisa caber inteiro em um só, que é o que será guardado.
  db.exec(`PRAGMA journal_mode = ${NUVEM ? 'DELETE' : 'WAL'}; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000; PRAGMA synchronous = NORMAL;`);
  const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let v = user_version; v < MIGRACOES.length; v++) {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(MIGRACOES[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return db;
}

// Em desenvolvimento os módulos recarregam; a conexão fica guardada para não abrir uma nova a cada vez.
const guarda = globalThis as typeof globalThis & { __moneyDb?: DatabaseSync };
export const banco = () => (guarda.__moneyDb ??= abrir());

/** Troca o arquivo inteiro pelo recebido; null começa um banco novo. */
export function trocarBanco(bytes: Uint8Array | null) {
  guarda.__moneyDb?.close();
  guarda.__moneyDb = undefined;
  for (const fim of ['', '-journal', '-wal', '-shm']) rmSync(CAMINHO_DO_BANCO + fim, { force: true });
  if (bytes) writeFileSync(CAMINHO_DO_BANCO, bytes);
}

/** O banco inteiro, como está agora. Só na nuvem: com WAL, parte dele ficaria no arquivo ao lado. */
export function lerArquivo(): Buffer {
  banco();
  return readFileSync(CAMINHO_DO_BANCO);
}

/** O SQLite conta as gravações no próprio arquivo, na posição 24. O número só cresce. */
export const numeroDaGravacao = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(24);

export type Param = SQLInputValue;

// O node:sqlite devolve objetos sem protótipo, que o React não envia para o navegador. Daí as cópias.
export const todos = <T>(sql: string, ...params: Param[]): T[] =>
  banco().prepare(sql).all(...params).map((l) => ({ ...l }) as T);

export function um<T>(sql: string, ...params: Param[]): T | undefined {
  const linha = banco().prepare(sql).get(...params);
  return linha ? ({ ...linha } as T) : undefined;
}

export function rodar(sql: string, ...params: Param[]): { id: number; mudou: number } {
  const r = banco().prepare(sql).run(...params);
  return { id: Number(r.lastInsertRowid), mudou: Number(r.changes) };
}

let dentro = false;
export function transacao<T>(fn: () => T): T {
  if (dentro) return fn();
  dentro = true;
  banco().exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    banco().exec('COMMIT');
    return r;
  } catch (e) {
    banco().exec('ROLLBACK');
    throw e;
  } finally {
    dentro = false;
  }
}
