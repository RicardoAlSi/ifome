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

export type Perfil = {
  id_perfil: number;
  nome: string;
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
  /** false = sem contagem de unidades (estoque é ignorado). */
  controla_estoque: boolean;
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

export type EstadoJanela = "DISPONIVEL" | "QUASE_LOTADA" | "LOTADA" | "ENCERRADA";

/** Janela de retirada devolvida por GET /janelas?data=. */
export type Janela = {
  id_janela: number;
  hora_inicio: string;
  hora_fim: string;
  limite_pedidos: number;
  ocupadas: number;
  vagas: number;
  estado: EstadoJanela;
  disponivel: boolean;
};

/** Pedido devolvido por POST /pedidos e GET /pedidos/:id. */
export type Pedido = {
  id_pedido: number;
  codigo: string;
  data: string;
  origem: "ONLINE" | "BALCAO";
  status: StatusPedido;
  total: string;
  forma_pagamento: string | null;
  motivo_cancelamento: string | null;
  criado_em: string;
  janela: { id_janela: number; hora_inicio: string; hora_fim: string } | null;
  itens: Array<{ id_produto: number; nome: string; quantidade: number; preco_unitario: string }>;
  historico: Array<{ status: StatusPedido; ocorrido_em: string; motivo: string | null }>;
};

/** Pedido da fila da cantina (GET /pedidos), com o cliente e os itens completos. */
export type PedidoCantina = {
  id_pedido: number;
  codigo: string;
  data: string;
  origem: "ONLINE" | "BALCAO";
  status: StatusPedido;
  total: string;
  forma_pagamento: string | null;
  criado_em: string;
  cliente_nome: string | null;
  cliente_matricula: string | null;
  janela: { id_janela: number; hora_inicio: string; hora_fim: string } | null;
  itens: Array<{ id_produto: number; nome: string; quantidade: number; preco_unitario: string }>;
};

export type TipoMovimentacao = "ENTRADA" | "SAIDA" | "PERDA" | "VENDA";

export type MovimentacaoEstoque = {
  id_movimentacao: number;
  id_produto: number;
  produto: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  motivo: string | null;
  ocorrido_em: string;
  id_pedido: number | null;
  usuario: string;
};

export type EstoqueResponse = {
  produtos: Produto[];
  movimentacoes: MovimentacaoEstoque[];
  movimentacoes_hoje: number;
};

/** Pedido resumido devolvido por GET /pedidos/meus (histórico e pedidos ativos). */
export type PedidoResumo = {
  id_pedido: number;
  codigo: string;
  data: string;
  status: StatusPedido;
  total: string;
  criado_em: string;
  janela: { id_janela: number; hora_inicio: string; hora_fim: string } | null;
  itens: Array<{ id_produto: number; nome: string; quantidade: number }>;
};

/** Códigos de erro do backend que as telas tratam de forma especial. */
export type CodigoErro =
  | "JANELA_LOTADA"
  | "FORA_DA_ANTECEDENCIA"
  | "JANELA_NAO_ENCONTRADA"
  | "ESTOQUE_INSUFICIENTE"
  | "PRODUTO_INDISPONIVEL"
  | "LIMITE_PEDIDOS_ATIVOS"
  | "LIMITE_DIARIO"
  | "PEDIDO_NAO_CANCELAVEL"
  | "MOTIVO_OBRIGATORIO"
  | "USUARIO_DUPLICADO"
  | "PERFIL_INVALIDO";

/** Formato de erro devolvido pelo backend: { erro, codigo?, detalhes? }. */
export type ApiErrorBody = { erro?: string; codigo?: string; detalhes?: unknown };
