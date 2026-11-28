import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { criarAplicacao } from '../src/app.js';
import { Contas } from '../src/contas/contas.js';
import { aplicarMigracoes } from '../src/db/migracoes.js';
import { criarPool } from '../src/db/pool.js';

function primeiroCookie(cabecalho: string | string[] | undefined): string {
  const valor = Array.isArray(cabecalho) ? cabecalho[0] : cabecalho;
  assert.ok(valor);
  return valor.split(';')[0] ?? '';
}

test('cadastro, proteção dos formulários, troca e revogação de sessão', async (t) => {
  const banco = criarPool();
  t.after(() => banco.end());
  await aplicarMigracoes(banco, 'db/migrations');

  const contas = new Contas(banco);
  const app = criarAplicacao(async () => 'simulado', false, contas);
  t.after(() => app.close());

  const origem = 'http://localhost';
  const cadastro = await app.inject({ url: '/cadastro', headers: { host: 'localhost' } });
  const cookieCsrf = primeiroCookie(cadastro.headers['set-cookie']);
  const csrf = /name="csrf" value="([^"]+)"/.exec(cadastro.body)?.[1];
  assert.ok(csrf);
  const email = `${randomUUID()}@catraca.test`;
  const senha = 'SenhaTeste2026';
  const corpo = new URLSearchParams({ nome: 'Pessoa Teste', email, senha, role: 'organizador', csrf });
  const postar = (url: string, opcoes = { origin: origem, cookie: cookieCsrf }) => app.inject({
    method: 'POST', url, headers: {
      host: 'localhost', 'content-type': 'application/x-www-form-urlencoded', ...opcoes,
    }, payload: corpo.toString(),
  });

  assert.equal((await postar('/cadastro', { origin: 'http://outra.test', cookie: cookieCsrf })).statusCode, 403);
  assert.equal((await postar('/cadastro')).statusCode, 303);
  assert.equal((await postar('/cadastro')).statusCode, 422);

  const login = await postar('/entrar');
  assert.equal(login.statusCode, 303);
  assert.match(String(login.headers['set-cookie']), /HttpOnly; SameSite=Lax/);
  const sessao = primeiroCookie(login.headers['set-cookie']);
  const identidade = await contas.identificarSessao(sessao.split('=')[1]);
  assert.equal(identidade?.role, 'participante');

  const novoLogin = await postar('/entrar', { origin: origem, cookie: `${cookieCsrf}; ${sessao}` });
  const novaSessao = primeiroCookie(novoLogin.headers['set-cookie']);
  assert.notEqual(novaSessao, sessao);
  assert.equal(await contas.identificarSessao(sessao.split('=')[1]), null);
  assert.equal((await postar('/sair', { origin: origem, cookie: `${cookieCsrf}; ${novaSessao}` })).statusCode, 303);
  assert.equal(await contas.identificarSessao(novaSessao.split('=')[1]), null);

  const tokenExpirado = await contas.entrar(email, senha, undefined);
  assert.ok(tokenExpirado);
  await banco.query("UPDATE sessions SET expires_at = now() - interval '1 second' WHERE user_id = $1", [identidade?.id]);
  assert.equal(await contas.identificarSessao(tokenExpirado), null);
});
