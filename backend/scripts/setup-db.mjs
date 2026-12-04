// Carrega o schema e os dados iniciais em um banco na nuvem, UMA única vez.
// Rode em um terminal: as senhas são digitadas por você e não ficam gravadas em lugar nenhum.
import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import bcrypt from "bcrypt";
import mysql from "mysql2/promise";

const USERS = ["20251INF0123", "cantina", "gestao", "balcao"];

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });

const ask = (question, { secret = false, fallback = "" } = {}) =>
  new Promise((resolve) => {
    hidden = false;
    rl.question(`${question}${fallback ? ` [${fallback}]` : ""}: `, (answer) => {
      if (secret) process.stdout.write("\n");
      hidden = false;
      resolve(answer.trim() || fallback);
    });
    hidden = secret;
  });

const sql = (name) => readFile(new URL(`../../database/${name}`, import.meta.url), "utf8");

console.log("\nDados de conexão (botão Connect no painel do banco)\n");
// Host e usuário podem vir na linha de comando; aí basta apertar Enter. A senha, nunca.
const [defaultHost = "", defaultUser = ""] = process.argv.slice(2);
const host = await ask("Host", { fallback: defaultHost });
const port = Number(await ask("Porta", { fallback: "4000" }));
const user = await ask("Usuário", { fallback: defaultUser });
const password = await ask("Senha do banco (não aparece ao digitar)", { secret: true });

let conn;
try {
  conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    ssl: { rejectUnauthorized: true },
    multipleStatements: true,
    charset: "utf8mb4",
  });
} catch (error) {
  console.error(`\nNão consegui conectar: ${error.message}\nConfira host, usuário e senha e rode de novo.`);
  process.exit(1);
}

try {
  const [tables] = await conn.query(
    "SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = 'ifome'",
  );
  if (Number(tables[0].total) > 0) {
    throw new Error("O banco 'ifome' já tem tabelas. Nada foi alterado.");
  }

  console.log("\nCrie uma senha nova para cada acesso do app (mínimo 8 caracteres).\n");
  const hashes = new Map();
  for (const matricula of USERS) {
    let senha = "";
    while (senha.length < 8) senha = await ask(`Senha para "${matricula}"`, { secret: true });
    hashes.set(matricula, await bcrypt.hash(senha, 10));
  }

  console.log("\nCriando tabelas...");
  await conn.query(await sql("schema.sql"));
  console.log("Inserindo cardápio e horários...");
  await conn.query(await sql("seed.sql"));
  // Troca as senhas de teste (públicas no repositório) pelas que você acabou de criar.
  for (const [matricula, hash] of hashes) {
    await conn.execute("UPDATE usuario SET senha_hash = ? WHERE matricula = ?", [hash, matricula]);
  }
  console.log("\nPronto! Banco carregado.");
} catch (error) {
  console.error(`\nFalhou: ${error.message}`);
  process.exitCode = 1;
} finally {
  await conn.end();
  rl.close();
}
