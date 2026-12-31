import { Perguntas, type Documento } from '@/componentes/artigo';

export const en: Documento = {
  chamada: 'What Money knows about you, where it is kept and how you stay in control.',
  minutos: 5,
  abertura: 'Few things say as much about a person as their bank statement. Money was built with that in mind: the data lives in a single file that exists only so the system can work for you. This text explains where that file is and who can reach it.',
  secoes: [
    {
      id: 'o-que-guardamos', titulo: 'What Money keeps',
      resumo: 'your sign-up details and what you record yourself. Nothing is collected behind your back.',
      texto: <>
        <p>The system only holds the information you type or import, plus the minimum needed to keep you logged in.</p>
        <div className="tabela"><table>
          <thead><tr><th>Information</th><th>What it is for</th></tr></thead>
          <tbody>
            <tr><td>Name and email</td><td>Identifying you at login and in the panel.</td></tr>
            <tr><td>Password</td><td>Protecting your access. Only a scrambled version is stored, and the original can’t be read from it.</td></tr>
            <tr><td>Transactions, accounts, cards, budgets, monthly limit and goals</td><td>Working out balances, card bills, charts, reports and how much is left to spend.</td></tr>
            <tr><td>The date you accepted the terms</td><td>Recording your consent.</td></tr>
            <tr><td>Open sessions</td><td>Keeping you logged in for up to 30 days in each browser.</td></tr>
            <tr><td>Devices with notifications on</td><td>Knowing where to send alerts, only if you turn them on.</td></tr>
            <tr><td>Connected assistants, such as Muse</td><td>Recognising the assistant you authorised and what it can do.</td></tr>
          </tbody>
        </table></div>
      </>,
    },
    {
      id: 'o-que-nao-pedimos', titulo: 'What is never asked for',
      resumo: 'bank passwords, card numbers and ID documents stay out.',
      texto: <>
        <p>Money doesn’t need and has no field for:</p>
        <ul>
          <li>your bank password, branch or account number;</li>
          <li>a card’s number, expiry date or security code;</li>
          <li>the number or a photo of an ID document.</li>
        </ul>
        <p>Adding a card takes only a nickname, the limit and the closing and due days. Avoid putting sensitive details in the description and note fields.</p>
      </>,
    },
    {
      id: 'onde-ficam', titulo: 'Where the data lives',
      resumo: 'on the website, in a private file on Vercel. On a computer, in Money’s own folder.',
      texto: <>
        <p>Money can be used in two ways, and where the data lives depends on yours:</p>
        <ul>
          <li><strong>On the website:</strong> everything is in a private file on Vercel, the company that hosts the system, on a server in São Paulo. The file has no public address. One copy per day of the week is kept in the same place, in case something goes wrong.</li>
          <li><strong>Installed on a computer:</strong> everything is in the system’s <strong>data</strong> folder, with no copy on the internet.</li>
        </ul>
        <blockquote>One file, in a place you know.</blockquote>
        <p>Whoever runs the installation can open that file, from the computer or from the Vercel account. Use the Money of someone you trust.</p>
      </>,
    },
    {
      id: 'compartilhamento', titulo: 'Who it is shared with',
      resumo: 'no one, apart from the website’s hosting and what you turn on yourself: notifications and Muse.',
      texto: <>
        <p>Money doesn’t sell, rent or send your data to third parties on its own. There are no ads, tracking tools or behaviour analytics.</p>
        <p>When you use the website, Vercel stores the file and handles the requests, only so the system can work. With Money installed on a computer, not even that happens.</p>
        <p><strong>Notifications:</strong> if you turn them on, alerts go through your browser’s service, run by Google, Apple, Mozilla or Microsoft. The content is encrypted and only your device can read it. You can turn them off in Settings.</p>
        <p><strong>Muse:</strong> if you connect Meta’s assistant, it checks Money to answer in the chat. The expenses, accounts, cards and limits it reads reach Meta and follow Meta’s privacy rules. You choose whether it only views or also adds. When you disconnect it in Settings it loses access right away, but what was already said in the chat stays there.</p>
        <p>Your data also leaves the system when you export a file yourself. From then on, looking after that file is up to you.</p>
      </>,
    },
    {
      id: 'seguranca', titulo: 'How access is protected',
      resumo: 'scrambled password, sessions that expire and separation between users.',
      texto: <>
        <ul>
          <li><strong>Password:</strong> goes through a function made for this (scrypt), with a different salt for each person.</li>
          <li><strong>Session:</strong> the browser gets a random code that expires in 30 days. The database keeps only a digest of that code.</li>
          <li><strong>Attempts:</strong> after five wrong passwords in a row, the login asks for a pause.</li>
          <li><strong>Separation:</strong> every query checks who owns a record before showing or changing anything.</li>
        </ul>
        <p>No protection is absolute. Money doesn’t encrypt the database file itself, so the security of the computer or of the Vercel account matters as much as the system’s.</p>
      </>,
    },
    {
      id: 'cookies', titulo: 'Cookies and browser storage',
      resumo: 'one cookie for the login and others to remember your choices in this browser.',
      texto: <>
        <p>Money uses a cookie called <strong>money_sessao</strong>, needed to know that you are logged in. It goes away when you log out or when it expires.</p>
        <p>If you change the theme or the language in Settings, the choice is kept in the <strong>money_tema</strong> and <strong>money_idioma</strong> cookies for up to a year. They hold only that preference and nothing about your money.</p>
        <p>If you turn on notifications, the <strong>money_aparelho</strong> cookie remembers for up to a year which of your devices this is, so that only this one is turned off. The browser also notes if you dismissed the invitation to turn them on.</p>
        <p>On the website, the <strong>money_gravou</strong> cookie keeps the number of your last save for a minute and a half, so the next page already shows it.</p>
        <p>During sign-up, your name and email are kept temporarily in the browser tab, so you can open these terms and come back without typing them again. The password is never part of that draft, which is erased when the account is created or the tab is closed.</p>
        <p>The browser also notes that you have already seen the opening animation, so it only plays on the first visit.</p>
      </>,
    },
    {
      id: 'seus-direitos', titulo: 'Your rights',
      resumo: 'the law guarantees access, correction, copies and deletion. Almost all of it is in Settings.',
      texto: <>
        <p>Brazil’s General Data Protection Law (Law 13.709/2018) guarantees a number of rights over your information. In Money, you exercise most of them yourself:</p>
        <ul>
          <li><strong>Access:</strong> all your data appears on the system’s screens.</li>
          <li><strong>Correct:</strong> any record can be edited, including your name and email.</li>
          <li><strong>Take it with you:</strong> export your transactions as a spreadsheet or everything in one file.</li>
          <li><strong>Delete:</strong> remove single records or the whole account.</li>
          <li><strong>Withdraw consent:</strong> just delete the account.</li>
        </ul>
        <p>For other requests, talk to whoever runs the installation. You can also contact Brazil’s National Data Protection Authority (ANPD).</p>
      </>,
    },
    {
      id: 'por-quanto-tempo', titulo: 'For how long',
      resumo: 'as long as the account exists.',
      texto: <>
        <p>Records are kept until you delete them. When you delete the account, your profile, transactions and sessions are removed from the database right away.</p>
        <p>On the website, automatic backups are replaced on the same days of the following weeks, as the system is used. Deleting the account doesn’t affect files you exported: if you kept any, delete them too.</p>
      </>,
    },
    {
      id: 'mudancas', titulo: 'Changes to this text',
      resumo: 'if the way data is handled changes, this text changes first.',
      texto: <p>The effective date is at the top of the page. If Money ever starts sending your data to anyone beyond what is listed here, that will have to be described first and depend on your consent.</p>,
    },
    {
      id: 'perguntas', titulo: 'Frequently asked questions',
      texto: <Perguntas itens={[
        ['Can anyone see my expenses?', 'Through the system, only someone who logs in with your email and password. Whoever runs the installation has access to the database file.'],
        ['Does Money access my bank account?', 'No. You type in transactions or import a statement you downloaded from the bank.'],
        ['Does Muse see everything I have in Money?', 'Only if you connect it. It sees transactions, accounts, cards, due dates and the monthly limit. Your password, email and goals are not sent.'],
        ['What happens to the statement I import?', 'The file is read on the spot and discarded. Only the transactions you confirm are kept.'],
        ['Can I use it without internet?', 'Installed on a computer, yes. On the website, you need to be connected.'],
      ]} />,
    },
  ],
};
