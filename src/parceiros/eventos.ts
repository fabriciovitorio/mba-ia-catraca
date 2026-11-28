import type { Pool } from 'pg';

export async function listarEventosParceiros(banco: Pool) {
  // Um único snapshot mantém a visibilidade do evento e a disponibilidade coerentes.
  const { rows } = await banco.query<{
    id: string; name: string; startsAt: Date; priceCents: number; availableSeats: number;
  }>(`
    SELECT e.id, e.name, e.starts_at AS "startsAt", e.price_cents AS "priceCents",
           e.capacity - count(t.id)::integer AS "availableSeats"
    FROM events e
    LEFT JOIN tickets t ON t.event_id = e.id AND t.status IN ('pending', 'confirmed')
    WHERE e.status = 'published'
    GROUP BY e.id
    ORDER BY e.starts_at, e.id
  `);
  return rows.map((evento) => ({ ...evento, startsAt: evento.startsAt.toISOString() }));
}
