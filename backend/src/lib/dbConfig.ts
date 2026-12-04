/** Fuso do campus (o Brasil não tem horário de verão). */
export const SESSION_TIME_ZONE = "-03:00";

/**
 * Bancos na nuvem exigem conexão criptografada. DB_SSL=true liga o TLS conferindo o certificado;
 * DB_CA_CERT recebe o certificado da autoridade do provedor (texto PEM), quando ele usa uma própria.
 * Sem DB_SSL (desenvolvimento local), a conexão continua como antes.
 */
export const dbSslOptions = (env: Record<string, string | undefined>) => {
  if (env.DB_SSL !== "true") return undefined;
  const ca = env.DB_CA_CERT?.replace(/\\n/g, "\n").trim();
  return { rejectUnauthorized: true, ...(ca ? { ca } : {}) };
};

/**
 * Comandos executados em cada conexão nova. O cardápio e os horários usam CURTIME() e
 * CURRENT_DATE, e bancos na nuvem rodam em UTC, por isso o fuso é fixado.
 * DB_ISOLATION=READ-COMMITTED é necessário no TiDB: no padrão dele, a contagem feita depois
 * de um FOR UPDATE não enxergaria o pedido que acabou de ser gravado por outra transação.
 */
export const sessionStatements = (env: Record<string, string | undefined>) => [
  `SET time_zone = '${SESSION_TIME_ZONE}'`,
  ...(env.DB_ISOLATION === "READ-COMMITTED"
    ? ["SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED"]
    : []),
];
