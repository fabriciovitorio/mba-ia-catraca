import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { Contas } from '../src/contas/contas.js';
import { aplicarMigracoes } from '../src/db/migracoes.js';
import { criarPool } from '../src/db/pool.js';
import { Eventos } from '../src/eventos/eventos.js';
import { Ingressos, type Reserva, type StatusIngresso } from '../src/ingressos/ingressos.js';
import { simularPagamento } from '../src/ingressos/simulador.js';

const dadosEvento = {
  nome: 'Sessão de teste', inicio: '2099-01-02T20:30', local: 'Teatro',
  lotacao: 5, precoCentavos: 10000,
};
const parceiro = { canal: 'parceiro', email: 'parceiro@catraca.test' } as const;

function pagamento(final: string) {
  const valor = simularPagamento('400000000000' + final);
  assert.ok(valor);
  return valor;
}

function reservado(reserva: Reserva) {
  assert.equal(reserva.tipo, 'reservado');
  return reserva;
}

async function preparar() {
  const banco = criarPool();
  await aplicarMigracoes(banco, 'db/migrations');
  const contas = new Contas(banco);
  const email = `${randomUUID()}@catraca.test`;
  const senha = 'SenhaDeTeste2026';
  await contas.cadastrar('Organizador Teste', email, senha, 'organizador');
  const token = await contas.entrar(email, senha, undefined);
  const organizador = await contas.identificarSessao(token ?? undefined);
  assert.ok(organizador);
  const organizadorId = organizador.id;
  const eventos = new Eventos(banco);
  const ingressos = new Ingressos(banco);

  async function criarEvento(lotacao: number, publicar = true) {
    const id = await eventos.criar(organizadorId, { ...dadosEvento, lotacao });
    assert.ok(id);
    if (publicar) assert.equal(await eventos.publicar(id, organizadorId), true);
    return id;
  }

  return { banco, organizador, eventos, ingressos, criarEvento };
}

test('compras concorrentes dos dois canais respeitam a lotação e a edição preserva preços', async (t) => {
  const { banco, organizador, eventos, ingressos, criarEvento } = await preparar();
  t.after(() => banco.end());
  const email = `${randomUUID()}@catraca.test`;
  const contas = new Contas(banco);
  await contas.cadastrar('Participante Teste', email, 'SenhaDeTeste2026');
  const participante = await contas.identificarSessao(await contas.entrar(email, 'SenhaDeTeste2026', undefined) ?? undefined);
  assert.ok(participante);
  const vitrine = { canal: 'vitrine', participanteId: participante.id, email } as const;

  for (let rodada = 0; rodada < 2; rodada++) {
    const eventoId = await criarEvento(5, false);
    assert.equal((await ingressos.reservarIngresso(eventoId, parceiro, pagamento('0003'))).tipo, 'evento-indisponivel');
    assert.equal(await eventos.publicar(eventoId, organizador.id), true);
    const resultados = await Promise.all([
      ingressos.reservarIngresso(eventoId, vitrine, pagamento('0003')),
      ingressos.reservarIngresso(eventoId, parceiro, pagamento('0003')),
    ]);
    const primeiro = reservado(resultados[0]);
    const segundo = reservado(resultados[1]);
    assert.notEqual(primeiro.code, segundo.code);
    assert.equal(primeiro.status, 'pending');
    assert.equal((await ingressos.listarDisponibilidade()).get(eventoId), 3);
    assert.equal(await eventos.editar(eventoId, organizador.id, { ...dadosEvento, lotacao: 1 }), 'lotacao-insuficiente');
    assert.equal(await eventos.editar(eventoId, organizador.id, { ...dadosEvento, lotacao: 6, precoCentavos: 15000 }), 'salvo');
    const novo = reservado(await ingressos.reservarIngresso(eventoId, parceiro, pagamento('0003')));
    assert.equal((await ingressos.buscarIngressoPorId(primeiro.ticketId))?.priceCents, 10000);
    assert.equal((await ingressos.buscarIngressoPorId(novo.ticketId))?.priceCents, 15000);
    assert.ok((await ingressos.listarIngressosDoParticipante(participante.id)).some(
      (ingresso) => ingresso.ticketId === primeiro.ticketId && ingresso.nomeEvento === dadosEvento.nome));
    assert.ok(!(await ingressos.listarIngressosDoParticipante(participante.id)).some(
      (ingresso) => ingresso.ticketId === segundo.ticketId));

    const rajada = await criarEvento(5);
    const compras = await Promise.all(Array.from({ length: 30 }, (_, indice) =>
      ingressos.reservarIngresso(rajada, indice % 2 ? parceiro : vitrine, pagamento('0003'))));
    assert.equal(compras.filter(({ tipo }) => tipo === 'reservado').length, 5);
    assert.equal(compras.filter(({ tipo }) => tipo === 'esgotado').length, 25);
    assert.equal((await ingressos.listarDisponibilidade()).get(rajada), 0);
    const { rows } = await banco.query<{ total: number }>(
      "SELECT count(*)::integer AS total FROM tickets WHERE event_id = $1 AND status IN ('pending', 'confirmed')", [rajada],
    );
    assert.equal(rows[0]?.total, 5);
  }

  const disputa = await criarEvento(2);
  reservado(await ingressos.reservarIngresso(disputa, parceiro, pagamento('0003')));
  const [edicao, compra] = await Promise.all([
    eventos.editar(disputa, organizador.id, { ...dadosEvento, lotacao: 1 }),
    ingressos.reservarIngresso(disputa, vitrine, pagamento('0003')),
  ]);
  if (edicao === 'salvo') {
    assert.equal(compra.tipo, 'esgotado');
  } else {
    assert.equal(edicao, 'lotacao-insuficiente');
    assert.equal(compra.tipo, 'reservado');
  }
  assert.equal((await ingressos.listarDisponibilidade()).get(disputa), 0);
});

