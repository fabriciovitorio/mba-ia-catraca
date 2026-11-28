import { Pool } from 'pg';

export function criarPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL é necessária para conectar ao PostgreSQL.');
  }

  const pool = new Pool({ connectionString, connectionTimeoutMillis: 2000 });
  pool.on('error', (erro) => {
    console.error(JSON.stringify({
      nivel: 'erro',
      mensagem: 'Conexão ociosa com o PostgreSQL foi encerrada.',
      tipo: erro.name,
    }));
  });
  return pool;
}
