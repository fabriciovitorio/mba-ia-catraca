import type { Pool } from 'pg';
import { emTransacao } from '../db/transacao.js';
import { Ingressos, type StatusIngresso } from '../ingressos/ingressos.js';
import type { Evento } from './eventos.js';

export type PainelEvento = {
  status: Evento['status'];
  confirmados: number;
  pendentes: number;
  check_ins: number;
  vagas: number;
  receita_centavos: string;
  estornados: number;
};

export type ResultadoCheckIn =
  | 'evento-indisponivel'
  | 'ingresso-invalido'
  | 'evento-cancelado'
  | 'ingresso-nao-confirmado'
  | 'ingresso-utilizado'
  | 'entrada-liberada';

export class OperacoesEvento {
  private readonly ingressos: Ingressos;

  constructor(private readonly banco: Pool) {
    this.ingressos = new Ingressos(banco);
  }

  async consultarPainel(eventoId: string, organizadorId: string): Promise<PainelEvento | null> {
    const { rows } = await this.banco.query<PainelEvento>(
      `SELECT e.status,
         count(*) FILTER (WHERE t.status = 'confirmed')::integer AS confirmados,
         count(*) FILTER (WHERE t.status = 'pending')::integer AS pendentes,
         count(*) FILTER (WHERE t.status = 'confirmed' AND t.checked_in_at IS NOT NULL)::integer AS check_ins,
         CASE WHEN e.status = 'cancelled' THEN 0
           ELSE e.capacity - count(*) FILTER (WHERE t.status IN ('pending', 'confirmed'))::integer
         END AS vagas,
         coalesce(sum(t.price_cents) FILTER (WHERE t.status = 'confirmed'), 0)::text AS receita_centavos,
         count(*) FILTER (WHERE t.status = 'refunded')::integer AS estornados
       FROM events e LEFT JOIN tickets t ON t.event_id = e.id
       WHERE e.id = $1 AND e.organizer_id = $2
       GROUP BY e.id`,
      [eventoId, organizadorId],
    );
    return rows[0] ?? null;
  }

  async registrarCheckIn(eventoId: string, organizadorId: string, codigo: string): Promise<ResultadoCheckIn> {
    return emTransacao(this.banco, async (cliente) => {
      // A ordem evento → ingresso é a mesma usada pelo worker e pelo cancelamento.
      const { rows: [evento] } = await cliente.query<{ status: Evento['status'] }>(
        'SELECT status FROM events WHERE id = $1 AND organizer_id = $2 FOR UPDATE',
        [eventoId, organizadorId],
      );
      if (!evento) return 'evento-indisponivel';

      const { rows: [ingresso] } = await cliente.query<{
        id: string; status: StatusIngresso; checked_in_at: Date | null;
      }>(
        'SELECT id, status, checked_in_at FROM tickets WHERE event_id = $1 AND code = $2',
        [eventoId, codigo],
      );
      if (!ingresso) return 'ingresso-invalido';
      if (evento.status === 'cancelled') return 'evento-cancelado';
      if (ingresso.status !== 'confirmed') return 'ingresso-nao-confirmado';
      if (ingresso.checked_in_at) return 'ingresso-utilizado';

      const { rowCount } = await cliente.query(
        `UPDATE tickets SET checked_in_at = clock_timestamp()
         WHERE id = $1 AND status = 'confirmed' AND checked_in_at IS NULL`,
        [ingresso.id],
      );
      return rowCount === 1 ? 'entrada-liberada' : 'ingresso-utilizado';
    });
  }

  cancelarEvento(eventoId: string, organizadorId: string): Promise<boolean> {
    return this.ingressos.cancelarEvento(eventoId, organizadorId);
  }
}
