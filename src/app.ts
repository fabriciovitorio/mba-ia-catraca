import type { Eventos } from './eventos/eventos.js';
import { vitrine } from './eventos/paginas.js';
import { registrarRotasEventos } from './eventos/rotas.js';
import { registrarRotasContas } from './contas/rotas.js';
import type { Contas } from './contas/contas.js';
import Fastify, { type FastifyInstance } from 'fastify';

export function criarAplicacao(
  consultarGateway: () => Promise<string | undefined>,
  registrarLogs = false,
  contas?: Contas,
  eventos?: Eventos,
): FastifyInstance {
  const app = Fastify({ logger: registrarLogs });

  if (contas) {
    registrarRotasContas(app, contas, eventos ? async () => vitrine(await eventos.listarPublicados()) : undefined);
    if (eventos) registrarRotasEventos(app, contas, eventos);
  } else app.get('/', async (_requisicao, resposta) => {
    return resposta.type('text/html; charset=utf-8').send(
      '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Catraca</title><h1>Catraca</h1></html>',
    );
  });

  app.get('/health', async (requisicao, resposta) => {
    try {
      const gateway = await consultarGateway();
      if (gateway === 'simulado') {
        return { status: 'ok', gateway };
      }
    } catch (erro) {
      requisicao.log.error({ err: erro }, 'Falha ao consultar a saúde do banco.');
    }

    return resposta.code(503).send({ status: 'indisponível' });
  });

  return app;
}
