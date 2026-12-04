"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { api, ApiError, fetcher } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Perfil, Usuario } from "@/lib/types";

type FormState = {
  id_usuario?: number;
  nome: string;
  matricula: string;
  email: string;
  curso: string;
  senha: string;
  id_perfil: string;
  ativo: boolean;
};

const emptyForm = (defaultPerfil = ""): FormState => ({
  nome: "",
  matricula: "",
  email: "",
  curso: "",
  senha: "",
  id_perfil: defaultPerfil,
  ativo: true,
});

const FIELD_LABELS: Record<string, string> = {
  nome: "Nome",
  matricula: "Matrícula",
  email: "E-mail",
  curso: "Curso",
  senha: "Senha",
  id_perfil: "Perfil",
};

/** "Dados inválidos" sozinho não diz o que corrigir: mostra o campo apontado pela API. */
const errorMessage = (err: unknown) => {
  if (!(err instanceof Error)) return "Não foi possível salvar.";
  const detalhes = err instanceof ApiError ? err.detalhes : undefined;
  const first = Array.isArray(detalhes)
    ? (detalhes[0] as { campo?: string; mensagem?: string } | undefined)
    : undefined;
  if (!first?.mensagem) return err.message;
  // A API manda o caminho completo, ex.: "body.id_perfil".
  const label = FIELD_LABELS[first.campo?.split(".").pop() ?? ""];
  return label ? `${label}: ${first.mensagem}` : first.mensagem;
};

export default function GestaoPage() {
  const { logout } = useAuth();
  const { data: perfis } = useSWR<Perfil[]>("/usuarios/perfis", fetcher);
  const { data: usuarios, error, isLoading, mutate } = useSWR<Usuario[]>("/usuarios", fetcher);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const defaultPerfil = useMemo(() => String(perfis?.[0]?.id_perfil ?? ""), [perfis]);
  const editing = form.id_usuario !== undefined;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const startEdit = (u: Usuario) => {
    setFeedback(null);
    setForm({
      id_usuario: u.id_usuario,
      nome: u.nome,
      matricula: u.matricula ?? "",
      email: u.email ?? "",
      curso: u.curso ?? "",
      senha: "",
      id_perfil: String(u.id_perfil),
      ativo: u.ativo,
    });
  };

  const reset = () => {
    setForm(emptyForm(defaultPerfil));
    setFeedback(null);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload: Record<string, unknown> = {
        nome: form.nome.trim(),
        matricula: form.matricula.trim() || null,
        email: form.email.trim() || null,
        curso: form.curso.trim() || null,
        // Sem mexer no campo, o perfil exibido é o padrão: é ele que deve ser enviado.
        id_perfil: Number(form.id_perfil || defaultPerfil),
        ativo: form.ativo,
      };
      if (form.senha) payload.senha = form.senha;

      if (editing && form.id_usuario) {
        await api<Usuario>(`/usuarios/${form.id_usuario}`, { method: "PATCH", json: payload });
        setFeedback({ tone: "success", message: "Usuário atualizado." });
      } else {
        if (!form.senha) {
          setFeedback({ tone: "error", message: "Informe uma senha para o novo usuário." });
          setSaving(false);
          return;
        }
        await api<Usuario>("/usuarios", { method: "POST", json: payload });
        setFeedback({ tone: "success", message: "Usuário criado." });
        setForm(emptyForm(defaultPerfil));
      }
      await mutate();
    } catch (err) {
      setFeedback({ tone: "error", message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Gestão" subtitle="Cadastro e administração de usuários" />

      <div className="flex flex-col gap-3 px-4 pb-8">
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{editing ? "Editar usuário" : "Novo usuário"}</h2>
          {feedback && <Alert tone={feedback.tone === "error" ? "error" : "success"} title={feedback.message} />}
          <form onSubmit={onSubmit} className="flex flex-col gap-3">
            <Input label="Nome" value={form.nome} onChange={(e) => set("nome", e.target.value)} required maxLength={150} />
            <Input label="Matrícula" value={form.matricula} onChange={(e) => set("matricula", e.target.value)} maxLength={30} />
            <Input label="E-mail" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} maxLength={255} />
            <Input label="Curso" value={form.curso} onChange={(e) => set("curso", e.target.value)} maxLength={100} />
            <Input
              label={editing ? "Nova senha (opcional)" : "Senha"}
              type="password"
              value={form.senha}
              onChange={(e) => set("senha", e.target.value)}
              minLength={form.senha ? 6 : undefined}
              maxLength={72}
              required={!editing}
            />
            <label className="flex flex-col gap-1.5 text-sm font-medium text-tinta">
              Perfil
              <select
                className="h-12 rounded-xl border border-tinta-suave/50 bg-superficie px-4 text-base"
                value={form.id_perfil || defaultPerfil}
                onChange={(e) => set("id_perfil", e.target.value)}
                required
              >
                <option value="" disabled>Selecione</option>
                {(perfis ?? []).map((p) => (
                  <option key={p.id_perfil} value={p.id_perfil}>{p.nome}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.ativo} onChange={(e) => set("ativo", e.target.checked)} />
              Usuário ativo
            </label>
            <div className="flex gap-2">
              <Button type="submit" loading={saving}>{editing ? "Salvar" : "Cadastrar"}</Button>
              {editing && <Button type="button" variant="secondary" onClick={reset}>Cancelar</Button>}
            </div>
          </form>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Usuários</h2>
          {isLoading && <p className="text-sm text-tinta-suave">Carregando...</p>}
          {error && <Alert tone="error" title="Não foi possível carregar usuários">{error.message}</Alert>}
          <div className="flex flex-col gap-2">
            {(usuarios ?? []).map((u) => (
              <div key={u.id_usuario} className="rounded-xl border border-borda p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{u.nome}</p>
                    <p className="text-xs text-tinta-suave">
                      {[u.matricula, u.email].filter(Boolean).join(" · ") || "Sem matrícula/e-mail"}
                    </p>
                    <p className="text-xs text-tinta-suave">{u.perfil}{!u.ativo ? " · inativo" : ""}</p>
                  </div>
                  <Button variant="ghost" fullWidth={false} className="h-9 px-3 text-sm" onClick={() => startEdit(u)}>
                    Editar
                  </Button>
                </div>
              </div>
            ))}
            {!isLoading && (usuarios ?? []).length === 0 && (
              <p className="text-sm text-tinta-suave">Nenhum usuário encontrado.</p>
            )}
          </div>
        </Card>

        <Button variant="secondary" onClick={logout}>Sair da conta</Button>
      </div>
    </>
  );
}
