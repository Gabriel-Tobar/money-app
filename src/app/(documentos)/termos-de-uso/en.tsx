import Link from 'next/link';
import { Perguntas, type Documento } from '@/componentes/artigo';

export const en: Documento = {
  chamada: 'The rules for using Money, written to be read. Each part starts with a summary of what matters.',
  minutos: 6,
  abertura: 'Keeping your money in order is enough work already. So these terms say plainly what Money does, what it does not do and what is expected of the people who use it. By creating an account, you agree to what is written here.',
  secoes: [
    {
      id: 'o-que-e', titulo: 'What Money is',
      resumo: 'a tool to record and understand your own money.',
      texto: <>
        <p>Money is a personal finance organiser. You record income and expenses, follow accounts and cards, set limits by category, plan goals and see it all in charts and reports.</p>
        <p>It runs on a website, hosted on Vercel, or installed on a computer. In these terms, “whoever runs the installation” is the person responsible for that website or computer. Often, that is someone in your family or you.</p>
      </>,
    },
    {
      id: 'sua-conta', titulo: 'Your account',
      resumo: 'use real details, keep your password safe and don’t lend your access.',
      texto: <>
        <p>To use the system you create an account with a name, an email and a password. The email identifies you when you log in. The password needs at least 8 characters.</p>
        <ul>
          <li>You are responsible for what is done with your access.</li>
          <li>If you suspect someone found out your password, change it in Settings. That ends the session in every other browser, turns off notifications on your other devices and disconnects Muse.</li>
          <li>Each account sees only its own records. People who share the same Money with you can’t see your data through the system.</li>
        </ul>
        <p>Money doesn’t send emails, so there is no automatic password recovery. Keep yours somewhere safe.</p>
      </>,
    },
    {
      id: 'seus-dados', titulo: 'What you record is yours',
      resumo: 'the data belongs to you, and you can take it with you whenever you like.',
      texto: <>
        <p>Transactions, accounts, goals and everything else you add remain yours. Using Money doesn’t transfer any right over that information.</p>
        <blockquote>Your records are yours: to look up, export or delete.</blockquote>
        <p>In Settings you can download a spreadsheet of your transactions or one file with all your data. How the information is handled is explained in the <Link href="/termos-de-privacidade">Privacy terms</Link>.</p>
      </>,
    },
    {
      id: 'o-que-nao-e', titulo: 'What Money is not',
      resumo: 'it is not a bank, it doesn’t move money and it doesn’t give investment advice.',
      texto: <>
        <p>Money is not a financial or payment institution. It doesn’t hold money, make transfers, pay bills or connect to your bank account.</p>
        <p>When you mark something as paid or record a card bill payment, that is a note. The actual payment has to be made at your bank.</p>
        <p>Charts, forecasts and notices are there to inform. They are not financial, accounting, tax or investment advice. For important decisions, talk to a qualified professional.</p>
        <p>“In the red” refers to the limit you choose for the month, not to the state of your bank account. Notifications depend on your device and on the browser’s service and may be late or never arrive, so don’t rely on them alone to pay on time.</p>
        <p>Muse is an assistant by Meta, with its own terms. It may misunderstand what you asked: check in Money what it added.</p>
      </>,
    },
    {
      id: 'calculos', titulo: 'Calculations and forecasts',
      resumo: 'the numbers depend on what was recorded. Check them before deciding.',
      texto: <>
        <p>Every amount shown comes from the records you made or imported. If an expense is missing, the balance in Money will differ from your bank’s.</p>
        <ul>
          <li><strong>Balance:</strong> the account’s starting amount, plus what came in, minus what went out.</li>
          <li><strong>Expected:</strong> today’s balance, plus what is still to be received, minus what is still to be paid in the period, card bills included.</li>
          <li><strong>Card bills:</strong> worked out from the closing and due days you entered. The card issuer may close a bill earlier or later, for example around holidays.</li>
          <li><strong>Imported statements:</strong> the suggested category is a guess. Review the list before confirming.</li>
        </ul>
      </>,
    },
    {
      id: 'uso-responsavel', titulo: 'Responsible use',
      resumo: 'use it for lawful purposes and respect other people’s data.',
      texto: <>
        <p>By using Money, you agree not to:</p>
        <ul>
          <li>try to access another person’s account or records;</li>
          <li>get around the login, the attempt limits or any other protection;</li>
          <li>use the system to hide, plan or record illegal activity;</li>
          <li>enter other people’s data without a legitimate reason.</li>
        </ul>
      </>,
    },
    {
      id: 'copias', titulo: 'Backups and availability',
      resumo: 'the website makes automatic copies, but keeping your own is always safer.',
      texto: <>
        <p>The website depends on Vercel and the limits of its free plan. If they are exceeded, Money may be offline for a while. On a computer, it is available while the machine is on and the system is running.</p>
        <p>On the website, one copy per day of the week is made automatically. On a computer, backups are up to you: close Money and store the <strong>data</strong> folder somewhere else. In both cases, it is worth downloading all your data in Settings now and then.</p>
        <p>The system is provided as is. To the extent the law allows, whoever runs the installation is not liable for losses caused by equipment or hosting failure, missing backups or information recorded incorrectly. Nothing here removes rights the law guarantees you.</p>
      </>,
    },
    {
      id: 'encerramento', titulo: 'Closing your account',
      resumo: 'you can delete it whenever you like, and it is permanent.',
      texto: <p>Settings has an option to delete your account. It asks for your password and removes your profile and every record from the database. It can’t be undone, so export anything you want to keep first.</p>,
    },
    {
      id: 'mudancas', titulo: 'Changes to these terms',
      resumo: 'the text may be updated, and the date at the top shows when.',
      texto: <>
        <p>These terms may change when the system changes. The effective date is at the top of the page. If a change affects your rights, whoever runs the installation must tell you before it takes effect.</p>
        <p>Brazilian law applies, including the Consumer Protection Code where relevant, the Civil Rights Framework for the Internet and the General Data Protection Law.</p>
      </>,
    },
    {
      id: 'perguntas', titulo: 'Frequently asked questions',
      texto: <Perguntas itens={[
        ['Does Money charge anything?', 'There are no charges inside the system. It doesn’t ask for card details to pay either.'],
        ['Can I use it with my family?', 'Yes. Each person creates their own account and sees only their own records.'],
        ['If I mark a bill as paid, does it get paid?', 'No. The mark only updates your records. The payment happens at your bank.'],
        ['The balance differs from my bank. What do I do?', 'Open Accounts, edit the account and type today’s correct balance. Money adjusts the difference without creating a fake expense.'],
        ['I forgot my password. Now what?', 'There is no recovery by email. Whoever runs the installation has access to the database file and can help.'],
      ]} />,
    },
    {
      id: 'glossario', titulo: 'Glossary',
      texto: <dl>
        <div><dt>Transaction</dt><dd>Each record of money coming in, going out or moving between accounts.</dd></div>
        <div><dt>Recurring item</dt><dd>A transaction that repeats, such as rent, a salary or a subscription.</dd></div>
        <div><dt>Closing day</dt><dd>The day a card bill stops taking purchases. Anything after that goes on the next one.</dd></div>
        <div><dt>Budget</dt><dd>The spending limit you set for a category each month.</dd></div>
        <div><dt>Installation</dt><dd>The copy of Money running on a website or computer, together with its database.</dd></div>
      </dl>,
    },
  ],
};
