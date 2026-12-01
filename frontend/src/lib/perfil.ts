import type { Usuario } from "./types";

const normalize = (perfil: string) =>
  perfil
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();

export const isGestao = (user: Usuario | null | undefined) => normalize(user?.perfil ?? "") === "GESTAO";
export const isCantina = (user: Usuario | null | undefined) => normalize(user?.perfil ?? "") === "CANTINA";
export const isAluno = (user: Usuario | null | undefined) => normalize(user?.perfil ?? "") === "ALUNO";

export const homePathFor = (user: Usuario | null | undefined) => {
  if (isGestao(user)) return "/gestao";
  if (isCantina(user)) return "/cardapio"; // até existir painel da cantina
  return "/cardapio";
};
