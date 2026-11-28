import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { conferirSenha, hashSenha } from './senhas.js';

export type Perfil = 'participante' | 'organizador';
export type Identidade = { id: string; name: string; email: string; role: Perfil };

export const duracaoSessao = 60 * 60 * 24;
export const novoToken = (): string => randomBytes(32).toString('hex');

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export class Contas {
  constructor(private readonly banco: Pool) {}

  async cadastrar(nome: string, email: string, senha: string, perfil: Perfil = 'participante'): Promise<boolean> {
    const { rowCount } = await this.banco.query(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING',
      [randomUUID(), nome, email, await hashSenha(senha), perfil],
    );
    return rowCount === 1;
  }

  async entrar(email: string, senha: string, tokenAnterior: string | undefined): Promise<string | null> {
    const { rows: [usuario] } = await this.banco.query<{id: string; password_hash: string}>(
      'SELECT id, password_hash FROM users WHERE email = $1', [email],
    );
    const hashAusente = '0'.repeat(32) + ':' + '0'.repeat(128);
    const valido = await conferirSenha(senha, usuario?.password_hash ?? hashAusente);
    if (!valido || !usuario) return null;

    const token = novoToken();
    await this.banco.query(
      `WITH revogacao AS (DELETE FROM sessions WHERE token_hash = $1)
       INSERT INTO sessions (token_hash, user_id, expires_at)
       VALUES ($2, $3, now() + $4 * interval '1 second')`,
      [tokenAnterior ? hashToken(tokenAnterior) : null, hashToken(token), usuario.id, duracaoSessao],
    );
    return token;
  }

  async identificarSessao(token: string | undefined): Promise<Identidade | null> {
    if (!token) return null;
    const { rows } = await this.banco.query<Identidade>(
      `SELECT u.id, u.name, u.email, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [hashToken(token)],
    );
    return rows[0] ?? null;
  }

  async sair(token: string | undefined): Promise<void> {
    if (token) await this.banco.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }
}
