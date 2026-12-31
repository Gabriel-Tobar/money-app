'use server';

import { revalidatePath } from 'next/cache';
import { rodar, transacao, um } from '@/banco/conexao';
import { contas } from '@/banco/consultas';
import { apagarRecorrencia, criarRecorrencia, editarRecorrencia, pausarRecorrencia, type DadosDaRecorrencia } from '@/banco/lancar';
import { CORES } from '@/banco/padroes';
import {
  centavos, dia, diaOpcional, ErroDeCampo, inteiro, opcao, origem, pertence, referencia, referenciaOpcional, texto, type Resultado,
} from '@/lib/campos';
import { hoje } from '@/lib/datas';
import { salvar } from '@/lib/gravar';
import { mesmoNome, type Chave } from '@/lib/idioma';
import { exigirUsuario } from '@/lib/sessao';
import { NOMES_DOS_ICONES } from '@/lib/icones';

const atualizar = () => revalidatePath('/', 'layout');
const pronto = (mensagem: Chave): Resultado => {
  atualizar();
  return { ok: true, mensagem };
};
const NAO_EXISTE: Resultado = { ok: false, erro: 'Esse item não existe mais.' };
const idDe = (fd: FormData) => Number(fd.get('id')) || null;

// ── Contas ─────────────────────────────────────────────────────────

export async function salvarConta(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const id = idDe(fd);
    const nome = texto(fd, 'nome', 'Dê um nome à conta.', 40);
    const tipo = opcao(fd, 'tipo', ['corrente', 'poupanca', 'dinheiro', 'investimento', 'outra'] as const);
    const cor = opcao(fd, 'cor', CORES);
    const somar = fd.get('somar') === '1' ? 1 : 0;
    const saldo = centavos(fd, 'saldo', { zero: true, negativo: true });
    if (!id) {
      rodar('INSERT INTO contas (usuario_id, nome, tipo, saldo_inicial, cor, somar) VALUES (?, ?, ?, ?, ?, ?)', u.id, nome, tipo, saldo, cor, somar);
      return pronto('Conta criada.');
    }
    const atual = contas(u.id, hoje(), true).find((c) => c.id === id);
    if (!atual) return NAO_EXISTE;
    // O saldo digitado é o de hoje; a diferença entra no saldo inicial, sem inventar lançamento.
    rodar('UPDATE contas SET nome = ?, tipo = ?, cor = ?, somar = ?, saldo_inicial = saldo_inicial + ? WHERE id = ?', mesmoNome(atual.nome, nome) ? atual.nome : nome, tipo, cor, somar, saldo - atual.saldo, id);
    return pronto('Conta atualizada.');
  });
}

export async function arquivarConta(id: number, arquivar: boolean): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    if (!pertence('contas', id, u.id)) return NAO_EXISTE;
    if (arquivar && um('SELECT 1 FROM recorrencias WHERE conta_id = ? AND ativa = 1', id)) {
      return { ok: false, erro: 'Há contas fixas ativas nesta conta. Mude ou pause em Contas fixas antes de arquivar.' };
    }
    rodar('UPDATE contas SET arquivada = ? WHERE id = ?', arquivar ? 1 : 0, id);
    return pronto(arquivar ? 'Conta arquivada.' : 'Conta reativada.');
  });
}

export async function apagarConta(id: number): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const conta = contas(u.id, hoje(), true).find((c) => c.id === id);
    if (!conta) return NAO_EXISTE;
    if (conta.usos > 0) return { ok: false, erro: 'Esta conta tem lançamentos. Arquive para guardar o histórico.' };
    rodar('DELETE FROM contas WHERE id = ?', id);
    return pronto('Conta apagada.');
  });
}

// ── Cartões ────────────────────────────────────────────────────────

export async function salvarCartao(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const id = idDe(fd);
    if (id && !pertence('cartoes', id, u.id)) return NAO_EXISTE;
    const nome = texto(fd, 'nome', 'Dê um nome ao cartão.', 40);
    const limite = centavos(fd, 'limite', { zero: true });
    const fechamento = inteiro(fd, 'fechamento', 1, 31, 'Use um dia de 1 a 31.');
    const vencimento = inteiro(fd, 'vencimento', 1, 31, 'Use um dia de 1 a 31.');
    if (fechamento === vencimento) throw new ErroDeCampo('vencimento', 'O vencimento precisa ser diferente do fechamento.');
    const cor = opcao(fd, 'cor', CORES);
    const conta = referenciaOpcional(fd, 'conta', 'contas', u.id);
    if (id) {
      rodar('UPDATE cartoes SET nome = ?, limite = ?, dia_fechamento = ?, dia_vencimento = ?, cor = ?, conta_id = ? WHERE id = ?', nome, limite, fechamento, vencimento, cor, conta, id);
      return pronto('Cartão atualizado.');
    }
    rodar('INSERT INTO cartoes (usuario_id, nome, limite, dia_fechamento, dia_vencimento, cor, conta_id) VALUES (?, ?, ?, ?, ?, ?, ?)', u.id, nome, limite, fechamento, vencimento, cor, conta);
    return pronto('Cartão criado.');
  });
}

