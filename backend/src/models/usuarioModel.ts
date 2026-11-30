export class Usuario {
  id_usuario: number | null = null;
  nome = "";
  email: string | null = null;
  senha_hash = "";
  matricula: string | null = null;
  curso: string | null = null;
  ativo = true;
  criado_em: Date | null = null;
  id_perfil = 0;

  constructor(dados?: {
    id_usuario?: number | null;
    nome?: string;
    email?: string | null;
    senha_hash?: string;
    matricula?: string | null;
    curso?: string | null;
    ativo?: boolean;
    criado_em?: Date | null;
    id_perfil?: number;
  }) {
    if (dados) {
      Object.assign(this, dados);
    }
  }

  /** Versão pública (sem o hash da senha). */
  toJSON() {
    return {
      id_usuario: this.id_usuario,
      nome: this.nome,
      email: this.email,
      matricula: this.matricula,
      curso: this.curso,
      ativo: this.ativo,
      criado_em: this.criado_em,
      id_perfil: this.id_perfil,
    };
        }
}
