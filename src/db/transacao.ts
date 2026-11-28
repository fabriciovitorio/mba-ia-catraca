import type { Pool, PoolClient } from 'pg';

export async function emTransacao<T>(pool: Pool, operar: (cliente: PoolClient) => Promise<T>): Promise<T> {
  const cliente = await pool.connect();
  let descartar = false;
  try {
    await cliente.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const resultado = await operar(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (erro) {
    try {
      await cliente.query('ROLLBACK');
    } catch {
      descartar = true;
    }
    throw erro;
  } finally {
    cliente.release(descartar);
  }
}
