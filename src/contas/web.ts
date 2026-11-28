import { timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { novoToken, type Contas, type Identidade, type Perfil } from './contas.js';

export function cookieToken(requisicao: FastifyRequest, nome: string): string | undefined {
  const prefixo = nome + '=';
  const valor = requisicao.headers.cookie?.split(';').map((parte) => parte.trim())
    .find((parte) => parte.startsWith(prefixo))?.slice(prefixo.length);
  return valor && /^[a-f0-9]{64}$/.test(valor) ? valor : undefined;
}

export function definirCookie(
  requisicao: FastifyRequest, resposta: FastifyReply, nome: string, valor: string, idade: number,
): void {
  const seguro = requisicao.protocol === 'https' ? '; Secure' : '';
  resposta.header('Set-Cookie', `${nome}=${valor}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${idade}${seguro}`);
}

export function tokenFormulario(requisicao: FastifyRequest, resposta: FastifyReply): string {
  const existente = cookieToken(requisicao, 'catraca_csrf');
  if (existente) return existente;
  const token = novoToken();
  definirCookie(requisicao, resposta, 'catraca_csrf', token, 86400);
  return token;
}

export function verificarFormulario(requisicao: FastifyRequest): URLSearchParams | null {
  const origem = `${requisicao.protocol}://${requisicao.host}`;
  const corpo = requisicao.body;
  const cookie = cookieToken(requisicao, 'catraca_csrf');
  if (requisicao.headers.origin !== origem || !(corpo instanceof URLSearchParams) || !cookie) return null;
  const valor = corpo.get('csrf');
  if (!valor || !/^[a-f0-9]{64}$/.test(valor)) return null;
  return timingSafeEqual(Buffer.from(valor), Buffer.from(cookie)) ? corpo : null;
}

export async function exigirPerfil(
  contas: Contas, requisicao: FastifyRequest, resposta: FastifyReply, perfil: Perfil,
): Promise<Identidade | null> {
  const identidade = await contas.identificarSessao(cookieToken(requisicao, 'catraca_sid'));
  if (!identidade) {
    resposta.redirect('/entrar', 303);
    return null;
  }
  if (identidade.role !== perfil) {
    resposta.code(403).send('Acesso restrito.');
    return null;
  }
  return identidade;
}
