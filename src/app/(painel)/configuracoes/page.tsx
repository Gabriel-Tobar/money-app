import { Download } from 'lucide-react';
import { headers } from 'next/headers';
import Link from 'next/link';
import { escolhas } from '@/banco/aparelhos';
import { CAMINHO_DO_BANCO, NUVEM } from '@/banco/conexao';
import { conexoes } from '@/banco/conexoes';
import { Aparencia } from '@/componentes/aparencia';
import { ApagarConta, Perfil, Senha } from '@/componentes/configuracoes';
import { Muse } from '@/componentes/muse';
import { Notificacoes } from '@/componentes/notificacoes';
import { Folha, Topo } from '@/componentes/pagina';
import { aparelhoAtual } from '@/lib/aparelho';
import { diaDaHora } from '@/lib/datas';
import { enderecoDoSite } from '@/lib/oauth';
import { preferencias, textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Configurações');

export default async function Configuracoes() {
  const u = await exigirUsuario();
  const { t, rico, diaPorExtenso } = await textos();
  const ligadas = conexoes(u.id).map((c) => ({ ...c, desde: diaPorExtenso(diaDaHora(c.criado_em)) }));
  return (
    <>
      <Topo titulo={t('Configurações')} />
      <div className="grade">
        <Folha className="c12" titulo={t('Aparência e idioma')}><Aparencia tema={(await preferencias()).tema} /></Folha>
        <Folha className="c6" titulo={t('Notificações')}><Notificacoes ligado={(await aparelhoAtual(u.id)) !== null} escolhas={escolhas(u.id)} /></Folha>
        <Folha className="c6" titulo={t('Muse no WhatsApp')}><Muse site={NUVEM ? enderecoDoSite(await headers()) : null} conexoes={ligadas} /></Folha>
        <Folha className="c6" titulo={t('Perfil')}><Perfil nome={u.nome} email={u.email} /></Folha>
        <Folha className="c6" titulo={t('Senha')}><Senha /></Folha>
        <Folha className="c6" titulo={t('Seus dados')}>
          <div className="pilha" style={{ gap: 14 }}>
            <p>{t('Baixe os lançamentos em planilha, que abre no Excel, ou tudo em um arquivo só.')}</p>
            <div className="topo-acoes">
              <a className="botao" href="/exportar?formato=csv" download><Download size={17} aria-hidden />{t('Planilha')}</a>
              <a className="botao" href="/exportar?formato=json" download><Download size={17} aria-hidden />{t('Todos os dados')}</a>
            </div>
            <p className="dica" style={{ overflowWrap: 'anywhere' }}>{NUVEM
              ? t('O banco de dados fica em um arquivo privado na Vercel, em São Paulo. Baixe todos os dados de vez em quando para ter a sua própria cópia.')
              : t('O banco de dados fica em {caminho}. Para uma cópia de segurança completa, feche o Money e copie a pasta inteira.', { caminho: CAMINHO_DO_BANCO })}</p>
          </div>
        </Folha>
        <Folha className="c6" titulo={t('Documentos e conta')}>
          <div className="pilha" style={{ gap: 14 }}>
            <p>{rico('Leia os {uso} e os {privacidade}.', { uso: <Link href="/termos-de-uso">{t('Termos de uso')}</Link>, privacidade: <Link href="/termos-de-privacidade">{t('Termos de privacidade')}</Link> })}</p>
            <p>{t('Apagar a conta remove seu perfil e todos os registros, sem volta.')}</p>
            <ApagarConta />
          </div>
        </Folha>
      </div>
    </>
  );
}
