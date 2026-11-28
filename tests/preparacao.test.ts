import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { aplicarCargaInicial } from '../src/db/carga-inicial.js';
import { aplicarMigracoes } from '../src/db/migracoes.js';
import { criarPool } from '../src/db/pool.js';

test('preparação do banco inicia e pode ser repetida sem duplicar dados', async (t) => {
  const pool = criarPool();
  t.after(() => pool.end());

  await aplicarMigracoes(pool, 'db/migrations');
  const { rows: antes } = await pool.query('SELECT arquivo FROM migracoes ORDER BY arquivo');
  assert.ok(antes.some((linha: { arquivo?: string }) => linha.arquivo === '001_configuracoes.sql'));

  await aplicarMigracoes(pool, 'db/migrations');
  await aplicarCargaInicial(pool);
  await aplicarCargaInicial(pool);

  const { rows: depois } = await pool.query('SELECT arquivo FROM migracoes ORDER BY arquivo');
  const { rows: configuracao } = await pool.query(
    'SELECT valor FROM configuracoes WHERE chave = $1',
    ['gateway'],
  );
  assert.deepEqual(depois, antes);
  assert.deepEqual(configuracao, [{ valor: 'simulado' }]);
});

test('uma migração com falha reverte as mudanças da transação', async (t) => {
  const pool = criarPool();
  t.after(() => pool.end());
  const pasta = await mkdtemp(join(tmpdir(), 'catraca-migracao-'));
  t.after(() => rm(pasta, { recursive: true }));

  await writeFile(join(pasta, '001_teste_rollback.sql'), 'CREATE TABLE teste_rollback (id integer)');
  await writeFile(join(pasta, '002_teste_rollback.sql'), 'SELECT FROM');
  await assert.rejects(aplicarMigracoes(pool, pasta));
  const { rows } = await pool.query("SELECT to_regclass('teste_rollback') AS tabela");
  assert.deepEqual(rows, [{ tabela: null }]);
});
