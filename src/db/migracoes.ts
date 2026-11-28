import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Pool } from 'pg';

export async function aplicarMigracoes(pool: Pool, pasta: string): Promise<void> {
  const arquivos = (await readdir(pasta))
    .filter((arquivo) => /^\d+_[a-z0-9_]+\.sql$/.test(arquivo))
    .sort();
  const cliente = await pool.connect();

  try {
    await cliente.query('BEGIN');
    await cliente.query('SELECT pg_advisory_xact_lock(74132001)');
    await cliente.query(`
      CREATE TABLE IF NOT EXISTS migracoes (
        arquivo text PRIMARY KEY,
        aplicado_em timestamptz NOT NULL DEFAULT now()
      )
    `);
    const { rows } = await cliente.query<{ arquivo: string }>('SELECT arquivo FROM migracoes');
    const aplicadas = new Set(rows.map(({ arquivo }) => arquivo));

    for (const arquivo of arquivos) {
      if (aplicadas.has(arquivo)) continue;

      await cliente.query(await readFile(join(pasta, arquivo), 'utf8'));
      await cliente.query('INSERT INTO migracoes (arquivo) VALUES ($1)', [arquivo]);
    }

    await cliente.query('COMMIT');
  } catch (erro) {
    await cliente.query('ROLLBACK');
    throw erro;
  } finally {
    cliente.release();
  }
}
