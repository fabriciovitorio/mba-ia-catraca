import { setTimeout } from 'node:timers/promises';
import { criarPool } from './db/pool.js';
import { processarPagamentos } from './ingressos/processar-pagamentos.js';

const banco = criarPool();
const encerramento = new AbortController();
const parar = () => encerramento.abort();
process.once('SIGINT', parar);
process.once('SIGTERM', parar);

try {
  while (!encerramento.signal.aborted) {
    try {
      await processarPagamentos(banco, encerramento.signal);
    } catch (erro) {
      console.error(JSON.stringify({
        nivel: 'erro', mensagem: 'Falha ao processar pagamentos pendentes.',
        tipo: erro instanceof Error ? erro.name : 'desconhecido',
      }));
    }
    if (!encerramento.signal.aborted) await setTimeout(200);
  }
} finally {
  await banco.end();
}
