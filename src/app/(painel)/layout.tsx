import type { ReactNode } from 'react';
import { cartoes, categorias, contas, faturas, historicoDeCategorias, origemPadrao, pendentes } from '@/banco/consultas';
import { EsperaProvider } from '@/componentes/espera';
import { LancamentoProvider } from '@/componentes/lancamento';
import { Menu } from '@/componentes/menu';
import { ManterNotificacoes } from '@/componentes/notificacoes';
import { aparelhoAtual } from '@/lib/aparelho';
import { hoje, somarDias } from '@/lib/datas';
import { exigirUsuario } from '@/lib/sessao';
import './painel.css';

export default async function Painel({ children }: { children: ReactNode }) {
  const u = await exigirUsuario();
  const agora = hoje();
  const ultima = origemPadrao(u.id);
  const dados = {
    hoje: agora,
    contas: contas(u.id, agora).map(({ id, nome }) => ({ id, nome })),
    cartoes: cartoes(u.id, agora).map(({ id, nome }) => ({ id, nome })),
    categorias: categorias(u.id).map(({ usos: _, ...c }) => c),
    historico: historicoDeCategorias(u.id),
    origemPadrao: ultima ? ('cartao' in ultima ? `cartao:${ultima.cartao}` : `conta:${ultima.conta}`) : '',
  };
  const atrasados = pendentes(u.id, somarDias(agora, -1)).length + faturas(u.id, agora).filter((f) => f.estado === 'vencida').length;

  const aparelho = await aparelhoAtual(u.id);

  return (
    <LancamentoProvider dados={dados}>
      {aparelho && <ManterNotificacoes endereco={aparelho.endereco} />}
      <div className="painel">
        <EsperaProvider>
          <Menu nome={u.nome} email={u.email} atrasados={atrasados} />
          <main className="conteudo">{children}</main>
        </EsperaProvider>
      </div>
    </LancamentoProvider>
  );
}