export async function arquivarCartao(id: number, arquivar: boolean): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    if (!pertence('cartoes', id, u.id)) return NAO_EXISTE;
    if (arquivar && um('SELECT 1 FROM recorrencias WHERE cartao_id = ? AND ativa = 1', id)) {
      return { ok: false, erro: 'Há assinaturas ativas neste cartão. Mude ou pause em Contas fixas antes de arquivar.' };
    }
    rodar('UPDATE cartoes SET arquivado = ? WHERE id = ?', arquivar ? 1 : 0, id);
    return pronto(arquivar ? 'Cartão arquivado.' : 'Cartão reativado.');
  });
}

export async function apagarCartao(id: number): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    if (!pertence('cartoes', id, u.id)) return NAO_EXISTE;
    if (um('SELECT 1 FROM lancamentos WHERE cartao_id = ? UNION ALL SELECT 1 FROM recorrencias WHERE cartao_id = ?', id, id)) {
      return { ok: false, erro: 'Este cartão tem compras. Arquive para guardar o histórico.' };
    }
    rodar('DELETE FROM cartoes WHERE id = ?', id);
    return pronto('Cartão apagado.');
  });
}

// ── Categorias ─────────────────────────────────────────────────────

export async function salvarCategoria(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const id = idDe(fd);
    const escrito = texto(fd, 'nome', 'Dê um nome à categoria.', 40);
    const icone = opcao(fd, 'icone', NOMES_DOS_ICONES);
    const cor = opcao(fd, 'cor', CORES);
    const atual = id ? um<{ tipo: 'entrada' | 'saida'; nome: string }>('SELECT tipo, nome FROM categorias WHERE id = ? AND usuario_id = ?', id, u.id) : undefined;
    if (id && !atual) return NAO_EXISTE;
    const nome = atual && mesmoNome(atual.nome, escrito) ? atual.nome : escrito;
    const tipo = atual?.tipo ?? opcao(fd, 'tipo', ['entrada', 'saida'] as const);
    if (um('SELECT 1 FROM categorias WHERE usuario_id = ? AND tipo = ? AND nome = ? COLLATE NOCASE AND id <> ?', u.id, tipo, nome, id ?? 0)) {
      throw new ErroDeCampo('nome', 'Já existe uma categoria com esse nome.');
    }
    if (id) {
      rodar('UPDATE categorias SET nome = ?, icone = ?, cor = ? WHERE id = ?', nome, icone, cor, id);
      return pronto('Categoria atualizada.');
    }
    rodar('INSERT INTO categorias (usuario_id, nome, tipo, icone, cor) VALUES (?, ?, ?, ?, ?)', u.id, nome, tipo, icone, cor);
    return pronto('Categoria criada.');
  });
}

export async function apagarCategoria(id: number, moverPara: number | null): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    if (!pertence('categorias', id, u.id) || (moverPara !== null && (moverPara === id || !pertence('categorias', moverPara, u.id)))) return NAO_EXISTE;
    transacao(() => {
      if (moverPara !== null) {
        rodar('UPDATE lancamentos SET categoria_id = ? WHERE categoria_id = ?', moverPara, id);
        rodar('UPDATE recorrencias SET categoria_id = ? WHERE categoria_id = ?', moverPara, id);
      }
      rodar('DELETE FROM categorias WHERE id = ?', id);
    });
    return pronto('Categoria apagada.');
  });
}

// ── Orçamento ──────────────────────────────────────────────────────

export async function salvarOrcamento(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const categoria = referencia(fd, 'categoria', 'categorias', u.id, 'Escolha a categoria.');
    const valor = centavos(fd, 'valor', { faltou: 'Informe o limite do mês.' });
    rodar('INSERT INTO orcamentos (usuario_id, categoria_id, valor) VALUES (?, ?, ?) ON CONFLICT (categoria_id) DO UPDATE SET valor = excluded.valor', u.id, categoria, valor);
    return pronto('Limite salvo.');
  });
}

export async function apagarOrcamento(id: number): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    rodar('DELETE FROM orcamentos WHERE id = ? AND usuario_id = ?', Number(id), u.id);
    return pronto('Limite removido.');
  });
}

