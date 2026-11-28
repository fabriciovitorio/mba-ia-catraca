import { randomBytes, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { emTransacao } from '../db/transacao.js';
import { contarOcupados } from './ocupacao.js';
import type { PagamentoSimulado } from './simulador.js';

export type StatusIngresso = 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'refunded';

export type Comprador =
  | { canal: 'vitrine'; email: string; participanteId: string }
  | { canal: 'parceiro'; email: string };

export type Ingresso = {
  ticketId: string;
  code: string;
  eventId: string;
  status: StatusIngresso;
  checkedIn: boolean;
  priceCents: number;
};

export type Reserva =
  | { tipo: 'reservado'; ticketId: string; code: string; status: 'pending' }
  | { tipo: 'evento-indisponivel' | 'esgotado' };

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const camposIngresso = `t.id AS "ticketId", t.code, t.event_id AS "eventId", t.status,
  t.checked_in_at IS NOT NULL AS "checkedIn", t.price_cents AS "priceCents"`;

export class Ingressos {
  constructor(private readonly banco: Pool) {}

  async reservarIngresso(eventoId: string, comprador: Comprador, pagamento: PagamentoSimulado): Promise<Reserva> {
    if (!uuid.test(eventoId)) return { tipo: 'evento-indisponivel' };

    return emTransacao(this.banco, async (cliente) => {
      const { rows: [evento] } = await cliente.query<{ capacity: number; price_cents: number; status: string }>(
        'SELECT capacity, price_cents, status FROM events WHERE id = $1 FOR UPDATE', [eventoId],
      );
      if (evento?.status !== 'published') return { tipo: 'evento-indisponivel' };
      if (await contarOcupados(cliente, eventoId) >= evento.capacity) return { tipo: 'esgotado' };

      const ticketId = randomUUID();
      const code = randomBytes(12).toString('hex').toUpperCase();
      await cliente.query(
        `INSERT INTO tickets (id, event_id, participant_id, buyer_email, channel, code, price_cents, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
        [ticketId, eventoId, comprador.canal === 'vitrine' ? comprador.participanteId : null,
          comprador.email, comprador.canal, code, evento.price_cents],
      );
      await cliente.query(
        `INSERT INTO payment_jobs (ticket_id, due_at, outcome)
         VALUES ($1, clock_timestamp() + $2::integer * interval '1 millisecond', $3)`,
        [ticketId, pagamento.atrasoMs, pagamento.resultado],
      );
      return { tipo: 'reservado', ticketId, code, status: 'pending' };
    });
  }

  async listarDisponibilidade(): Promise<Map<string, number>> {
    const { rows } = await this.banco.query<{ id: string; vagas: number }>(
      `SELECT e.id, CASE WHEN e.status = 'cancelled' THEN 0
         ELSE e.capacity - count(t.id)::integer END AS vagas
       FROM events e
       LEFT JOIN tickets t ON t.event_id = e.id AND t.status IN ('pending', 'confirmed')
       WHERE e.status IN ('published', 'cancelled') GROUP BY e.id`,
    );
    return new Map(rows.map(({ id, vagas }) => [id, vagas]));
  }

  async buscarIngressoPorId(id: string): Promise<Ingresso | null> {
    if (!uuid.test(id)) return null;
    const { rows } = await this.banco.query<Ingresso>(`SELECT ${camposIngresso} FROM tickets t WHERE t.id = $1`, [id]);
    return rows[0] ?? null;
  }

  async listarIngressosDoParticipante(id: string): Promise<(Ingresso & { nomeEvento: string })[]> {
    const { rows } = await this.banco.query<Ingresso & { nomeEvento: string }>(
      `SELECT ${camposIngresso}, e.name AS "nomeEvento" FROM tickets t
       JOIN events e ON e.id = t.event_id WHERE t.participant_id = $1 ORDER BY e.starts_at, t.id`, [id],
    );
    return rows;
  }

  async cancelarEvento(eventoId: string, organizadorId: string): Promise<boolean> {
    if (!uuid.test(eventoId)) return false;
    return emTransacao(this.banco, async (cliente) => {
      // O UPDATE bloqueia a linha do evento antes de acessar seus ingressos.
      const evento = await cliente.query(
        `UPDATE events SET status = 'cancelled', cancelled_at = clock_timestamp()
         WHERE id = $1 AND organizer_id = $2 AND status = 'published'`, [eventoId, organizadorId],
      );
      if (evento.rowCount !== 1) return false;
      await cliente.query(
        `UPDATE tickets SET status = CASE status WHEN 'confirmed' THEN 'refunded' ELSE 'cancelled' END
         WHERE event_id = $1 AND status IN ('confirmed', 'pending')`, [eventoId],
      );
      return true;
    });
  }
}
