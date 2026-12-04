import "dotenv/config";
import mysql from "mysql2/promise";
import { dbSslOptions, sessionStatements } from "./dbConfig.js";

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: dbSslOptions(process.env),
  // Bancos na nuvem derrubam conexões paradas há poucos minutos: descartamos antes.
  maxIdle: 5,
  idleTimeout: 60_000,
});

db.pool.on("connection", (connection) => {
  for (const statement of sessionStatements(process.env)) connection.query(statement);
});
