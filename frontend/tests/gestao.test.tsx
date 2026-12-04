import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn(), push: vi.fn() }) }));
vi.mock("swr", () => ({
  default: (key: string) => ({
    data: key === "/usuarios/perfis" ? [{ id_perfil: 1, nome: "ALUNO" }, { id_perfil: 2, nome: "CANTINA" }] : [],
    mutate: vi.fn(),
  }),
}));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ logout: vi.fn() }) }));
vi.mock("@/lib/api", async (original) => ({
  ...(await original<typeof import("@/lib/api")>()),
  api: (...args: unknown[]) => api(...args),
}));

import GestaoPage from "@/app/(app)/gestao/page";
import { ApiError } from "@/lib/api";

const fill = () => {
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Maria" } });
  fireEvent.change(screen.getByLabelText("Matrícula"), { target: { value: "20261INF0001" } });
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "senha-de-teste" } });
  fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));
};

describe("cadastro de usuário", () => {
  // Com chaves: uma função devolvida pelo beforeEach seria chamada como limpeza.
  beforeEach(() => {
    api.mockReset();
  });
  afterEach(cleanup);

  it("envia o perfil exibido mesmo sem mexer no campo", async () => {
    api.mockResolvedValue({});
    render(<GestaoPage />);
    fill();
    await waitFor(() => expect(api).toHaveBeenCalled());
    expect(api.mock.calls[0][1].json).toMatchObject({ id_perfil: 1, nome: "Maria" });
  });

  it("diz qual campo a API recusou", async () => {
    api.mockRejectedValue(
      new ApiError(400, "Dados inválidos.", undefined, [{ campo: "body.email", mensagem: "Invalid email" }]),
    );
    render(<GestaoPage />);
    fill();
    expect(await screen.findByText("E-mail: Invalid email")).toBeTruthy();
  });
});
