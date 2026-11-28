import { aplicarMigracoes } from './migracoes.js';
import { criarPool } from './pool.js';

const pool = criarPool();
try {
  await aplicarMigracoes(pool, 'db/migrations');
  console.log('Migrações aplicadas.');
} finally {
  await pool.end();
}
