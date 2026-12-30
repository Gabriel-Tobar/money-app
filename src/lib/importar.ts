import { diaValido } from './datas.ts';
import { lerValor } from './dinheiro.ts';
import { normalizar } from './interpretar.ts';

// Lê extratos em OFX (quase todo banco exporta) ou CSV.

export type LinhaDoExtrato = { idExterno: string; data: string; descricao: string; valor: number };
export type Extrato = { formato: 'ofx' | 'csv'; linhas: LinhaDoExtrato[] };

/** Bancos brasileiros ainda exportam muito em Windows-1252; UTF-8 inválido denuncia isso. */
export function decodificar(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export function lerExtrato(texto: string): Extrato {
  const linhas = /<STMTTRN>/i.test(texto) ? lerOfx(texto) : null;
  if (linhas) return { formato: 'ofx', linhas: comIds(linhas) };
  return { formato: 'csv', linhas: comIds(lerCsv(texto)) };
}

type LinhaCrua = Omit<LinhaDoExtrato, 'idExterno'> & { idExterno: string | null };

function comIds(linhas: LinhaCrua[]): LinhaDoExtrato[] {
  const vistos = new Map<string, number>();
  return linhas.map((l) => {
    const base = l.idExterno ?? `${l.data}|${l.valor}|${normalizar(l.descricao)}`;
    const n = (vistos.get(base) ?? 0) + 1;
    vistos.set(base, n);
    return { ...l, idExterno: n === 1 ? base : `${base}#${n}` };
  });
}

const entidades = (t: string) =>
  t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');

function lerOfx(texto: string): LinhaCrua[] {
  const blocos = texto.split(/<STMTTRN>/i).slice(1);
  const campo = (bloco: string, nome: string) => {
    const m = new RegExp(`<${nome}>([^<\\r\\n]*)`, 'i').exec(bloco);
    return m ? entidades(m[1]).trim() : '';
  };
  return blocos.flatMap((b) => {
    const cru = campo(b, 'DTPOSTED');
    const data = `${cru.slice(0, 4)}-${cru.slice(4, 6)}-${cru.slice(6, 8)}`;
    const valor = lerValor(campo(b, 'TRNAMT'));
    if (!diaValido(data) || !valor) return [];
    const descricao = campo(b, 'MEMO') || campo(b, 'NAME') || 'Sem descrição';
    return [{ idExterno: campo(b, 'FITID') || null, data, descricao, valor }];
  });
}

export function separarCsv(texto: string, separador: string): string[][] {
  const linhas: string[][] = [];
  let linha: string[] = [];
  let celula = '';
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { celula += '"'; i++; }
      else if (c === '"') aspas = false;
      else celula += c;
    } else if (c === '"') aspas = true;
    else if (c === separador) { linha.push(celula); celula = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(celula); linhas.push(linha); linha = []; celula = '';
    } else celula += c;
  }
  if (celula || linha.length) { linha.push(celula); linhas.push(linha); }
  return linhas.map((l) => l.map((c) => c.trim())).filter((l) => l.some(Boolean));
}

const COLUNAS = {
  data: ['data', 'date', 'data lancamento', 'data da compra', 'data de compra', 'data movimento', 'fecha', 'fecha operacion'],
  valor: ['valor', 'amount', 'value', 'valor (r$)', 'valor r$', 'valor (em r$)', 'quantia', 'importe', 'monto'],
  descricao: ['descricao', 'title', 'historico', 'description', 'lancamento', 'estabelecimento', 'detalhes', 'memo', 'descricao do lancamento', 'descripcion', 'concepto'],
  id: ['identificador', 'id', 'documento', 'n documento', 'codigo da transacao'],
  credito: ['credito', 'entrada', 'credito (r$)', 'entradas'],
  debito: ['debito', 'saida', 'debito (r$)', 'saidas'],
};

function lerCsv(texto: string): LinhaCrua[] {
  const corpo = texto.replace(/^\uFEFF/, '');
  for (const separador of [';', ',', '\t']) {
    const tabela = separarCsv(corpo, separador);
    // O cabeçalho pode vir depois de algumas linhas com dados da conta.
    for (let i = 0; i < Math.min(tabela.length, 25); i++) {
      const nomes = tabela[i].map(normalizar);
      const achar = (chave: keyof typeof COLUNAS) => nomes.findIndex((n) => COLUNAS[chave].includes(n));
      const cData = achar('data');
      const cValor = achar('valor');
      const cCredito = achar('credito');
      const cDebito = achar('debito');
      if (cData < 0 || (cValor < 0 && (cCredito < 0 || cDebito < 0))) continue;
      const cDescricao = achar('descricao');
      const cId = achar('id');
      return tabela.slice(i + 1).flatMap((l) => {
        const data = lerData(l[cData] ?? '');
        const valor = cValor >= 0
          ? lerValor(l[cValor] ?? '')
          : Math.abs(lerValor(l[cCredito] ?? '') ?? 0) - Math.abs(lerValor(l[cDebito] ?? '') ?? 0);
        if (!data || !valor) return [];
        return [{ idExterno: (cId >= 0 && l[cId]) || null, data, descricao: (cDescricao >= 0 && l[cDescricao]) || 'Sem descrição', valor }];
      });
    }
  }
  return [];
}

function lerData(t: string): string | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/.exec(t);
  const data = iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : br ? `${br[3].length === 2 ? `20${br[3]}` : br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}` : '';
  return diaValido(data) ? data : null;
}
