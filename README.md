<div align="center">

<a href="https://money-app-beta-pearl.vercel.app"><img src="src/app/icon.png" alt="Símbolo do Money" width="96"></a>

# Money

### 💚 Seus gastos, suas entradas e seus planos em um lugar só

Anote um gasto em uma linha, acompanhe contas e cartões, defina limites<br>
e veja para onde o dinheiro foi. No laptop e no celular. 📱

[![Abrir o app](https://img.shields.io/badge/🚀_Abrir_o_app-money--app--beta--pearl.vercel.app-0c5c4a?style=for-the-badge&labelColor=0e1613)](https://money-app-beta-pearl.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-16-141414?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-banco_em_um_arquivo-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-São_Paulo-141414?style=flat-square&logo=vercel&logoColor=white)
![Idiomas](https://img.shields.io/badge/idiomas-português_·_español_·_English-009C3B?style=flat-square)

</div>

<picture>
  <source srcset="docs/apresentacao.avif" type="image/avif">
  <img src="docs/apresentacao.jpg" alt="Vídeo de apresentação do Money: a moeda, o tour pelas telas e o app no celular" width="100%">
</picture>

<img src="docs/inicio.jpg" alt="Tela de início do Money, com saldo em contas, entradas, gastos, ritmo de gastos e próximos vencimentos">

## 📖 O que é o Money

O Money é um sistema de organização financeira pessoal, feito para uma família usar junta: cada pessoa tem a própria conta e enxerga só os próprios registros.

Ele **não é banco** e não se conecta a nenhum. Você anota o que entrou e o que saiu, ou importa o extrato que baixou do seu banco, e o Money cuida das contas, dos gráficos e dos avisos.

> As telas deste README usam uma pessoa e valores inventados.

## ✨ O que dá para fazer

| | |
|---|---|
| 🏠 **Início** | Saldo, entradas, gastos e o que sobrou em 7, 30 ou 90 dias, ou no período que você escolher no calendário |
| ⚡ **Lançamento rápido** | Escreva `uber 18,50` ou `tênis 3x de 120 no cartão` e o Money preenche o resto |
| 🔎 **Lançamentos** | Todos os registros com busca, filtros por tipo, categoria e conta |
| 📥 **Importar extrato** | Arquivos OFX e CSV do banco, com categoria sugerida e sem repetir o que já entrou |
| 📅 **Vencimentos** | O que falta pagar e receber, com o que atrasou no topo |
| 🎯 **Orçamento e metas** | Limite por categoria no mês e quanto falta para cada plano |
| 🔁 **Contas fixas** | Aluguel, salário e assinaturas lançados sozinhos |
| 💳 **Cartões** | Faturas, parcelas e limite usado, inclusive das parcelas que ainda vão vencer |
| 📊 **Relatórios** | Comparação por meses, categorias que mais pesam e evolução do saldo |
| 📲 **No celular** | Adicione à tela de início e o Money abre como aplicativo, com a moeda de ícone |
| 🎨 **Do seu jeito** | Tema claro ou escuro, em português, espanhol ou inglês |
| 📤 **Seus dados são seus** | Baixe tudo em planilha ou em um arquivo só, ou apague a conta quando quiser |

## 🖼️ Telas

| 🌙 Tema escuro | 📊 Relatórios |
|---|---|
| <img src="docs/inicio-escuro.jpg" alt="Início no tema escuro"> | <img src="docs/relatorios.jpg" alt="Relatórios com entradas, gastos e evolução do saldo"> |

<div align="center">

**📱 No celular**

<img src="docs/celular-inicio.jpg" alt="Início no celular" width="240">&nbsp;&nbsp;
<img src="docs/celular-lancar.jpg" alt="Novo lançamento no celular" width="240">&nbsp;&nbsp;
<img src="docs/celular-escuro.jpg" alt="Cartões no celular, no tema escuro" width="240">

</div>

## 💻 Rodar no seu computador

Você precisa do [Node.js 24](https://nodejs.org).

```bash
git clone https://github.com/Gabriel-Tobar/money-app.git
cd money-app
npm install
npm run dev
```

Abra [localhost:3000](http://localhost:3000) e crie a sua conta. Não há nada para configurar: o banco nasce sozinho em `data/money.db`.

Quer ver com números antes? Rode `npm run exemplo` e entre com `demo@money.local` e a senha `demonstracao`.

| Comando | Para que serve |
|---|---|
| `npm run dev` | Abre o Money para usar ou programar |
| `npm run build` e `npm start` | Compila e roda a versão final, mais rápida |
| `npm test` | Roda os testes |
| `npm run tipos` | Confere os tipos do TypeScript |
| `npm run exemplo` | Cria uma conta de demonstração com seis meses de movimento |

## 🗄️ Banco de dados

É SQLite, o mesmo arquivo nos dois lugares:

- **💻 No computador:** `data/money.db`. Nada sai da máquina.
- **☁️ Na Vercel:** o disco de lá é temporário, então o arquivo fica, comprimido, em um [Blob](https://vercel.com/docs/vercel-blob) **privado**. O Money busca o arquivo antes de ler e só confirma que salvou depois que o Blob aceitou.

O que acontece quando duas pessoas salvam ao mesmo tempo? A segunda gravação é recusada pelo Blob, o Money traz a versão nova e aplica a mudança por cima. Nenhuma das duas se perde.

Esse desenho serve para **poucas pessoas**. O plano gratuito da Vercel dá 2.000 gravações por mês, somando todo mundo, e bloqueia o armazenamento por 30 dias se passar disso. Por isso o site aceita no máximo 5 contas. Para mais gente, o caminho é um banco com servidor próprio.

O arquivo `data/` nunca vai para o repositório.

## 🔐 Segurança

- 🔑 Senhas embaralhadas com `scrypt`, com um sal diferente para cada pessoa
- 🍪 Sessão em cookie `httpOnly`, com validade de 30 dias. O banco guarda só um resumo do código
- 🧱 Toda consulta confere de quem é o registro antes de mostrar ou alterar
- ⏳ Pausa depois de cinco senhas erradas seguidas
- 📜 [Termos de uso](https://money-app-beta-pearl.vercel.app/termos-de-uso) e [Termos de privacidade](https://money-app-beta-pearl.vercel.app/termos-de-privacidade) nos três idiomas

## 🧭 Por dentro

```
src/
├─ app/            telas: acesso, painel e termos
├─ acoes/          tudo o que grava, chamado pelos formulários
├─ banco/          esquema, consultas e o guardião que sincroniza com a Vercel
├─ componentes/    peças da interface
└─ lib/            datas, dinheiro, idiomas, importação e leitura do texto rápido
testes/            regras de cálculo, idiomas e gravação na nuvem
public/motion/     animação da tela de carregamento
```

Os valores são guardados em centavos e as datas em texto (`AAAA-MM-DD`), para não errar arredondamento nem fuso.

## 🚀 Publicar o seu

1. Faça um fork e importe o repositório na [Vercel](https://vercel.com/new).
2. No projeto, abra **Storage**, crie um **Blob** com acesso **privado** na região de São Paulo (`gru1`) e conecte.
3. Publique de novo. Cada `git push` na `main` atualiza o site.

Para mudar o limite de contas, crie a variável `MONEY_MAX_CONTAS`.

## 💚 Autoria

Criado por **[Gabriel Tobar](https://github.com/Gabriel-Tobar)**.

O código está aqui para consulta e ainda não tem uma licença de uso. Todos os direitos reservados.

<div align="center">
<br>

[![Começar agora](https://img.shields.io/badge/Começar_agora-0c5c4a?style=for-the-badge)](https://money-app-beta-pearl.vercel.app)

<sub>Se gostou do projeto, deixe uma ⭐ no repositório.</sub>

</div>
