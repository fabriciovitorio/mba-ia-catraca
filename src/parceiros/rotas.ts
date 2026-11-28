import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import type { Ingressos } from '../ingressos/ingressos.js';
import { simularPagamento } from '../ingressos/simulador.js';
import { listarEventosParceiros } from './eventos.js';

export const chaveParceiroDemonstracao = 'catraca-parceiro-demo';

function digest(chave: string) {
  return createHash('sha256').update(chave).digest();
}

function dadosCompra(corpo: unknown) {
  if (!corpo || typeof corpo !== 'object' || !('buyerEmail' in corpo) || !('cardNumber' in corpo)) return null;
  const { buyerEmail, cardNumber } = corpo;
  if (typeof buyerEmail !== 'string' || typeof cardNumber !== 'string' ||
      buyerEmail.length > 254 || buyerEmail.includes('\0') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) return null;

  const pagamento = simularPagamento(cardNumber);
  return pagamento ? { email: buyerEmail, pagamento } : null;
}

export function registrarRotasParceiros(app: FastifyInstance, banco: Pool, ingressos: Ingressos, chave: string): void {
  const esperada = digest(chave);
  app.register(async (api) => {
    api.addHook('onRequest', async (req, res) => {
      const fornecida = req.headers['x-api-key'];
      if (typeof fornecida !== 'string' || !fornecida || !timingSafeEqual(digest(fornecida), esperada)) {
        return res.code(401).send({ error: 'unauthorized' });
      }
    });

    api.setErrorHandler((erro, req, res) => {
      const status = erro && typeof erro === 'object' && 'statusCode' in erro ? erro.statusCode : undefined;
      if (req.method === 'POST' && typeof status === 'number' && status >= 400 && status < 500) {
        return res.code(422).send({ error: 'invalid_request' });
      }
      return res.send(erro);
    });

    api.get('/events', async () => listarEventosParceiros(banco));

    api.post<{ Params: { eventId: string } }>('/events/:eventId/purchases', async (req, res) => {
      const compra = dadosCompra(req.body);
      if (!compra) return res.code(422).send({ error: 'invalid_request' });

      const reserva = await ingressos.reservarIngresso(
        req.params.eventId, { canal: 'parceiro', email: compra.email }, compra.pagamento,
      );
      if (reserva.tipo === 'reservado') {
        return res.code(202).send({ ticketId: reserva.ticketId, code: reserva.code, status: reserva.status });
      }
      if (reserva.tipo === 'esgotado') return res.code(409).send({ error: 'sold_out' });
      return res.code(404).send({ error: 'event_not_available' });
    });

    api.get<{ Params: { ticketId: string } }>('/tickets/:ticketId', async (req, res) => {
      const ingresso = await ingressos.buscarIngressoPorId(req.params.ticketId);
      if (!ingresso) return res.code(404).send({ error: 'ticket_not_found' });
      const { ticketId, code, eventId, status, checkedIn } = ingresso;
      return { ticketId, code, eventId, status, checkedIn };
    });
  }, { prefix: '/api/partner' });
}
