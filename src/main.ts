import { Ingressos } from './ingressos/ingressos.js';
import { Eventos } from './eventos/eventos.js';
import { Contas } from './contas/contas.js';
import { criarAplicacao } from './app.js';
import { criarPool } from './db/pool.js';
import { chaveParceiroDemonstracao, registrarRotasParceiros } from './parceiros/rotas.js';

const pool = criarPool();
const app = criarAplicacao(async () => {
  const { rows } = await pool.query<{ valor: string }>(
    'SELECT valor FROM configuracoes WHERE chave = $1',
    ['gateway'],
  );
  return rows[0]?.valor;
}, true, new Contas(pool), new Eventos(pool), new Ingressos(pool));
app.addHook('onClose', () => pool.end());
registrarRotasParceiros(app, pool, new Ingressos(pool), process.env.PARTNER_API_KEY || chaveParceiroDemonstracao);

async function encerrar(): Promise<void> {
  try {
    await app.close();
  } catch (erro) {
    app.log.error({ err: erro }, 'Falha ao encerrar a aplicação.');
    process.exitCode = 1;
  }
}

try {
  await app.listen({ host: '0.0.0.0', port: 3000 });
  process.once('SIGINT', () => { void encerrar(); });
  process.once('SIGTERM', () => { void encerrar(); });
} catch (erro) {
  await encerrar();
  throw erro;
}
