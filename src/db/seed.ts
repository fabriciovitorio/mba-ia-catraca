import { aplicarCargaInicial } from './carga-inicial.js';
import { criarPool } from './pool.js';

const pool = criarPool();
try {
  await aplicarCargaInicial(pool);
  console.log('Carga inicial concluída.');
} finally {
  await pool.end();
}
