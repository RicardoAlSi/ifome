import type { ApiErrorBody } from "./types";

const TOKEN_KEY = "ifome:token";
export const UNAUTHORIZED_EVENT = "ifome:unauthorized";

// Token JWT guardado no navegador (decisão do plano: localStorage + cabeçalho Bearer).
export const tokenStore = {
  get: (): string | null => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  /** Código de máquina, ex.: JANELA_LOTADA (o backend ainda vai passar a enviar). */
  codigo?: string;
  detalhes?: unknown;

  constructor(status: number, message: string, codigo?: string, detalhes?: unknown) {
    super(message);
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
  }
}

type ApiInit = Omit<RequestInit, "body"> & { json?: unknown };

// Todas as chamadas passam por /api (proxy do Next para o backend).
export async function api<T>(path: string, { json, headers, ...init }: ApiInit = {}): Promise<T> {
  const token = tokenStore.get();
  const finalHeaders = new Headers(headers);
  if (json !== undefined) finalHeaders.set("Content-Type", "application/json");
  if (token) finalHeaders.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers: finalHeaders,
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Verifique sua internet.");
  }

  const body = (await response.json().catch(() => null)) as (T & ApiErrorBody) | null;

  if (!response.ok) {
    // Sessão expirada: limpa o token e avisa o AuthProvider (login não conta, 401 ali é senha errada).
    if (response.status === 401 && !path.startsWith("/auth/login")) {
      tokenStore.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(
      response.status,
      body?.erro ?? "Não foi possível concluir a ação.",
      body?.codigo,
      body?.detalhes,
    );
  }

  return body as T;
}

// Fetcher padrão do SWR: useSWR<Produto[]>("/produtos", fetcher)
export const fetcher = <T>(path: string): Promise<T> => api<T>(path);
