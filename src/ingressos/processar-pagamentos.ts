import type { Pool } from 'pg';
import { emTransacao } from '../db/transacao.js';
import type { ResultadoPagamento } from './simulador.js';

export async function processarPagamentos(banco: Pool, sinal?: AbortSignal): Promise<void> {
  const { rows: candidatos } = await banco.query<{ ticket_id: string; event_id: string }>(
    `SELECT p.ticket_id, t.event_id FROM payment_jobs p JOIN tickets t ON t.id = p.ticket_id
     WHERE p.processed_at IS NULL AND p.due_at <= now()
     ORDER BY p.due_at, p.ticket_id LIMIT 50`,
  );
  for (const candidato of candidatos) {
    if (sinal?.aborted) break;
    await emTransacao(banco, async (cliente) => {
      // Mantém a mesma ordem de bloqueios usada por reserva, edição e cancelamento.
      const { rows: [evento] } = await cliente.query<{ status: string }>(
        'SELECT status FROM events WHERE id = $1 FOR UPDATE', [candidato.event_id],
      );
      const { rows: [pagamento] } = await cliente.query<{ outcome: ResultadoPagamento }>(
        `UPDATE payment_jobs SET processed_at = clock_timestamp()
         WHERE ticket_id = $1 AND processed_at IS NULL AND due_at <= clock_timestamp()
         RETURNING outcome`, [candidato.ticket_id],
      );
      if (pagamento && evento?.status === 'published') {
        await cliente.query(
          "UPDATE tickets SET status = $2 WHERE id = $1 AND status = 'pending'",
          [candidato.ticket_id, pagamento.outcome],
        );
      }
    });
  }
}
