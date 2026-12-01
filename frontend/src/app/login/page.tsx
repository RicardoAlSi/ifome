"use client";

import { User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Logo } from "@/components/Logo";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { homePathFor } from "@/lib/perfil";

export default function LoginPage() {
  const { status, user, login } = useAuth();
  const router = useRouter();
  const [matricula, setMatricula] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") router.replace(homePathFor(user));
  }, [status, user, router]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(matricula.trim(), senha);
      // AuthProvider atualiza user; o effect acima redireciona pelo perfil.
    } catch (e) {
      // 401 = credenciais erradas ("" usa o texto padrão); outras falhas (rede, servidor) mostram a mensagem real.
      setError(e instanceof ApiError && e.status !== 401 ? e.message : "");
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col bg-fundo px-4 pt-20 pb-6 shadow-sm">
      <div className="flex flex-col gap-4">
        <Logo />
        <h1 className="text-5xl leading-tight font-extrabold">Bateu a fome?</h1>
        <p className="text-lg text-tinta-suave">
          Peça pelo app e retire na cantina do IFMA no horário que escolher. Pediu, pegou, comeu.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-auto flex flex-col gap-3">
        <Input
          label="Matrícula"
          name="matricula"
          autoComplete="username"
          value={matricula}
          onChange={(e) => setMatricula(e.target.value)}
          required
          maxLength={30}
        />
        <Input
          label="Senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          maxLength={72}
        />

        {error !== null && (
          <Alert tone="error" title="Não foi possível entrar">
            {error || "Confira sua matrícula e senha do SUAP e tente de novo."}
          </Alert>
        )}

        <Button type="submit" variant="secondary" loading={loading} icon={!loading && <User className="size-5" aria-hidden />}>
          {loading ? "Entrando no SUAP…" : "Entrar com SUAP"}
        </Button>
        <p className="text-center text-xs text-tinta-suave">Usamos só seu nome, matrícula e curso, vindos do SUAP.</p>
      </form>
    </main>
  );
}
