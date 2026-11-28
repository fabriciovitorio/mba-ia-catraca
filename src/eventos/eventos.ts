import { emTransacao } from '../db/transacao.js';
import { contarOcupados } from '../ingressos/ocupacao.js';
import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { fusoEventos, type DadosEvento } from './dados.js';
import { OperacoesEvento } from './operacoes.js';

export type EventoPublico = {
  id: string;
  name: string;
  starts_at: Date;
  location: string;
  price_cents: number;
};

export type Evento = EventoPublico & {
  capacity: number;
  status: 'draft' | 'published' | 'cancelled';
};

type ResultadoEdicao = 'salvo' | 'inicio-invalido' | 'indisponivel' | 'lotacao-insuficiente';

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const camposPublicos = 'id, name, starts_at, location, price_cents';
const camposGestao = camposPublicos + ', capacity, status';

export class Eventos {
  readonly operacoes: OperacoesEvento;

  constructor(private readonly banco: Pool) {
    this.operacoes = new OperacoesEvento(banco);
  }

  async listarPublicados(): Promise<EventoPublico[]> {
    const { rows } = await this.banco.query<EventoPublico>(
      `SELECT ${camposPublicos} FROM events WHERE status = 'published' ORDER BY starts_at, id`,
    );
    return rows;
  }

  async listarDoOrganizador(organizador: string): Promise<Evento[]> {
    const { rows } = await this.banco.query<Evento>(
      `SELECT ${camposGestao} FROM events WHERE organizer_id = $1 ORDER BY starts_at, id`, [organizador],
    );
    return rows;
  }

  async buscarDoOrganizador(id: string, organizador: string): Promise<Evento | null> {
    if (!uuid.test(id)) return null;
    const { rows } = await this.banco.query<Evento>(
      `SELECT ${camposGestao} FROM events WHERE id = $1 AND organizer_id = $2`, [id, organizador],
    );
    return rows[0] ?? null;
  }

  async criar(organizador: string, dados: DadosEvento): Promise<string | null> {
    const id = randomUUID();
    const { rowCount } = await this.banco.query(
      `INSERT INTO events (id, organizer_id, name, starts_at, location, capacity, price_cents)
       SELECT $1, $2, $3, $4::timestamp AT TIME ZONE $5, $6, $7, $8
       WHERE ($4::timestamp AT TIME ZONE $5) > clock_timestamp()`,
      [id, organizador, dados.nome, dados.inicio, fusoEventos, dados.local, dados.lotacao, dados.precoCentavos],
    );
    return rowCount === 1 ? id : null;
  }

  async editar(id: string, organizador: string, dados: DadosEvento): Promise<ResultadoEdicao> {
    if (!uuid.test(id)) return 'indisponivel';
    return emTransacao(this.banco, async (cliente) => {
      const evento = await cliente.query(
        "SELECT id FROM events WHERE id = $1 AND organizer_id = $2 AND status <> 'cancelled' FOR UPDATE",
        [id, organizador],
      );
      if (!evento.rowCount) return 'indisponivel';
      if (await contarOcupados(cliente, id) > dados.lotacao) return 'lotacao-insuficiente';

      const { rowCount } = await cliente.query(
        `UPDATE events SET name = $2, starts_at = $3::timestamp AT TIME ZONE $4,
          location = $5, capacity = $6, price_cents = $7
         WHERE id = $1 AND ($3::timestamp AT TIME ZONE $4) > clock_timestamp()`,
        [id, dados.nome, dados.inicio, fusoEventos, dados.local, dados.lotacao, dados.precoCentavos],
      );
      return rowCount === 1 ? 'salvo' : 'inicio-invalido';
    });
  }

  async publicar(id: string, organizador: string): Promise<boolean> {
    if (!uuid.test(id)) return false;
    const { rowCount } = await this.banco.query(
      "UPDATE events SET status = 'published' WHERE id = $1 AND organizer_id = $2 AND status = 'draft'",
      [id, organizador],
    );
    return rowCount === 1;
  }
}
