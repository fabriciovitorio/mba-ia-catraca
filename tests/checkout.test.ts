import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { criarAplicacao } from '../src/app.js';
import { Contas } from '../src/contas/contas.js';
import { aplicarMigracoes } from '../src/db/migracoes.js';
import { criarPool } from '../src/db/pool.js';
import { Eventos } from '../src/eventos/eventos.js';
import { Ingressos } from '../src/ingressos/ingressos.js';
import { processarPagamentos } from '../src/ingressos/processar-pagamentos.js';

test('checkout mostra a disponibilidade e somente os ingressos do participante autenticado', async (t) => {
  const banco = criarPool();
  t.after(() => banco.end());
  await aplicarMigracoes(banco, 'db/migrations');
  const contas = new Contas(banco);
  const ingressos = new Ingressos(banco);
  const eventos = new Eventos(banco);
  const app = criarAplicacao(async () => 'simulado', false, contas, eventos, ingressos);
  t.after(() => app.close());

  async function criarSessao(perfil: 'participante' | 'organizador') {
    const email = `${randomUUID()}@catraca.test`;
    const senha = 'SenhaCheckout2026';
    assert.ok(await contas.cadastrar('Pessoa Teste', email, senha, perfil));
    const token = await contas.entrar(email, senha, undefined);
    assert.ok(token);
    const identidade = await contas.identificarSessao(token);
    assert.ok(identidade);
    return { cookie: `catraca_sid=${token}`, id: identidade.id };
  }

  const [comprador, outraPessoa, organizador] = await Promise.all([
    criarSessao('participante'), criarSessao('participante'), criarSessao('organizador'),
  ]);
  const id = await eventos.criar(organizador.id, {
    nome: 'Sessão <especial>', inicio: '2099-02-01T20:00', local: 'Teatro', lotacao: 1, precoCentavos: 1500,
  });
  assert.ok(id);

  const url = `/eventos/${id}/comprar`;
  const get = (rota: string, cookie = '') => app.inject({ url: rota, headers: { host: 'localhost', cookie } });
  assert.equal((await get(url, comprador.cookie)).statusCode, 404);
  assert.ok(await eventos.publicar(id, organizador.id));
  assert.match((await get('/', comprador.cookie)).body, /Comprar ingresso/);
  assert.equal((await get(url)).statusCode, 303);
  assert.equal((await get(url, organizador.cookie)).statusCode, 403);

  const formulario = await get(url, comprador.cookie);
  assert.equal(formulario.statusCode, 200);
  const csrf = /name="csrf" value="([a-f0-9]+)"/.exec(formulario.body)?.[1];
  assert.ok(csrf);
  const postar = (cartao: string, token = csrf) => app.inject({
    method: 'POST', url,
    headers: {
      host: 'localhost',
      origin: 'http://localhost',
      cookie: `${comprador.cookie}; catraca_csrf=${csrf}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    payload: new URLSearchParams({ csrf: token, cartao }).toString(),
  });
  assert.equal((await postar('4000000000000001', 'token-invalido')).statusCode, 403);
  assert.equal((await postar('123')).statusCode, 422);
  assert.equal((await ingressos.listarIngressosDoParticipante(comprador.id)).length, 0);

  const compraRecusada = await postar('4000000000000002');
  assert.equal(compraRecusada.statusCode, 303);
  assert.equal(compraRecusada.headers.location, '/meus-ingressos');
  assert.match((await get('/meus-ingressos', comprador.cookie)).body, /pendente/);
  assert.match((await get('/', comprador.cookie)).body, /Ingressos esgotados/);
  assert.equal((await postar('4000000000000001')).statusCode, 409);

  const processar = async () => {
    await banco.query(`UPDATE payment_jobs SET due_at = now()
      WHERE processed_at IS NULL AND ticket_id IN (SELECT id FROM tickets WHERE event_id = $1)`, [id]);
    await processarPagamentos(banco);
  };
  await processar();
  assert.match((await get('/meus-ingressos', comprador.cookie)).body, /recusado/);
  assert.match((await get('/', comprador.cookie)).body, /Comprar ingresso/);
  assert.equal((await postar('4000000000000001')).statusCode, 303);
  await processar();

  const pagina = await get('/meus-ingressos', comprador.cookie);
  assert.match(pagina.body, /Sessão &lt;especial&gt;/);
  assert.match(pagina.body, /confirmado/);
  assert.match(pagina.body, /Código: <code>[A-F0-9]{24}<\/code>/);
  assert.doesNotMatch((await get('/meus-ingressos', outraPessoa.cookie)).body, /Sessão/);
  assert.equal((await get('/meus-ingressos', organizador.cookie)).statusCode, 403);
});
