'use client';

import { FileUp } from 'lucide-react';
import { useState } from 'react';
import { importarExtrato, lerArquivoDeExtrato, type LinhaParaImportar } from '@/acoes/lancamentos';
import { Campo, ErroGeral, Janela, useAcao } from './interface';
import { useTextos } from './textos';
import { Selecao, gruposDeOrigem, opcoesDe } from './selecao';

type Opcao = { id: number; nome: string };

export function ImportarExtrato({ contas, cartoes, categorias }: { contas: Opcao[]; cartoes: Opcao[]; categorias: (Opcao & { tipo: string; icone: string; cor: string })[] }) {
  const x = useTextos();
  const { t, comSinal, diaCompleto } = x;
  const [aberta, setAberta] = useState(false);
  const [linhas, setLinhas] = useState<LinhaParaImportar[] | null>(null);
  const [origem, setOrigem] = useState(contas[0] ? `conta:${contas[0].id}` : '');
  const { enviar, executar, erro, pendente, limparErro } = useAcao();
  const fechar = () => { setAberta(false); setLinhas(null); limparErro(); };
  const mudar = (id: string, troca: Partial<LinhaParaImportar>) => setLinhas((l) => l!.map((x) => (x.idExterno === id ? { ...x, ...troca } : x)));
  const escolhidas = linhas?.filter((l) => l.incluir) ?? [];
  const noCartao = origem.startsWith('cartao:');
  const importaveis = linhas?.filter((l) => l.aviso !== 'Já importado') ?? [];

  return (
    <>
      <button type="button" className="botao" onClick={() => setAberta(true)}><FileUp size={17} aria-hidden />{t('Importar extrato')}</button>
      <Janela aberta={aberta} aoFechar={fechar} titulo={t('Importar extrato')} tamanho={linhas ? 'larga' : undefined}>
        {!linhas ? (
          <form className="campos" noValidate onSubmit={enviar(lerArquivoDeExtrato, (dados) => setLinhas(dados ?? []))}>
            <p>{t('Baixe o extrato no site ou app do seu banco, de preferência em OFX. CSV também funciona. Você revisa tudo antes de salvar.')}</p>
            <Campo nome="origem" rotulo={t('De qual conta ou cartão é o extrato?')} erro={erro}>
              {(p) => <Selecao {...p} valor={origem} aoMudar={setOrigem} grupos={gruposDeOrigem(contas, cartoes, x)} />}
            </Campo>
            <Campo nome="arquivo" rotulo={t('Arquivo')} erro={erro}>{(p) => <input {...p} type="file" accept=".ofx,.csv,.txt" className="entrada" style={{ paddingTop: 8 }} />}</Campo>
            <ErroGeral erro={erro} />
            <div className="janela-pe"><button className="botao botao-primario" disabled={pendente}>{pendente ? t('Lendo arquivo') : t('Ler arquivo')}</button></div>
          </form>
        ) : (
          <>
            <p>{linhas.length === 1 ? t('Encontrei 1 lançamento.') : t('Encontrei {n} lançamentos.', { n: linhas.length })} {t('Confira as categorias e desmarque o que não quiser trazer.')}</p>
            <div className="previa">
              <table className="tabela">
                <thead>
                  <tr>
                    <th><input type="checkbox" aria-label={t('Marcar todos')} checked={importaveis.length > 0 && escolhidas.length === importaveis.length} onChange={(e) => setLinhas((l) => l!.map((x) => ({ ...x, incluir: e.target.checked && x.aviso !== 'Já importado' })))} /></th>
                    <th>{t('Data')}</th><th>{t('Descrição')}</th><th>{t('Categoria')}</th><th className="dir">{t('Valor')}</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.idExterno} className={l.incluir ? undefined : 'fora'}>
                      <td><input type="checkbox" aria-label={t('Importar {nome}', { nome: l.descricao })} checked={l.incluir} disabled={l.aviso === 'Já importado'} onChange={(e) => mudar(l.idExterno, { incluir: e.target.checked })} /></td>
                      <td className="num">{diaCompleto(l.data)}</td>
                      <td>{l.descricao}{l.aviso && <small className="dica" style={{ display: 'block' }}>{t(l.aviso)}</small>}</td>
                      <td>
                        <Selecao aria-label={t('Categoria de {nome}', { nome: l.descricao })} valor={String(l.categoriaId ?? '')} disabled={!l.incluir} aoMudar={(v) => mudar(l.idExterno, { categoriaId: Number(v) || null })}
                          grupos={[{ opcoes: [{ valor: '', nome: t('Sem categoria') }, ...opcoesDe(categorias.filter((c) => c.tipo === (l.valor > 0 && !noCartao ? 'entrada' : 'saida')), x)] }]} />
                      </td>
                      <td className={`dir ${l.valor > 0 && l.incluir ? 'bom' : ''}`}>{comSinal(l.valor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ErroGeral erro={erro} />
            <div className="janela-pe">
              <button type="button" className="botao esquerda" onClick={() => setLinhas(null)}>{t('Escolher outro arquivo')}</button>
              <button type="button" className="botao botao-primario" disabled={pendente || escolhidas.length === 0} onClick={() => executar(() => importarExtrato(origem, escolhidas), { aoConcluir: fechar })}>
                {escolhidas.length === 1 ? t('Importar 1 lançamento') : t('Importar {n} lançamentos', { n: escolhidas.length })}
              </button>
            </div>
          </>
        )}
      </Janela>
    </>
  );
}
