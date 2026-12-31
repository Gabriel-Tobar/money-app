// Cada item roda uma única vez, em ordem. Para mudar o banco, acrescente um item no fim.
// Valores em centavos. Datas em texto AAAA-MM-DD.
export const MIGRACOES: string[] = [
  `
  CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    senha TEXT NOT NULL,
    termos_aceitos_em TEXT NOT NULL,
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
  ) STRICT;

  CREATE TABLE sessoes (
    token TEXT PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    expira_em INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX sessoes_usuario ON sessoes(usuario_id);

  CREATE TABLE contas (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('corrente','poupanca','dinheiro','investimento','outra')),
    saldo_inicial INTEGER NOT NULL DEFAULT 0,
    cor TEXT NOT NULL,
    somar INTEGER NOT NULL DEFAULT 1,
    arquivada INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE INDEX contas_usuario ON contas(usuario_id);

  CREATE TABLE cartoes (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    limite INTEGER NOT NULL DEFAULT 0,
    dia_fechamento INTEGER NOT NULL CHECK (dia_fechamento BETWEEN 1 AND 31),
    dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
    cor TEXT NOT NULL,
    conta_id INTEGER REFERENCES contas(id) ON DELETE SET NULL,
    arquivado INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE INDEX cartoes_usuario ON cartoes(usuario_id);

  CREATE TABLE categorias (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada','saida')),
    icone TEXT NOT NULL,
    cor TEXT NOT NULL,
    UNIQUE (usuario_id, tipo, nome)
  ) STRICT;

  CREATE TABLE recorrencias (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada','saida')),
    descricao TEXT NOT NULL,
    valor INTEGER NOT NULL CHECK (valor > 0),
    categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
    conta_id INTEGER REFERENCES contas(id),
    cartao_id INTEGER REFERENCES cartoes(id),
    frequencia TEXT NOT NULL CHECK (frequencia IN ('semanal','mensal','anual')),
    inicio TEXT NOT NULL,
    fim TEXT,
    ativa INTEGER NOT NULL DEFAULT 1,
    gerado_ate TEXT,
    CHECK ((conta_id IS NULL) <> (cartao_id IS NULL))
  ) STRICT;
  CREATE INDEX recorrencias_usuario ON recorrencias(usuario_id);

  -- pago_em: dia em que o dinheiro saiu ou entrou. Vazio = ainda pendente.
  -- Compra no cartão já nasce com pago_em = data; o dinheiro só sai da conta no lançamento do tipo 'fatura'.
  CREATE TABLE lancamentos (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada','saida','transferencia','fatura')),
    descricao TEXT NOT NULL,
    valor INTEGER NOT NULL CHECK (valor > 0),
    data TEXT NOT NULL,
    pago_em TEXT,
    categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
    conta_id INTEGER REFERENCES contas(id),
    conta_destino_id INTEGER REFERENCES contas(id),
    cartao_id INTEGER REFERENCES cartoes(id),
    fatura TEXT,
    recorrencia_id INTEGER REFERENCES recorrencias(id) ON DELETE SET NULL,
    parcela_grupo TEXT,
    parcela_num INTEGER,
    parcela_total INTEGER,
    observacao TEXT,
    id_externo TEXT,
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (
      CASE tipo
        WHEN 'transferencia' THEN conta_id IS NOT NULL AND conta_destino_id IS NOT NULL AND conta_id <> conta_destino_id AND cartao_id IS NULL
        WHEN 'fatura' THEN conta_id IS NOT NULL AND cartao_id IS NOT NULL AND fatura IS NOT NULL AND conta_destino_id IS NULL
        ELSE conta_destino_id IS NULL AND ((conta_id IS NOT NULL AND cartao_id IS NULL) OR (conta_id IS NULL AND cartao_id IS NOT NULL AND fatura IS NOT NULL AND pago_em IS NOT NULL))
      END
    )
  ) STRICT;
  CREATE INDEX lancamentos_data ON lancamentos(usuario_id, data);
  CREATE INDEX lancamentos_conta ON lancamentos(conta_id);
  CREATE INDEX lancamentos_destino ON lancamentos(conta_destino_id);
  CREATE INDEX lancamentos_cartao ON lancamentos(cartao_id, fatura);
  CREATE UNIQUE INDEX lancamentos_ocorrencia ON lancamentos(recorrencia_id, data) WHERE recorrencia_id IS NOT NULL;

  CREATE TABLE orcamentos (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    categoria_id INTEGER NOT NULL UNIQUE REFERENCES categorias(id) ON DELETE CASCADE,
    valor INTEGER NOT NULL CHECK (valor > 0)
  ) STRICT;
  CREATE INDEX orcamentos_usuario ON orcamentos(usuario_id);

  CREATE TABLE metas (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    valor INTEGER NOT NULL CHECK (valor > 0),
    prazo TEXT,
    icone TEXT NOT NULL,
    cor TEXT NOT NULL,
    criada_em TEXT NOT NULL
  ) STRICT;
  CREATE INDEX metas_usuario ON metas(usuario_id);

  CREATE TABLE metas_movimentos (
    id INTEGER PRIMARY KEY,
    meta_id INTEGER NOT NULL REFERENCES metas(id) ON DELETE CASCADE,
    valor INTEGER NOT NULL CHECK (valor <> 0),
    data TEXT NOT NULL
  ) STRICT;
  CREATE INDEX metas_movimentos_meta ON metas_movimentos(meta_id);
  `,
  `
  -- Limite do mês: chegar nele é estar no vermelho. Vazio = a pessoa ainda não escolheu.
  ALTER TABLE usuarios ADD COLUMN limite_mensal INTEGER CHECK (limite_mensal > 0);
  ALTER TABLE usuarios ADD COLUMN avisar_gastos INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE usuarios ADD COLUMN avisar_contas INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE usuarios ADD COLUMN avisar_resumo INTEGER NOT NULL DEFAULT 1;

  -- Celulares e computadores que recebem notificação. O endereço é o que o navegador entrega; as chaves cifram o que vai para ele.
  CREATE TABLE aparelhos (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    endereco TEXT NOT NULL UNIQUE,
    chave TEXT NOT NULL,
    segredo TEXT NOT NULL,
    idioma TEXT NOT NULL CHECK (idioma IN ('pt','es','en')),
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
  ) STRICT;
  CREATE INDEX aparelhos_usuario ON aparelhos(usuario_id);

  -- Assistentes ligados à conta, como o Muse. Dos códigos de acesso fica só o resumo.
  CREATE TABLE conexoes (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    anotar INTEGER NOT NULL,
    convite TEXT NOT NULL UNIQUE,
    cliente TEXT NOT NULL,
    acesso TEXT NOT NULL UNIQUE,
    acesso_ate INTEGER NOT NULL,
    renovacao TEXT NOT NULL UNIQUE,
    renovacao_ate INTEGER NOT NULL,
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
  ) STRICT;
  CREATE INDEX conexoes_usuario ON conexoes(usuario_id);

  -- Chaves deste Money, criadas no primeiro uso.
  CREATE TABLE chaves (
    nome TEXT PRIMARY KEY,
    valor TEXT NOT NULL
  ) STRICT;
  `,
];
