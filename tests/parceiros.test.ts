import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { criarAplicacao } from '../src/app.js';
import { Contas } from '../src/contas/contas.js';
import { aplicarMigracoes } from '../src/db/migracoes.js';
import { criarPool } from '../src/db/pool.js';
import { Eventos } from '../src/eventos/eventos.js';
import { Ingressos } from '../src/ingressos/ingressos.js';
import { processarPagamentos } from '../src/ingressos/processar-pagamentos.js';
import { simularPagamento } from '../src/ingressos/simulador.js';
import { chaveParceiroDemonstracao, registrarRotasParceiros } from '../src/parceiros/rotas.js';

const dadosEvento = {
  nome: 'Evento da API', inicio: '2099-07-02T18:30', local: 'Auditório',
  lotacao: 5, precoCentavos: 10000,
};

test('API de parceiros autoriza, projeta, compra e preserva a lotação em duas rajadas HTTP', { timeout: 50000 }, async (t) => {
  const banco = criarPool();
  t.after(() => banco.end());
  await aplicarMigracoes(banco, 'db/migrations');
  const app = criarAplicacao(async () => 'simulado');
  t.after(() => app.close());
  const eventos = new Eventos(banco);
  const ingressos = new Ingressos(banco);
  registrarRotasParceiros(app, banco, ingressos, chaveParceiroDemonstracao);
  const origem = await app.listen({ host: '127.0.0.1', port: 0 });
  const base = origem + '/api/partner';

  async function identidade(role: 'organizador' | 'participante') {
    const contas = new Contas(banco);
    const email = `${randomUUID()}@catraca.test`;
    const senha = 'CadastroDemo2026';
    assert.ok(await contas.cadastrar('Pessoa Teste', email, senha, role));
    const usuario = await contas.identificarSessao(await contas.entrar(email, senha, undefined) ?? undefined);
    assert.ok(usuario);
    return usuario;
  }

  const [organizador, participante] = await Promise.all([identidade('organizador'), identidade('participante')]);
  async function evento(lotacao: number, publicar: boolean) {
    const id = await eventos.criar(organizador.id, { ...dadosEvento, lotacao });
    assert.ok(id);
    if (publicar) assert.ok(await eventos.publicar(id, organizador.id));
    return id;
  }

  async function chamar(caminho: string, chave: string | null, corpo?: string) {
    const headers = new Headers();
    if (chave !== null) headers.set('X-Api-Key', chave);
    if (corpo !== undefined) headers.set('Content-Type', 'application/json');
    const resposta = await fetch(base + caminho, { method: corpo === undefined ? 'GET' : 'POST', body: corpo, headers });
    return { status: resposta.status, json: await resposta.json() as unknown };
  }

  const requisicaoCompra = (cartao = '4000000000000001') =>
    JSON.stringify({ buyerEmail: 'parceiro@catraca.test', cardNumber: cartao });
  const compra = (id: string, corpo = requisicaoCompra()) =>
    chamar(`/events/${id}/purchases`, chaveParceiroDemonstracao, corpo);
  const ingresso = (id: string) => chamar(`/tickets/${id}`, chaveParceiroDemonstracao);

  const rascunho = await evento(2, false);
  const publicado = await evento(1, true);
  const cancelado = await evento(3, true);
  assert.ok(await ingressos.cancelarEvento(cancelado, organizador.id));
  const inexistente = randomUUID();

  for (const chave of [null, 'chave-errada']) {
    for (const resposta of [
      await chamar('/events', chave),
      await chamar(`/tickets/${inexistente}`, chave),
      await chamar(`/events/${publicado}/purchases`, chave, '{'),
    ]) {
      assert.deepEqual(resposta, { status: 401, json: { error: 'unauthorized' } });
    }
  }

  async function listar() {
    const resposta = await chamar('/events', chaveParceiroDemonstracao);
    assert.equal(resposta.status, 200);
    assert.ok(Array.isArray(resposta.json));
    return resposta.json as { id: string; startsAt: string; availableSeats: number }[];
  }

  let lista = await listar();
  assert.ok(!lista.some(({ id }) => id === rascunho || id === cancelado));
  assert.deepEqual(lista.find(({ id }) => id === publicado), {
    id: publicado, name: 'Evento da API', startsAt: '2099-07-02T21:30:00.000Z',
    priceCents: 10000, availableSeats: 1,
  });
  assert.deepEqual(await compra(rascunho), { status: 404, json: { error: 'event_not_available' } });
  assert.ok(await eventos.publicar(rascunho, organizador.id));
  assert.equal((await listar()).find(({ id }) => id === rascunho)?.availableSeats, 2);

  for (const id of [cancelado, inexistente, 'id-invalido']) {
    assert.deepEqual(await compra(id, '{'), { status: 422, json: { error: 'invalid_request' } });
    assert.deepEqual(await compra(id), { status: 404, json: { error: 'event_not_available' } });
  }
  assert.deepEqual(await compra(publicado, requisicaoCompra('123')), {
    status: 422, json: { error: 'invalid_request' },
  });
  assert.deepEqual(await compra(publicado, JSON.stringify({ buyerEmail: 'a@', cardNumber: '4000000000000001' })), {
    status: 422, json: { error: 'invalid_request' },
  });

  const ultimaVaga = await compra(publicado, requisicaoCompra('4000000000000004'));
  assert.equal(ultimaVaga.status, 202);
  const ticketParceiro = ultimaVaga.json as { ticketId: string; code: string; status: string };
  assert.equal(typeof ticketParceiro.ticketId, 'string');
  assert.equal(typeof ticketParceiro.code, 'string');
  assert.equal(ticketParceiro.status, 'pending');
  assert.deepEqual(await ingresso(ticketParceiro.ticketId), { status: 200, json: {
    ...ticketParceiro, eventId: publicado, checkedIn: false,
  } });
  const { rows } = await banco.query<{ participant_id: string | null; channel: string }>(
    'SELECT participant_id, channel FROM tickets WHERE id = $1', [ticketParceiro.ticketId],
  );
  assert.deepEqual(rows, [{ participant_id: null, channel: 'parceiro' }]);
  assert.deepEqual(await compra(publicado, '{'), { status: 422, json: { error: 'invalid_request' } });
  assert.deepEqual(await compra(publicado), { status: 409, json: { error: 'sold_out' } });
  assert.equal((await listar()).find(({ id }) => id === publicado)?.availableSeats, 0);

  const pagamento = simularPagamento('4000000000000001');
  assert.ok(pagamento);
  const vitrine = await ingressos.reservarIngresso(rascunho, {
    canal: 'vitrine', participanteId: participante.id, email: participante.email,
  }, pagamento);
  assert.equal(vitrine.tipo, 'reservado');
  assert.deepEqual(await ingresso(vitrine.ticketId), { status: 200, json: {
    ticketId: vitrine.ticketId, code: vitrine.code, eventId: rascunho, status: 'pending', checkedIn: false,
  } });
  assert.deepEqual(await ingresso(inexistente), { status: 404, json: { error: 'ticket_not_found' } });

  const aceitos: string[] = [];
  for (let rodada = 0; rodada < 2; rodada++) {
    const id = await evento(5, true);
    const respostas = await Promise.all(Array.from({ length: 30 }, () => compra(id)));
    const reservas = respostas.filter(({ status }) => status === 202);
    assert.equal(reservas.length, 5);
    assert.equal(respostas.filter(({ status }) => status === 409).length, 25);
    const ingressosRodada = reservas.map(({ json }) => json as { ticketId: string; code: string });
    assert.equal(new Set(ingressosRodada.map(({ code }) => code)).size, 5);
    aceitos.push(...ingressosRodada.map(({ ticketId }) => ticketId));
    lista = await listar();
    assert.equal(lista.find((item) => item.id === id)?.availableSeats, 0);
    t.diagnostic(`Rodada ${rodada + 1}: 5 respostas 202, 25 respostas 409 e zero vagas.`);
  }

  async function esperarStatus(ids: string[], status: string, prazo: number) {
    const limite = performance.now() + prazo;
    do {
      await processarPagamentos(banco);
      const estados = await Promise.all(ids.map(async (id) => (await ingresso(id)).json as { status: string }));
      if (estados.every((item) => item.status === status)) return;
      await setTimeout(100);
    } while (performance.now() < limite);
    assert.fail(`Estado ${status} não observado no prazo.`);
  }
  await esperarStatus([vitrine.ticketId, ...aceitos], 'confirmed', 5000);
  await esperarStatus([ticketParceiro.ticketId], 'declined', 37000);
  assert.equal((await listar()).find(({ id }) => id === publicado)?.availableSeats, 1);
});