test('simulador aplica prazos reais, recupera tarefas após reinício e preserva cancelamento', { timeout: 50000 }, async (t) => {
  const { banco, organizador, eventos, ingressos, criarEvento } = await preparar();
  t.after(() => banco.end());
  let worker: ReturnType<typeof spawn> | undefined;
  const iniciar = () => { worker = spawn(process.execPath, ['dist/src/worker.js'], { stdio: 'inherit' }); };
  const parar = async () => {
    if (!worker || worker.exitCode !== null || worker.signalCode !== null) return;
    const saiu = once(worker, 'exit');
    worker.kill('SIGTERM');
    await saiu;
  };
  t.after(parar);
  iniciar();

  const eventoId = await criarEvento(6);
  const cancelarId = await criarEvento(2);
  for (const invalido of ['', '400000000000001', '4000000000000001\n', '400000000000X001']) {
    assert.equal(simularPagamento(invalido), null);
  }

  async function comprar(id: string, final: string) {
    const inicio = performance.now();
    const { ticketId } = reservado(await ingressos.reservarIngresso(id, parceiro, pagamento(final)));
    assert.equal((await ingressos.buscarIngressoPorId(ticketId))?.status, 'pending');
    return { ticketId, inicio };
  }

  async function verificar(
    compra: Awaited<ReturnType<typeof comprar>>, status: StatusIngresso, minimo: number, maximo: number,
  ) {
    while (performance.now() - compra.inicio <= maximo) {
      const ingresso = await ingressos.buscarIngressoPorId(compra.ticketId);
      if (ingresso?.status === status) {
        const atraso = performance.now() - compra.inicio;
        assert.ok(atraso >= minimo && atraso <= maximo, `prazo observado: ${atraso.toFixed(0)} ms`);
        t.diagnostic(`${status} observado após ${atraso.toFixed(0)} ms`);
        return;
      }
      await setTimeout(60);
    }
    assert.fail(`Ingresso não atingiu ${status} no prazo.`);
  }

  const rapidos = await Promise.all(['0001', '0002', '9999'].map((final) => comprar(eventoId, final)));
  const [aprovado, recusado, desconhecido] = rapidos;
  assert.ok(aprovado && recusado && desconhecido);
  const lentoAprovado = await comprar(eventoId, '0003');
  const lentoRecusado = await comprar(eventoId, '0004');
  const estornado = await comprar(cancelarId, '0001');
  const cancelado = await comprar(cancelarId, '0003');
  const esperasLentas = Promise.all([
    verificar(lentoAprovado, 'confirmed', 30000, 40000),
    verificar(lentoRecusado, 'declined', 30000, 40000),
  ]);
  void esperasLentas.catch(() => {});
  await Promise.all([
    verificar(aprovado, 'confirmed', 2000, 5000),
    verificar(recusado, 'declined', 2000, 5000),
    verificar(desconhecido, 'declined', 2000, 5000),
    verificar(estornado, 'confirmed', 2000, 5000),
  ]);
  assert.equal((await ingressos.listarDisponibilidade()).get(eventoId), 3);
  const inicioCancelamento = performance.now();
  assert.equal(await ingressos.cancelarEvento(cancelarId, organizador.id), true);
  assert.equal((await ingressos.buscarIngressoPorId(estornado.ticketId))?.status, 'refunded');
  assert.equal((await ingressos.buscarIngressoPorId(cancelado.ticketId))?.status, 'cancelled');
  assert.ok(performance.now() - inicioCancelamento <= 10000);
  assert.equal((await ingressos.listarDisponibilidade()).get(cancelarId), 0);
  assert.equal((await ingressos.reservarIngresso(cancelarId, parceiro, pagamento('0001'))).tipo, 'evento-indisponivel');
  assert.equal(await eventos.publicar(cancelarId, organizador.id), false);
  assert.equal(await eventos.editar(cancelarId, organizador.id, dadosEvento), 'indisponivel');
  await parar();
  iniciar();
  await esperasLentas;

  const limite = cancelado.inicio + 40000;
  while (performance.now() <= limite) {
    const { rows } = await banco.query<{ processado: boolean }>(
      'SELECT processed_at IS NOT NULL AS processado FROM payment_jobs WHERE ticket_id = $1', [cancelado.ticketId],
    );
    if (rows[0]?.processado) {
      assert.equal((await ingressos.buscarIngressoPorId(cancelado.ticketId))?.status, 'cancelled');
      assert.equal((await ingressos.buscarIngressoPorId(estornado.ticketId))?.status, 'refunded');
      assert.equal((await ingressos.listarDisponibilidade()).get(eventoId), 4);
      return;
    }
    await setTimeout(60);
  }
  assert.fail('O worker não processou a resposta tardia do ingresso cancelado.');
});
