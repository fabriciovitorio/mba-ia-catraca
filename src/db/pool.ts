import { Pool } from 'pg';

export function criarPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL é necessária para conectar ao PostgreSQL.');
  }

  return new Pool({ connectionString, connectionTimeoutMillis: 2000 });
}
