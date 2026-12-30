import type { ReactNode } from 'react';
import { um } from '@/banco/conexao';
import { cartoes, categorias, contas, faturas, historicoDeCategorias, pendentes } from '@/banco/consultas';
import { EsperaProvider } from '@/componentes/espera';
import { LancamentoProvider } from '@/componentes/lancamento';
import { Menu } from '@/componentes/menu';
import { hoje, somarDias } from '@/lib/datas';
import { exigirUsuario } from '@/lib/sessao';
import './painel.css';

export default async function Painel({ children }: { children: ReactNode }) {
  const u = await exigirUsuario();
  const agora = hoje();
  const ultimo = um<{ conta_id: number | null; cartao_id: number | null }>(
    `SELECT l.conta_id, l.cartao_id FROM lancamentos l LEFT JOIN contas c ON c.id = l.conta_id LEFT JOIN cartoes k ON k.id = l.cartao_id
     WHERE l.usuario_id = ? AND l.tipo = 'saida' AND l.recorrencia_id IS NULL AND COALESCE(c.arquivada, k.arquivado) = 0 ORDER BY l.id DESC LIMIT 1`, u.id,
  );
  const dados = {
    hoje: agora,
    contas: contas(u.id, agora).map(({ id, nome }) => ({ id, nome })),
    cartoes: cartoes(u.id, agora).map(({ id, nome }) => ({ id, nome })),
    categorias: categorias(u.id).map(({ usos: _, ...c }) => c),
    historico: historicoDeCategorias(u.id),
    origemPadrao: ultimo ? (ultimo.cartao_id ? `cartao:${ultimo.cartao_id}` : `conta:${ultimo.conta_id}`) : '',
  };
  const atrasados = pendentes(u.id, somarDias(agora, -1)).length + faturas(u.id, agora).filter((f) => f.estado === 'vencida').length;

  return (
    <LancamentoProvider dados={dados}>
      <div className="painel">
        <EsperaProvider>
          <Menu nome={u.nome} email={u.email} atrasados={atrasados} />
          <main className="conteudo">{children}</main>
        </EsperaProvider>
      </div>
    </LancamentoProvider>
  );
}
