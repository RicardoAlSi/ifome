-- Para bancos criados antes dos horarios de 15 em 15 minutos. Nao apaga dados e pode ser
-- rodado mais de uma vez. Bancos novos ja nascem assim (seed.sql).
SET NAMES utf8mb4;
USE ifome;

INSERT IGNORE INTO janela_retirada (hora_inicio, hora_fim, limite_pedidos)
WITH RECURSIVE horarios (inicio) AS (
  SELECT CAST('07:00:00' AS TIME)
  UNION ALL
  SELECT ADDTIME(inicio, '00:15:00') FROM horarios WHERE inicio < '20:45:00'
)
SELECT inicio, ADDTIME(inicio, '00:15:00'), 30 FROM horarios;

-- Os horarios antigos fora da grade (ex.: 09:25, 11:50) sao desativados, nao apagados:
-- pedidos que apontam para eles continuam validos.
UPDATE janela_retirada SET ativa = FALSE WHERE MINUTE(hora_inicio) % 15 <> 0;
