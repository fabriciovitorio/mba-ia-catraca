import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { criarAplicacao } from '../src/app.js';
import { Contas } from '../src/contas/contas.js';
import { aplicarMigracoes } from '../src/db/migracoes.js';
import { criarPool } from '../src/db/pool.js';
import { Eventos } from '../src/eventos/eventos.js';

test('rascunho, validação, publicação e propriedade são aplicados nas rotas', async (t) => {
  const banco = criarPool();
  t.after(() => banco.end());
  await aplicarMigracoes(banco, 'db/migrations');
  const contas = new Contas(banco);
  const app = criarAplicacao(async () => 'simulado', false, contas, new Eventos(banco));
  t.after(() => app.close());

  async function sessao(perfil: 'organizador' | 'participante') {
    const email = `${randomUUID()}@catraca.test`;
    const senha = 'SenhaDeTeste2026';
    await contas.cadastrar('Pessoa Teste', email, senha, perfil);
    const token = await contas.entrar(email, senha, undefined);
    assert.ok(token);
    return `catraca_sid=${token}`;
  }

  const [organizadorA, organizadorB, participante] = await Promise.all([
    sessao('organizador'), sessao('organizador'), sessao('participante'),
  ]);
  const base = '/organizador/eventos';
  const get = (url: string, cookie = '') => app.inject({ url, headers: { host: 'localhost', cookie } });
  const formulario = await get(`${base}/novo`, organizadorA);
  const csrf = /name="csrf" value="([a-f0-9]+)"/.exec(formulario.body)?.[1];
  assert.ok(csrf);
  const post = (url: string, sessao: string, campos: Record<string, string> = {}) => app.inject({
    method: 'POST', url,
    headers: {
      host: 'localhost', origin: 'http://localhost',
      cookie: `${sessao}; catraca_csrf=${csrf}`, 'content-type': 'application/x-www-form-urlencoded',
    },
    payload: new URLSearchParams({ csrf, ...campos }).toString(),
  });

  const dados = { nome: 'Evento de <A>', inicio: '2099-01-02T20:30', local: 'Teatro', lotacao: '5', preco: '12,34' };
  const invalidos = [{ inicio: '2000-01-02T20:30' }, { inicio: '2099-02-31T20:30' },
    { lotacao: '1.5' }, { lotacao: '0' }, { preco: '0' }, { preco: '1,001' }, { local: '' }];
  for (const invalido of invalidos) {
    assert.equal((await post(`${base}/novo`, organizadorA, { ...dados, ...invalido })).statusCode, 422);
  }

  const criado = await post(`${base}/novo`, organizadorA, dados);
  assert.equal(criado.statusCode, 303);
  const url = criado.headers.location;
  assert.ok(url);
  const gestao = await get(url, organizadorA);
  assert.match(gestao.body, /Rascunho/);
  assert.match(gestao.body, /2099-01-02T20:30/);
  assert.doesNotMatch((await get('/')).body, /Evento de/);
  assert.doesNotMatch((await get(base, organizadorB)).body, /Evento de/);
  for (const [cookie, status] of [[organizadorB, 404], [participante, 403], ['', 303]] as const) {
    for (const resposta of [await get(url, cookie), await post(`${url}/editar`, cookie, dados),
      await post(`${url}/publicar`, cookie)]) {
      assert.equal(resposta.statusCode, status);
      assert.doesNotMatch(resposta.body, /Evento de|Teatro/);
    }
  }

  for (const invalido of invalidos) {
    assert.equal((await post(`${url}/editar`, organizadorA, { ...dados, ...invalido })).statusCode, 422);
  }
  assert.equal((await post(`${url}/editar`, organizadorA, { ...dados, preco: '150' })).statusCode, 303);
  assert.equal((await post(`${url}/publicar`, organizadorA)).statusCode, 303);
  const vitrine = await get('/');
  assert.match(vitrine.body, /Evento de &lt;A&gt;/);
  assert.match(vitrine.body, /150,00/);
});
