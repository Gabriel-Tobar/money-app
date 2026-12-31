import { diaValido } from './datas.ts';
import type { Chave } from './idioma/index.ts';

/**
 * O que dá para cobrar antes de fechar a janela e mandar salvar. Mesma ordem e mesmos textos do servidor,
 * que confere tudo de novo: quem decide é ele.
 */
export function conferirLancamento(fd: FormData): { campo: string; erro: Chave } | null {
  const v = (campo: string) => String(fd.get(campo) ?? '').trim();
  const valor = Number(v('valor'));
  if (!(valor > 0)) return { campo: 'valor', erro: 'Informe um valor maior que zero.' };
  if (!diaValido(v('data'))) return { campo: 'data', erro: 'Escolha uma data válida.' };
  if (v('tipo') === 'transferencia') {
    if (!v('conta')) return { campo: 'conta', erro: 'Escolha de onde sai o dinheiro.' };
    if (!v('destino')) return { campo: 'destino', erro: 'Escolha para onde vai o dinheiro.' };
    if (v('conta') === v('destino')) return { campo: 'destino', erro: 'Escolha uma conta diferente da de origem.' };
    return null;
  }
  if (!v('descricao')) return { campo: 'descricao', erro: 'Dê um nome ao lançamento.' };
  if (!v('origem')) return { campo: 'origem', erro: 'Escolha uma conta ou cartão.' };
  if (v('repete') === 'parcelado') {
    const parcelas = Number(v('parcelas'));
    if (!Number.isInteger(parcelas) || parcelas < 2 || parcelas > 48) return { campo: 'parcelas', erro: 'Escolha de 2 a 48 parcelas.' };
    if (valor < parcelas) return { campo: 'valor', erro: 'O valor é pequeno demais para tantas parcelas.' };
  }
  return null;
}
