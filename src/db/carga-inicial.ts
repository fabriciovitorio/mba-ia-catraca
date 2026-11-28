import type { Pool } from 'pg';

export async function aplicarCargaInicial(pool: Pool): Promise<void> {
  await pool.query(`
    INSERT INTO configuracoes (chave, valor)
    VALUES ('gateway', 'simulado')
    ON CONFLICT (chave) DO NOTHING
  `);
}
