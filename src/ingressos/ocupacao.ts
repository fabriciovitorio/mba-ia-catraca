import type { PoolClient } from 'pg';

export async function contarOcupados(cliente: PoolClient, eventoId: string): Promise<number> {
  const { rows: [contagem] } = await cliente.query<{ ocupados: number }>(
    `SELECT count(*)::integer AS ocupados FROM tickets
     WHERE event_id = $1 AND status IN ('pending', 'confirmed')`, [eventoId],
  );
  return contagem?.ocupados ?? 0;
}
