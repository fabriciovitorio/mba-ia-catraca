import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarAplicacao } from '../src/app.js';

test('a aplicação expõe a página inicial em português', async (t) => {
  const app = criarAplicacao(async () => 'simulado');
  t.after(() => app.close());

  const resposta = await app.inject('/');
  assert.equal(resposta.statusCode, 200);
  assert.match(resposta.headers['content-type'] ?? '', /^text\/html/);
  assert.match(resposta.body, /lang="pt-BR"/);
  assert.match(resposta.body, /<h1>Catraca<\/h1>/);
});

test('a verificação de saúde confirma o modo simulado', async (t) => {
  const app = criarAplicacao(async () => 'simulado');
  t.after(() => app.close());

  const resposta = await app.inject('/health');
  assert.equal(resposta.statusCode, 200);
  assert.deepEqual(resposta.json(), { status: 'ok', gateway: 'simulado' });
});

test('a verificação de saúde retorna 503 quando o banco falha', async (t) => {
  const app = criarAplicacao(async () => {
    throw new Error('Banco indisponível para o teste.');
  });
  t.after(() => app.close());

  const resposta = await app.inject('/health');
  assert.equal(resposta.statusCode, 503);
  assert.deepEqual(resposta.json(), { status: 'indisponível' });
});

test('a verificação de saúde retorna 503 antes da carga inicial', async (t) => {
  const app = criarAplicacao(async () => undefined);
  t.after(() => app.close());

  assert.equal((await app.inject('/health')).statusCode, 503);
});
