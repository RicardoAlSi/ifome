-- Para bancos criados ANTES da separação entre produto com e sem contagem de unidades.
-- Rodar uma única vez; não apaga dados. Bancos novos já nascem assim (schema.sql + seed.sql).
SET NAMES utf8mb4;
USE ifome;

ALTER TABLE produto
  ADD COLUMN controla_estoque BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN esgotado_manual BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE produto SET controla_estoque = FALSE, estoque = 0, estoque_minimo = NULL
 WHERE nome IN ('Cuscuz com ovo', 'Tapioca de queijo', 'Café com leite');
UPDATE produto SET esgotado_manual = TRUE WHERE nome = 'Cuscuz com ovo';