/** Limite do mês inteiro. Chegar nele é estar no vermelho. */
export async function salvarLimiteDoMes(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    rodar('UPDATE usuarios SET limite_mensal = ? WHERE id = ?', centavos(fd, 'valor', { faltou: 'Informe o limite do mês.' }), u.id);
    return pronto('Limite do mês salvo.');
  });
}

export async function tirarLimiteDoMes(): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    rodar('UPDATE usuarios SET limite_mensal = NULL WHERE id = ?', u.id);
    return pronto('Limite do mês removido.');
  });
}

// ── Metas ──────────────────────────────────────────────────────────

export async function salvarMeta(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const id = idDe(fd);
    if (id && !pertence('metas', id, u.id)) return NAO_EXISTE;
    const nome = texto(fd, 'nome', 'Dê um nome à meta.', 60);
    const valor = centavos(fd, 'valor', { faltou: 'Informe quanto quer juntar.' });
    const prazo = diaOpcional(fd, 'prazo');
    const icone = opcao(fd, 'icone', NOMES_DOS_ICONES);
    const cor = opcao(fd, 'cor', CORES);
    if (id) {
      rodar('UPDATE metas SET nome = ?, valor = ?, prazo = ?, icone = ?, cor = ? WHERE id = ?', nome, valor, prazo, icone, cor, id);
      return pronto('Meta atualizada.');
    }
    rodar('INSERT INTO metas (usuario_id, nome, valor, prazo, icone, cor, criada_em) VALUES (?, ?, ?, ?, ?, ?, ?)', u.id, nome, valor, prazo, icone, cor, hoje());
    return pronto('Meta criada.');
  });
}

export async function movimentarMeta(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const meta = referencia(fd, 'id', 'metas', u.id, 'Essa meta não existe mais.');
    const valor = centavos(fd, 'valor');
    const retirar = fd.get('sentido') === 'retirar';
    const { guardado } = um<{ guardado: number }>('SELECT COALESCE(SUM(valor), 0) AS guardado FROM metas_movimentos WHERE meta_id = ?', meta)!;
    if (retirar && valor > guardado) throw new ErroDeCampo('valor', 'Não dá para retirar mais do que está guardado.');
    rodar('INSERT INTO metas_movimentos (meta_id, valor, data) VALUES (?, ?, ?)', meta, retirar ? -valor : valor, dia(fd, 'data'));
    return pronto(retirar ? 'Retirada registrada.' : 'Valor guardado na meta.');
  });
}

export async function apagarMovimentoDaMeta(id: number): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    rodar('DELETE FROM metas_movimentos WHERE id = ? AND meta_id IN (SELECT id FROM metas WHERE usuario_id = ?)', Number(id), u.id);
    return pronto('Movimento apagado.');
  });
}

export async function apagarMeta(id: number): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    rodar('DELETE FROM metas WHERE id = ? AND usuario_id = ?', Number(id), u.id);
    return pronto('Meta apagada.');
  });
}

// ── Contas fixas ───────────────────────────────────────────────────

export async function salvarRecorrencia(fd: FormData): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const id = idDe(fd);
    if (id && !pertence('recorrencias', id, u.id)) return NAO_EXISTE;
    const dados: DadosDaRecorrencia = {
      tipo: opcao(fd, 'tipo', ['saida', 'entrada'] as const),
      descricao: texto(fd, 'descricao', 'Dê um nome à conta fixa.'),
      valor: centavos(fd, 'valor', { faltou: 'Informe um valor maior que zero.' }),
      origem: origem(fd, 'origem', u.id),
      categoriaId: referenciaOpcional(fd, 'categoria', 'categorias', u.id),
      frequencia: opcao(fd, 'frequencia', ['semanal', 'mensal', 'anual'] as const),
      inicio: dia(fd, 'inicio'),
      fim: diaOpcional(fd, 'fim'),
    };
    if (dados.fim && dados.fim < dados.inicio) throw new ErroDeCampo('fim', 'O fim precisa ser depois do início.');
    if (id) editarRecorrencia(u.id, id, dados, hoje());
    else criarRecorrencia(u.id, dados, hoje(), false);
    return pronto(id ? 'Conta fixa atualizada daqui para a frente.' : 'Conta fixa criada.');
  });
}

export async function alternarRecorrencia(id: number, ativa: boolean): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    if (!pertence('recorrencias', id, u.id)) return NAO_EXISTE;
    pausarRecorrencia(u.id, id, ativa, hoje());
    return pronto(ativa ? 'Conta fixa reativada.' : 'Conta fixa pausada.');
  });
}

export async function removerRecorrencia(id: number): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    if (!pertence('recorrencias', id, u.id)) return NAO_EXISTE;
    apagarRecorrencia(u.id, id, hoje());
    return pronto('Conta fixa apagada. O histórico foi mantido.');
  });
}
