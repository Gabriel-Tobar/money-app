import { Perguntas, type Documento } from '@/componentes/artigo';

export const pt: Documento = {
  chamada: 'O que o Money sabe sobre você, onde isso fica guardado e como você continua no controle.',
  minutos: 5,
  abertura: 'Poucas informações dizem tanto sobre alguém quanto o próprio extrato. O Money foi feito levando isso a sério: os dados ficam em um único arquivo, que só serve para o sistema funcionar para você. Este texto explica onde esse arquivo mora e quem consegue chegar até ele.',
  secoes: [
    {
      id: 'o-que-guardamos', titulo: 'O que o Money guarda',
      resumo: 'seu cadastro e o que você mesmo registra. Nada é coletado às escondidas.',
      texto: <>
        <p>Só existem no sistema as informações que você digita ou importa, mais o mínimo necessário para manter o login funcionando.</p>
        <div className="tabela"><table>
          <thead><tr><th>Informação</th><th>Para que serve</th></tr></thead>
          <tbody>
            <tr><td>Nome e e-mail</td><td>Identificar você no login e no painel.</td></tr>
            <tr><td>Senha</td><td>Proteger o acesso. Só uma versão embaralhada é guardada, que não permite ler a original.</td></tr>
            <tr><td>Lançamentos, contas, cartões, orçamentos, limite do mês e metas</td><td>Calcular saldos, faturas, gráficos, relatórios e quanto ainda dá para gastar.</td></tr>
            <tr><td>Data em que você aceitou os termos</td><td>Registrar o seu consentimento.</td></tr>
            <tr><td>Sessões abertas</td><td>Manter você conectado por até 30 dias em cada navegador.</td></tr>
            <tr><td>Aparelhos com notificação ligada</td><td>Saber para onde mandar os avisos, só se você ligar.</td></tr>
            <tr><td>Assistentes conectados, como o Muse</td><td>Reconhecer o assistente que você autorizou e o que ele pode fazer.</td></tr>
          </tbody>
        </table></div>
      </>,
    },
    {
      id: 'o-que-nao-pedimos', titulo: 'O que nunca é pedido',
      resumo: 'senha do banco, número do cartão e documentos ficam de fora.',
      texto: <>
        <p>O Money não precisa e não tem campo para:</p>
        <ul>
          <li>senha, agência ou número da sua conta no banco;</li>
          <li>número, validade ou código de segurança do cartão;</li>
          <li>CPF, RG ou foto de documento.</li>
        </ul>
        <p>O cadastro de cartão usa só um apelido, o limite e os dias de fechamento e vencimento. Evite colocar dados sensíveis nos campos de descrição e observação.</p>
      </>,
    },
    {
      id: 'onde-ficam', titulo: 'Onde os dados ficam',
      resumo: 'no site, em um arquivo privado na Vercel. No computador, na pasta do próprio Money.',
      texto: <>
        <p>O Money pode ser usado de dois jeitos, e o lugar dos dados muda conforme o seu:</p>
        <ul>
          <li><strong>Pelo site:</strong> tudo fica em um arquivo privado na Vercel, a empresa que hospeda o sistema, com servidor em São Paulo. O arquivo não tem endereço público. Uma cópia por dia da semana é guardada no mesmo lugar, para o caso de algo dar errado.</li>
          <li><strong>Instalado em um computador:</strong> tudo fica na pasta <strong>data</strong> do sistema, sem nenhuma cópia na internet.</li>
        </ul>
        <blockquote>Um arquivo só, em um lugar que você conhece.</blockquote>
        <p>Quem administra a instalação consegue abrir esse arquivo, seja pelo computador, seja pela conta na Vercel. Use o Money de alguém em quem você confia.</p>
      </>,
    },
    {
      id: 'compartilhamento', titulo: 'Com quem é compartilhado',
      resumo: 'com ninguém, além da hospedagem do site e do que você mesmo ligar: notificações e Muse.',
      texto: <>
        <p>O Money não vende, não aluga e não envia seus dados a terceiros por conta própria. Não há anúncios, ferramentas de rastreamento nem análise de comportamento.</p>
        <p>Quando você usa o site, a Vercel guarda o arquivo e processa os acessos, só para o sistema funcionar. No Money instalado em um computador, nem isso acontece.</p>
        <p><strong>Notificações:</strong> se você ligar, os avisos passam pelo serviço do seu navegador, que é da Google, da Apple, da Mozilla ou da Microsoft. O conteúdo vai cifrado e só o seu aparelho consegue ler. Dá para desligar em Configurações.</p>
        <p><strong>Muse:</strong> se você conectar o assistente da Meta, ele consulta o Money para responder na conversa. Gastos, contas, cartões e limites que ele consultar chegam à Meta e seguem as regras de privacidade dela. Você escolhe se ele só vê ou também anota. Ao desconectar em Configurações, ele perde o acesso na hora, mas o que já foi dito na conversa continua lá.</p>
        <p>Seus dados também saem do sistema quando você mesmo exporta um arquivo. A partir daí, o cuidado com esse arquivo é seu.</p>
      </>,
    },
    {
      id: 'seguranca', titulo: 'Como o acesso é protegido',
      resumo: 'senha embaralhada, sessão com validade e separação entre usuários.',
      texto: <>
        <ul>
          <li><strong>Senha:</strong> passa por uma função própria para isso (scrypt), com um tempero diferente para cada pessoa.</li>
          <li><strong>Sessão:</strong> o navegador recebe um código aleatório que vence em 30 dias. O banco guarda apenas um resumo desse código.</li>
          <li><strong>Tentativas:</strong> depois de cinco senhas erradas seguidas, o login pede uma pausa.</li>
          <li><strong>Separação:</strong> toda consulta confere de quem é o registro antes de mostrar ou alterar qualquer coisa.</li>
        </ul>
        <p>Nenhuma proteção é absoluta. O Money não criptografa o arquivo do banco de dados por conta própria, por isso a segurança do computador ou da conta na Vercel importa tanto quanto a do sistema.</p>
      </>,
    },
    {
      id: 'cookies', titulo: 'Cookies e armazenamento no navegador',
      resumo: 'um cookie para o login e outros para lembrar suas escolhas neste navegador.',
      texto: <>
        <p>O Money usa um cookie chamado <strong>money_sessao</strong>, necessário para saber que você entrou. Ele some quando você sai ou quando vence.</p>
        <p>Se você trocar o tema ou o idioma em Configurações, a escolha fica nos cookies <strong>money_tema</strong> e <strong>money_idioma</strong> por até um ano. Eles guardam só essa preferência e nada sobre o seu dinheiro.</p>
        <p>Se você ligar as notificações, o cookie <strong>money_aparelho</strong> lembra por até um ano qual dos seus aparelhos é este, para desligar só ele. O navegador também anota se você dispensou o convite para ligar.</p>
        <p>No site, o cookie <strong>money_gravou</strong> guarda por um minuto e meio o número da sua última gravação, para a página seguinte já mostrar a novidade.</p>
        <p>Durante o cadastro, nome e e-mail ficam guardados temporariamente na aba do navegador. Assim você pode abrir estes termos e voltar sem digitar de novo. A senha não entra nesse rascunho, que é apagado quando a conta é criada ou a aba é fechada.</p>
        <p>O navegador também anota que a animação de abertura já foi vista, para ela aparecer só na primeira visita.</p>
      </>,
    },
    {
      id: 'seus-direitos', titulo: 'Seus direitos',
      resumo: 'a LGPD garante acesso, correção, cópia e exclusão. Quase tudo está em Configurações.',
      texto: <>
        <p>A Lei Geral de Proteção de Dados (Lei nº 13.709/2018) garante uma série de direitos sobre as suas informações. No Money, você mesmo exerce a maior parte deles:</p>
        <ul>
          <li><strong>Acessar:</strong> todos os seus dados aparecem nas telas do sistema.</li>
          <li><strong>Corrigir:</strong> qualquer registro pode ser editado, inclusive nome e e-mail.</li>
          <li><strong>Levar embora:</strong> exporte os lançamentos em planilha ou tudo em um único arquivo.</li>
          <li><strong>Apagar:</strong> exclua registros avulsos ou a conta inteira.</li>
          <li><strong>Retirar o consentimento:</strong> basta apagar a conta.</li>
        </ul>
        <p>Para outros pedidos, fale com quem administra a instalação. Você também pode recorrer à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </>,
    },
    {
      id: 'por-quanto-tempo', titulo: 'Por quanto tempo',
      resumo: 'enquanto a conta existir.',
      texto: <>
        <p>Os registros ficam guardados até você apagá-los. Ao excluir a conta, o perfil, os lançamentos e as sessões são removidos do banco de dados na mesma hora.</p>
        <p>No site, as cópias de segurança automáticas são substituídas nos mesmos dias das semanas seguintes, conforme o sistema é usado. Arquivos que você exportou não são alterados pela exclusão: se guardou algum, apague-o também.</p>
      </>,
    },
    {
      id: 'mudancas', titulo: 'Mudanças neste texto',
      resumo: 'se o tratamento dos dados mudar, este texto muda antes.',
      texto: <p>A data de vigência fica no topo da página. Se algum dia o Money passar a enviar seus dados para mais alguém além do que está aqui, isso precisará ser descrito antes e depender da sua concordância.</p>,
    },
    {
      id: 'perguntas', titulo: 'Perguntas frequentes',
      texto: <Perguntas itens={[
        ['Alguém consegue ver meus gastos?', 'Pelo sistema, só quem entra com o seu e-mail e senha. Quem administra a instalação tem acesso ao arquivo do banco de dados.'],
        ['O Money acessa minha conta no banco?', 'Não. Você digita os lançamentos ou importa um extrato que baixou do banco.'],
        ['O Muse vê tudo o que eu tenho no Money?', 'Só se você conectar. Ele vê lançamentos, contas, cartões, vencimentos e o limite do mês. Senha, e-mail e metas não são enviados.'],
        ['O que acontece com o extrato que eu importo?', 'O arquivo é lido na hora e descartado. Ficam só os lançamentos que você confirmar.'],
        ['Posso usar sem internet?', 'Instalado em um computador, sim. Pelo site, é preciso estar conectado.'],
      ]} />,
    },
  ],
};
