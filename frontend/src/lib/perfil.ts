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

export const isBalcao = (user: Usuario | null | undefined) => normalize(user?.perfil ?? "") === "BALCAO";

/** Áreas restritas a um perfil. Quem não tem área própria (aluno) usa o restante do app. */
const AREAS = [
  { path: "/gestao", allows: isGestao },
  { path: "/cantina", allows: isCantina },
  { path: "/balcao", allows: isBalcao },
] as const;

export const homePathFor = (user: Usuario | null | undefined) =>
  AREAS.find((area) => area.allows(user))?.path ?? "/cardapio";

const isUnder = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/** true quando o usuário está numa página que não é do perfil dele. */
export const isWrongArea = (user: Usuario | null | undefined, pathname: string): boolean => {
  const own = AREAS.find((area) => area.allows(user));
  if (own) return !isUnder(pathname, own.path);
  return AREAS.some((area) => isUnder(pathname, area.path));
};
