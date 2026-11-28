import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { criarAplicacao } from '../src/app.js';
import { Contas, type Perfil } from '../src/contas/contas.js';
import { aplicarMigracoes } from '../src/db/migracoes.js';
import { criarPool } from '../src/db/pool.js';
import { Eventos } from '../src/eventos/eventos.js';
import { Ingressos, type Comprador } from '../src/ingressos/ingressos.js';
import { processarPagamentos } from '../src/ingressos/processar-pagamentos.js';
import { simularPagamento } from '../src/ingressos/simulador.js';

test('gestão protege o painel e aplica check-in e cancelamento aos ingressos dos dois canais', async (t) => {
  const banco = criarPool();
  t.after(() => banco.end());
  await aplicarMigracoes(banco, 'db/migrations');
  const contas = new Contas(banco);
  const eventos = new Eventos(banco);
  const ingressos = new Ingressos(banco);
  const app = criarAplicacao(async () => 'simulado', false, contas, eventos);
  t.after(() => app.close());

  async function sessao(perfil: Perfil) {
    const email = `${randomUUID()}@catraca.test`;
    const senha = 'SenhaDeTeste2026';
    assert.equal(await contas.cadastrar('Conta de teste', email, senha, perfil), true);
    const token = await contas.entrar(email, senha, undefined);
    assert.ok(token);
    const identidade = await contas.identificarSessao(token);
    assert.ok(identidade);
    return { identidade, cookie: `catraca_sid=${token}` };
  }

  const [a, b, p] = await Promise.all([sessao('organizador'), sessao('organizador'), sessao('participante')]);
  const nome = `Sessão operacional ${randomUUID()}`;
  const dados = { nome, inicio: '2099-01-02T20:30', local: 'Teatro', lotacao: 4, precoCentavos: 10000 };
  const evento = await eventos.criar(a.identidade.id, dados);
  const outro = await eventos.criar(b.identidade.id, { ...dados, nome: 'Outro evento' });
  assert.ok(evento && outro);
  assert.ok(await eventos.publicar(evento, a.identidade.id));
  assert.ok(await eventos.publicar(outro, b.identidade.id));

  async function reservar(eventoId: string, comprador: Comprador, final: string) {
    const decisao = simularPagamento(`400000000000${final}`);
    assert.ok(decisao);
    const reserva = await ingressos.reservarIngresso(eventoId, comprador, decisao);
    assert.equal(reserva.tipo, 'reservado');
    return reserva;
  }

  const parceiro = { canal: 'parceiro', email: 'teste@catraca.test' } as const;
  const participante = { canal: 'vitrine', email: p.identidade.email, participanteId: p.identidade.id } as const;
  const primeira = await reservar(evento, participante, '0001');
  const segunda = await reservar(evento, parceiro, '0001');
  assert.equal(await eventos.editar(evento, a.identidade.id, { ...dados, precoCentavos: 15000 }), 'salvo');
  const terceira = await reservar(evento, parceiro, '0001');
  const pendente = await reservar(evento, parceiro, '0003');
  const ingressoOutro = await reservar(outro, parceiro, '0001');
  await banco.query(
    'UPDATE payment_jobs SET due_at = clock_timestamp() WHERE ticket_id = ANY($1::uuid[])',
    [[primeira.ticketId, segunda.ticketId, terceira.ticketId, ingressoOutro.ticketId]],
  );
  await processarPagamentos(banco);

  const url = `/organizador/eventos/${evento}`;
  const get = (caminho: string, cookie = '') => app.inject({ url: caminho, headers: { host: 'localhost', cookie } });
  const gestao = await get(url, a.cookie);
  assert.equal(gestao.statusCode, 200);
  const csrf = /name="csrf" value="([a-f0-9]+)"/.exec(gestao.body)?.[1];
  assert.ok(csrf);

  const post = (acao: string, sessao: string, codigo = '', origem = 'http://localhost') => app.inject({
    url: `${url}/${acao}`, method: 'POST',
    headers: {
      host: 'localhost', origin: origem, cookie: `${sessao}; catraca_csrf=${csrf}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    payload: new URLSearchParams({ csrf, codigo }).toString(),
  });
  assert.match(gestao.body, /<dt>Confirmados<\/dt><dd>3<\/dd>/);
  assert.match(gestao.body, /<dt>Pendentes<\/dt><dd>1<\/dd>/);
  assert.match(gestao.body, /<dt>Vagas disponíveis<\/dt><dd>0<\/dd>/);
  assert.match(gestao.body, /<dt>Receita<\/dt><dd>R\$\s350,00<\/dd>/);
  for (const [cookie, status] of [[b.cookie, 404], [p.cookie, 403], ['', 303]] as const) {
    for (const resposta of [await get(url, cookie), await post('check-in', cookie, primeira.code),
      await post('cancelar', cookie)]) {
      assert.equal(resposta.statusCode, status);
      assert.doesNotMatch(resposta.body, /Sessão operacional|Painel do evento|350,00/);
    }
  }
  assert.equal((await post('check-in', a.cookie, primeira.code, 'http://outra.test')).statusCode, 403);

  assert.match((await post('check-in', a.cookie, 'inexistente')).body, /Ingresso inválido para este evento/);
  assert.match((await post('check-in', a.cookie, ingressoOutro.code)).body, /Ingresso inválido para este evento/);
  assert.match((await post('check-in', a.cookie, pendente.code)).body, /Ingresso não confirmado/);

  const resultados = await Promise.all([post('check-in', a.cookie, primeira.code), post('check-in', a.cookie, primeira.code)]);
  assert.equal(resultados.filter((resposta) => resposta.body.includes('Entrada liberada')).length, 1);
  assert.equal(resultados.filter((resposta) => resposta.body.includes('Ingresso já utilizado')).length, 1);
  const aposCheckIn = await get(url, a.cookie);
  assert.match(aposCheckIn.body, /<dt>Check-ins<\/dt><dd>1<\/dd>/);
  assert.match(aposCheckIn.body, /<dt>Receita<\/dt><dd>R\$\s350,00<\/dd>/);

  const cancelamento = await post('cancelar', a.cookie);
  assert.equal(cancelamento.statusCode, 303);
  assert.equal(cancelamento.headers.location, url);
  assert.equal((await ingressos.buscarIngressoPorId(primeira.ticketId))?.status, 'refunded');
  assert.equal((await ingressos.buscarIngressoPorId(pendente.ticketId))?.status, 'cancelled');
  await banco.query('UPDATE payment_jobs SET due_at = clock_timestamp() WHERE ticket_id = $1', [pendente.ticketId]);
  await processarPagamentos(banco);
  assert.equal((await ingressos.buscarIngressoPorId(pendente.ticketId))?.status, 'cancelled');
  assert.equal((await post('editar', a.cookie)).statusCode, 404);
  assert.equal((await post('publicar', a.cookie)).statusCode, 404);
  assert.ok(!(await eventos.listarPublicados()).some(({ id }) => id === evento));
  const painelCancelado = await get(url, a.cookie);
  assert.match(painelCancelado.body, /Evento cancelado/);
  assert.match(painelCancelado.body, /<dt>Estornados<\/dt><dd>3<\/dd>/);
  assert.match(painelCancelado.body, /<dt>Check-ins<\/dt><dd>0<\/dd>/);
  assert.match(painelCancelado.body, /<dt>Receita<\/dt><dd>R\$\s0,00<\/dd>/);
  assert.doesNotMatch(painelCancelado.body, /Salvar alterações|Publicar evento|Registrar check-in/);
  assert.match((await post('check-in', a.cookie, primeira.code)).body, /role="status">Evento cancelado<\/p>/);
  assert.match((await post('check-in', a.cookie, ingressoOutro.code)).body, /Ingresso inválido para este evento/);
});
