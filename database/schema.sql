CREATE DATABASE IF NOT EXISTS ifome
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ifome;

CREATE TABLE perfil (
  id_perfil INT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  PRIMARY KEY (id_perfil),
  UNIQUE (nome)
) ENGINE=InnoDB;

CREATE TABLE usuario (
  id_usuario INT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(255),
  senha_hash VARCHAR(255) NOT NULL,
  matricula VARCHAR(30),
  curso VARCHAR(100),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_perfil INT NOT NULL,
  PRIMARY KEY (id_usuario),
  UNIQUE (email),
  UNIQUE (matricula),
  CONSTRAINT fk_usuario_perfil
    FOREIGN KEY (id_perfil) REFERENCES perfil (id_perfil)
) ENGINE=InnoDB;

CREATE TABLE categoria (
  id_categoria INT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  ativa BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id_categoria),
  UNIQUE (nome)
) ENGINE=InnoDB;

CREATE TABLE produto (
  id_produto INT NOT NULL AUTO_INCREMENT,
  id_categoria INT NOT NULL,
  nome VARCHAR(150) NOT NULL,
  descricao TEXT,
  preco DECIMAL(10,2) NOT NULL,
  foto VARCHAR(255),
  horario_inicio TIME,
  horario_fim TIME,
  estoque INT NOT NULL DEFAULT 0,
  estoque_minimo INT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  -- FALSE = produto sem contagem de unidades (ex.: cuscuz): estoque é ignorado
  -- e a cantina marca esgotado_manual quando acaba.
  controla_estoque BOOLEAN NOT NULL DEFAULT TRUE,
  esgotado_manual BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id_produto),
  CONSTRAINT fk_produto_categoria
    FOREIGN KEY (id_categoria) REFERENCES categoria (id_categoria),
  CONSTRAINT ck_produto_preco CHECK (preco >= 0),
  CONSTRAINT ck_produto_estoque CHECK (estoque >= 0),
  CONSTRAINT ck_produto_estoque_minimo CHECK (estoque_minimo >= 0),
  CONSTRAINT ck_produto_horario CHECK (horario_fim > horario_inicio)
) ENGINE=InnoDB;

-- Janelas que se repetem todos os dias (ex.: 09:30-09:45).
-- A data fica no pedido: vagas de uma janela = limite - pedidos daquela janela na data.
CREATE TABLE janela_retirada (
  id_janela INT NOT NULL AUTO_INCREMENT,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  limite_pedidos INT NOT NULL DEFAULT 30,
  ativa BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id_janela),
  UNIQUE (hora_inicio),
  CONSTRAINT ck_janela_horario CHECK (hora_fim > hora_inicio),
  CONSTRAINT ck_janela_limite CHECK (limite_pedidos > 0)
) ENGINE=InnoDB;

CREATE TABLE pedido (
  id_pedido INT NOT NULL AUTO_INCREMENT,
  id_usuario INT,                           -- NULL no pedido de balcão
  id_janela INT,                            -- NULL no pedido de balcão
  codigo CHAR(5) NOT NULL,                  -- ex.: A-042
  data DATE NOT NULL DEFAULT (CURRENT_DATE),
  origem ENUM('ONLINE','BALCAO') NOT NULL DEFAULT 'ONLINE',
  status ENUM('RECEBIDO','EM_PREPARO','PRONTO','ENTREGUE','CANCELADO','NAO_RETIRADO')
    NOT NULL DEFAULT 'RECEBIDO',
  total DECIMAL(10,2) NOT NULL,
  forma_pagamento VARCHAR(40),
  motivo_cancelamento TEXT,
  data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pedido),
  UNIQUE KEY uk_codigo_dia (data, codigo),
  KEY idx_pedido_janela_data (id_janela, data, status),
  CONSTRAINT fk_pedido_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario),
  CONSTRAINT fk_pedido_janela
    FOREIGN KEY (id_janela) REFERENCES janela_retirada (id_janela),
  CONSTRAINT ck_pedido_total CHECK (total >= 0),
  -- pedido online precisa ter aluno e janela
  CONSTRAINT ck_pedido_online CHECK (
    origem = 'BALCAO' OR (id_usuario IS NOT NULL AND id_janela IS NOT NULL)
  )
) ENGINE=InnoDB;

CREATE TABLE item_pedido (
  id_pedido INT NOT NULL,
  id_produto INT NOT NULL,
  quantidade INT NOT NULL,
  preco_unitario DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id_pedido, id_produto),
  CONSTRAINT fk_item_pedido_pedido
    FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido),
  CONSTRAINT fk_item_pedido_produto
    FOREIGN KEY (id_produto) REFERENCES produto (id_produto),
  CONSTRAINT ck_item_quantidade CHECK (quantidade > 0),
  CONSTRAINT ck_item_preco CHECK (preco_unitario >= 0)
) ENGINE=InnoDB;

CREATE TABLE movimentacao_estoque (
  id_movimentacao INT NOT NULL AUTO_INCREMENT,
  id_produto INT NOT NULL,
  id_usuario INT NOT NULL,
  id_pedido INT,                            -- preenchido nas baixas por venda
  tipo ENUM('ENTRADA','SAIDA','PERDA','VENDA') NOT NULL,
  quantidade INT NOT NULL,
  motivo TEXT,
  ocorrido_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_movimentacao),
  CONSTRAINT fk_mov_estoque_produto
    FOREIGN KEY (id_produto) REFERENCES produto (id_produto),
  CONSTRAINT fk_mov_estoque_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario),
  CONSTRAINT fk_mov_estoque_pedido
    FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido),
  CONSTRAINT ck_mov_quantidade CHECK (quantidade > 0)
) ENGINE=InnoDB;

CREATE TABLE historico_status_pedido (
  id_historico INT NOT NULL AUTO_INCREMENT,
  id_pedido INT NOT NULL,
  id_usuario INT,
  status ENUM('RECEBIDO','EM_PREPARO','PRONTO','ENTREGUE','CANCELADO','NAO_RETIRADO') NOT NULL,
  ocorrido_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo TEXT,
  PRIMARY KEY (id_historico),
  CONSTRAINT fk_historico_pedido
    FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido),
  CONSTRAINT fk_historico_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
) ENGINE=InnoDB;

CREATE TABLE responsavel_beneficio (
  id_responsavel_beneficio INT NOT NULL AUTO_INCREMENT,
  id_usuario INT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id_responsavel_beneficio),
  UNIQUE (id_usuario),
  CONSTRAINT fk_responsavel_beneficio_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
) ENGINE=InnoDB;

CREATE TABLE beneficio_aluno (
  id_beneficio INT NOT NULL AUTO_INCREMENT,
  id_usuario INT NOT NULL,
  situacao ENUM('COM_DIREITO','SEM_DIREITO','EM_ANALISE') NOT NULL,
  id_responsavel_beneficio INT,
  verificado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_beneficio),
  CONSTRAINT fk_beneficio_aluno_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario),
  CONSTRAINT fk_beneficio_aluno_responsavel
    FOREIGN KEY (id_responsavel_beneficio)
    REFERENCES responsavel_beneficio (id_responsavel_beneficio)
) ENGINE=InnoDB;
