export type PanelCodes = { em_preparo: string[]; prontos: string[] };

// Recebe as linhas na ordem em que mudaram de status (mais antigas primeiro).
// Em preparo mantém a ordem da fila; nos prontos, o recém-chamado aparece primeiro.
export const groupPanelCodes = (rows: Array<{ codigo: string; status: string }>): PanelCodes => ({
  em_preparo: rows.filter((r) => r.status === "EM_PREPARO").map((r) => r.codigo),
  prontos: rows
    .filter((r) => r.status === "PRONTO")
    .map((r) => r.codigo)
    .reverse(),
});
