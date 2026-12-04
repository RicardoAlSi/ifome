import { describe, expect, it } from "vitest";
import { dbSslOptions, sessionStatements } from "../src/lib/dbConfig.js";

describe("conexão com o banco", () => {
  it("sem DB_SSL não usa TLS (desenvolvimento local)", () => {
    expect(dbSslOptions({})).toBeUndefined();
  });
  it("com DB_SSL sempre confere o certificado", () => {
    expect(dbSslOptions({ DB_SSL: "true" })).toEqual({ rejectUnauthorized: true });
  });
  it("aceita o certificado do provedor, inclusive em uma linha só", () => {
    const options = dbSslOptions({ DB_SSL: "true", DB_CA_CERT: "-----BEGIN-----\\nabc\\n-----END-----" });
    expect(options?.ca).toBe("-----BEGIN-----\nabc\n-----END-----");
  });
  it("usa o fuso do campus em toda conexão", () => {
    expect(sessionStatements({})).toEqual(["SET time_zone = '-03:00'"]);
  });
  it("liga READ COMMITTED só quando pedido (TiDB)", () => {
    expect(sessionStatements({ DB_ISOLATION: "READ-COMMITTED" })).toContain(
      "SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED",
    );
  });
});
