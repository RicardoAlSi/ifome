// Tipos que espelham as respostas do backend (backend/src/models).

export type Usuario = {
  id_usuario: number;
  nome: string;
  email: string | null;
  matricula: string | null;
  curso: string | null;
  ativo: boolean;
  criado_em: string;
  id_perfil: number;
  perfil: string;
};

export type LoginResponse = { token: string; usuario: Usuario };

export type Disponibilidade = "DISPONIVEL" | "ULTIMAS_UNIDADES" | "ESGOTADO";

export type Produto = {
  id_produto: number;
  id_categoria: number;
  categoria: string;
  nome: string;
  descricao: string | null;
  /** O MySQL devolve DECIMAL como texto ("3.50"); use toNumber/formatMoney. */
  preco: string;
  foto: string | null;
  horario_inicio: string | null;
  horario_fim: string | null;
  estoque: number;
  estoque_minimo: number | null;
  ativo: boolean;
  disponibilidade: Disponibilidade;
};

export type StatusPedido =
  | "RECEBIDO"
  | "EM_PREPARO"
  | "PRONTO"
  | "ENTREGUE"
  | "CANCELADO"
  | "NAO_RETIRADO";

export const STATUS_LABEL: Record<StatusPedido, string> = {
  RECEBIDO: "Recebido",
  EM_PREPARO: "Em preparo",
  PRONTO: "Pronto para retirada",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
  NAO_RETIRADO: "Não retirado",
};

/** Formato de erro devolvido pelo backend: { erro, codigo?, detalhes? }. */
export type ApiErrorBody = { erro?: string; codigo?: string; detalhes?: unknown };
