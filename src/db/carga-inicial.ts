import type { Pool } from 'pg';
import { Contas } from '../contas/contas.js';

export async function aplicarCargaInicial(pool: Pool): Promise<void> {
  await pool.query(`
    INSERT INTO configuracoes (chave, valor)
    VALUES ('gateway', 'simulado')
    ON CONFLICT (chave) DO NOTHING
  `);
  const contas = new Contas(pool);
  await contas.cadastrar('Organizador A', 'organizador.a@catraca.test', 'DemoCatracaA2026', 'organizador');
  await contas.cadastrar('Organizador B', 'organizador.b@catraca.test', 'DemoCatracaB2026', 'organizador');
  await contas.cadastrar('Participante', 'participante@catraca.test', 'DemoCatracaP2026');
}
