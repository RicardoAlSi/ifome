-- Garante UTF-8 na leitura deste arquivo (sem isso o Docker grava "CafÃ©" no lugar de "Café").
SET NAMES utf8mb4;
USE ifome;

-- Dados de exemplo para desenvolvimento. Senha de todos os usuarios de teste: 123456
-- (hash bcrypt gerado com custo 10).

INSERT INTO perfil (nome) VALUES ('ALUNO'), ('CANTINA'), ('GESTAO'), ('BENEFICIO'), ('BALCAO');

INSERT INTO usuario (nome, email, senha_hash, matricula, curso, id_perfil) VALUES
  ('Ana Beatriz Sousa', NULL, '$2b$10$ZZkrIhBBQEywVYq2DxRzM.tkjQ5IAhsj6r/lAea4uJYBneyOenZSm',
   '20251INF0123', 'Técnico em Informática', (SELECT id_perfil FROM perfil WHERE nome = 'ALUNO')),
  ('Equipe da Cantina', 'cantina@ifma.local', '$2b$10$ZZkrIhBBQEywVYq2DxRzM.tkjQ5IAhsj6r/lAea4uJYBneyOenZSm',
   'cantina', NULL, (SELECT id_perfil FROM perfil WHERE nome = 'CANTINA')),
  ('Gestão do Campus', 'gestao@ifma.local', '$2b$10$ZZkrIhBBQEywVYq2DxRzM.tkjQ5IAhsj6r/lAea4uJYBneyOenZSm',
   'gestao', NULL, (SELECT id_perfil FROM perfil WHERE nome = 'GESTAO')),
  ('Atendimento no Balcão', 'balcao@ifma.local', '$2b$10$ZZkrIhBBQEywVYq2DxRzM.tkjQ5IAhsj6r/lAea4uJYBneyOenZSm',
   'balcao', NULL, (SELECT id_perfil FROM perfil WHERE nome = 'BALCAO'));

INSERT INTO categoria (nome) VALUES ('Lanches'), ('Café da manhã'), ('Bebidas');

-- Os estoques reproduzem os estados do protótipo: disponível, "Últimas N" e esgotado.
INSERT INTO produto
  (id_categoria, nome, descricao, preco, horario_inicio, horario_fim, estoque, estoque_minimo) VALUES
  ((SELECT id_categoria FROM categoria WHERE nome = 'Lanches'),
   'Pão de queijo', 'Assado na hora, unidade de 80 g.', 3.50, '07:00', '21:00', 40, 5),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Lanches'),
   'Coxinha', 'Recheio de frango, unidade de 120 g.', 5.00, '09:00', '21:00', 4, 5),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Lanches'),
   'Misto quente', 'Pão de forma, presunto e queijo.', 4.50, '07:00', '21:00', 25, 5),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Café da manhã'),
   'Cuscuz com ovo', 'Cuscuz de milho com ovo mexido.', 6.50, '07:00', '09:30', 0, 3),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Café da manhã'),
   'Tapioca de queijo', 'Tapioca com queijo coalho.', 7.00, '07:00', '09:30', 15, 3),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Bebidas'),
   'Suco de cajá 300 ml', 'Suco natural da fruta.', 4.00, '07:00', '21:00', 5, 5),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Bebidas'),
   'Café com leite', 'Copo de 200 ml.', 3.00, '07:00', '21:00', 30, 5),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Bebidas'),
   'Suco de acerola 300 ml', 'Suco natural da fruta.', 4.00, '07:00', '21:00', 0, 5);

-- Itens feitos "a olho", sem contagem de unidades: a cantina só marca se esgotou.
UPDATE produto SET controla_estoque = FALSE, estoque = 0, estoque_minimo = NULL
 WHERE nome IN ('Cuscuz com ovo', 'Tapioca de queijo', 'Café com leite');
UPDATE produto SET esgotado_manual = TRUE WHERE nome = 'Cuscuz com ovo';

-- Janelas de retirada (15 min, limite de 30 pedidos), alinhadas aos intervalos do campus.
INSERT INTO janela_retirada (hora_inicio, hora_fim, limite_pedidos) VALUES
  ('09:25', '09:40', 30),
  ('09:40', '09:55', 30),
  ('11:50', '12:05', 30),
  ('12:05', '12:20', 30),
  ('12:20', '12:35', 30),
  -- Intervalo da noite (a cantina abre ate 21h).
  ('18:30', '18:45', 30),
  ('18:45', '19:00', 30),
  ('19:30', '19:45', 30),
  ('20:00', '20:15', 30);
