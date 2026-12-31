import Link from 'next/link';
import { Perguntas, type Documento } from '@/componentes/artigo';

export const pt: Documento = {
  chamada: 'As regras para usar o Money, escritas para serem lidas. Cada parte começa com um resumo do que importa.',
  minutos: 6,
  abertura: 'Organizar dinheiro já dá trabalho suficiente. Por isso estes termos dizem de forma direta o que o Money faz, o que ele não faz e o que se espera de quem usa. Ao criar uma conta, você concorda com o que está escrito aqui.',
  secoes: [
    {
      id: 'o-que-e', titulo: 'O que é o Money',
      resumo: 'uma ferramenta para você registrar e entender o próprio dinheiro.',
      texto: <>
        <p>O Money é um sistema de organização financeira pessoal. Nele você registra entradas e gastos, acompanha contas e cartões, define limites por categoria, planeja metas e enxerga tudo isso em gráficos e relatórios.</p>
        <p>Ele funciona em um site, hospedado na Vercel, ou instalado em um computador. Nestes termos, “quem administra a instalação” é a pessoa responsável por esse site ou computador. Muitas vezes, é alguém da sua família ou você.</p>
      </>,
    },
    {
      id: 'sua-conta', titulo: 'Sua conta',
      resumo: 'use dados verdadeiros, guarde bem a senha e não empreste o acesso.',
      texto: <>
        <p>Para usar o sistema você cria uma conta com nome, e-mail e senha. O e-mail serve para identificar você no login. A senha precisa ter pelo menos 8 caracteres.</p>
        <ul>
          <li>Você é responsável pelo que for feito com o seu acesso.</li>
          <li>Se desconfiar que alguém descobriu sua senha, troque-a em Configurações. Isso encerra a sessão em todos os outros navegadores, desliga as notificações dos outros aparelhos e desconecta o Muse.</li>
          <li>Cada conta enxerga apenas os próprios registros. Quem divide o mesmo Money com você não vê seus dados pelo sistema.</li>
        </ul>
        <p>O Money não envia e-mails, portanto não existe recuperação automática de senha. Guarde a sua em um lugar seguro.</p>
      </>,
    },
    {
      id: 'seus-dados', titulo: 'O que você registra é seu',
      resumo: 'os dados pertencem a você, e dá para levar tudo embora quando quiser.',
      texto: <>
        <p>Lançamentos, contas, metas e tudo o mais que você cadastrar continuam sendo seus. Usar o Money não transfere nenhum direito sobre essas informações.</p>
        <blockquote>Seus registros são seus: para consultar, exportar ou apagar.</blockquote>
        <p>Em Configurações você baixa uma planilha com os lançamentos ou um arquivo com todos os dados. Os detalhes de como as informações são tratadas estão nos <Link href="/termos-de-privacidade">Termos de privacidade</Link>.</p>
      </>,
    },
    {
      id: 'o-que-nao-e', titulo: 'O que o Money não é',
      resumo: 'não é banco, não movimenta dinheiro e não dá conselho de investimento.',
      texto: <>
        <p>O Money não é instituição financeira nem de pagamento. Ele não guarda dinheiro, não faz transferências, não paga boletos e não se conecta à sua conta no banco.</p>
        <p>Quando você marca uma conta como paga ou registra o pagamento de uma fatura, isso é uma anotação. O pagamento de verdade precisa ser feito no seu banco.</p>
        <p>Gráficos, previsões e avisos servem para informar. Eles não são consultoria financeira, contábil, tributária ou de investimentos. Para decisões importantes, procure um profissional habilitado.</p>
        <p>O “vermelho” é o limite que você mesmo escolhe para o mês, e não a situação da sua conta no banco. As notificações dependem do seu aparelho e do serviço do navegador e podem atrasar ou não chegar, então não conte só com elas para pagar em dia.</p>
        <p>O Muse é um assistente da Meta, com termos próprios. Ele pode entender errado o que você pediu: confira no Money o que ele anotou.</p>
      </>,
    },
    {
      id: 'calculos', titulo: 'Cálculos e previsões',
      resumo: 'os números dependem do que foi registrado. Confira antes de decidir.',
      texto: <>
        <p>Todo valor mostrado sai dos registros que você fez ou importou. Se faltar um gasto, o saldo do Money ficará diferente do saldo do banco.</p>
        <ul>
          <li><strong>Saldo:</strong> valor inicial da conta, mais o que entrou, menos o que saiu.</li>
          <li><strong>Previsto:</strong> saldo de hoje, mais o que falta receber, menos o que falta pagar no período, incluindo faturas.</li>
          <li><strong>Faturas:</strong> calculadas pelos dias de fechamento e vencimento que você informou. O emissor do cartão pode antecipar ou adiar o fechamento, por exemplo em feriados.</li>
          <li><strong>Extratos importados:</strong> a categoria sugerida é um palpite. Revise a lista antes de confirmar.</li>
        </ul>
      </>,
    },
    {
      id: 'uso-responsavel', titulo: 'Uso responsável',
      resumo: 'use para fins lícitos e respeite os dados das outras pessoas.',
      texto: <>
        <p>Ao usar o Money, você concorda em não:</p>
        <ul>
          <li>tentar acessar a conta ou os registros de outra pessoa;</li>
          <li>burlar o login, os limites de tentativa ou qualquer outra proteção;</li>
          <li>usar o sistema para ocultar, planejar ou registrar atividade ilegal;</li>
          <li>cadastrar dados de terceiros sem ter motivo legítimo para isso.</li>
        </ul>
      </>,
    },
    {
      id: 'copias', titulo: 'Cópias de segurança e disponibilidade',
      resumo: 'existe cópia automática no site, mas ter a sua é sempre mais seguro.',
      texto: <>
        <p>O site depende da Vercel e dos limites do plano gratuito dela. Se eles forem ultrapassados, o Money pode ficar fora do ar por um tempo. No computador, ele está disponível enquanto a máquina estiver ligada e o sistema em execução.</p>
        <p>No site, uma cópia por dia da semana é feita sozinha. No computador, a cópia é com você: feche o Money e guarde a pasta <strong>data</strong> em outro lugar. Nos dois casos, vale baixar todos os seus dados em Configurações de vez em quando.</p>
        <p>O sistema é oferecido como está. Dentro do que a lei permite, quem administra a instalação não responde por perdas causadas por falha do equipamento ou da hospedagem, falta de cópia de segurança ou informação registrada de forma incorreta. Nada aqui retira direitos que a lei garante a você.</p>
      </>,
    },
    {
      id: 'encerramento', titulo: 'Encerrar a conta',
      resumo: 'você apaga quando quiser, e a exclusão é definitiva.',
      texto: <>
        <p>Em Configurações existe a opção de apagar a conta. Ela pede a sua senha e remove o perfil e todos os registros do banco de dados. Não há como desfazer, então exporte antes o que quiser guardar.</p>
      </>,
    },
    {
      id: 'mudancas', titulo: 'Mudanças nestes termos',
      resumo: 'o texto pode ser atualizado, e a data no topo mostra quando.',
      texto: <>
        <p>Estes termos podem mudar quando o sistema mudar. A data de vigência aparece no início da página. Se uma alteração afetar seus direitos, quem administra a instalação deve avisar antes de ela valer.</p>
        <p>Aplicam-se as leis brasileiras, entre elas o Código de Defesa do Consumidor, quando couber, o Marco Civil da Internet e a Lei Geral de Proteção de Dados.</p>
      </>,
    },
    {
      id: 'perguntas', titulo: 'Perguntas frequentes',
      texto: <Perguntas itens={[
        ['O Money cobra alguma coisa?', 'Não há cobrança dentro do sistema. Ele também não pede dados de cartão para pagamento.'],
        ['Posso usar com a minha família?', 'Sim. Cada pessoa cria a própria conta e enxerga só os próprios registros.'],
        ['Se eu marcar um boleto como pago, ele é pago?', 'Não. A marcação só atualiza a sua organização. O pagamento acontece no seu banco.'],
        ['O saldo está diferente do banco. O que faço?', 'Abra Contas, edite a conta e digite o saldo correto de hoje. O Money ajusta a diferença sem criar um gasto falso.'],
        ['Esqueci a senha. E agora?', 'Não existe recuperação por e-mail. Quem administra a instalação tem acesso ao arquivo do banco de dados e pode ajudar.'],
      ]} />,
    },
    {
      id: 'glossario', titulo: 'Glossário',
      texto: <dl>
        <div><dt>Lançamento</dt><dd>Cada registro de dinheiro que entra, sai ou muda de conta.</dd></div>
        <div><dt>Conta fixa</dt><dd>Um lançamento que se repete, como aluguel, salário ou assinatura.</dd></div>
        <div><dt>Fechamento</dt><dd>Dia em que a fatura do cartão para de receber compras. O que vem depois entra na próxima.</dd></div>
        <div><dt>Orçamento</dt><dd>O limite de gasto que você define para uma categoria no mês.</dd></div>
        <div><dt>Instalação</dt><dd>A cópia do Money que está rodando em um site ou computador, junto com o banco de dados dela.</dd></div>
      </dl>,
    },
  ],
};
