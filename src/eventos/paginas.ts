import { escapar } from '../html.js';
import { fusoEventos } from './dados.js';
import type { Evento, EventoPublico } from './eventos.js';

const dataExibida = new Intl.DateTimeFormat('pt-BR', {
  timeZone: fusoEventos, dateStyle: 'long', timeStyle: 'short',
});
const dataFormulario = new Intl.DateTimeFormat('sv-SE', {
  timeZone: fusoEventos, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const rotulos = { draft: 'Rascunho', published: 'Publicado', cancelled: 'Cancelado' };

export const areaEventos = '/organizador/eventos';

export function vitrine(eventos: EventoPublico[], acao?: (evento: EventoPublico) => string): string {
  const lista = eventos.map((evento) => `<article>
    <h3>${escapar(evento.name)}</h3>
    <p><time datetime="${evento.starts_at.toISOString()}">${dataExibida.format(evento.starts_at)}</time></p>
    <p>${escapar(evento.location)} · ${moeda.format(evento.price_cents / 100)}</p>
    ${acao?.(evento) ?? ''}
  </article>`).join('');
  return `<section><h2>Eventos</h2>${lista || '<p>Nenhum evento publicado.</p>'}</section>`;
}

export function listaGestao(eventos: Evento[]): string {
  const itens = eventos.map((evento) =>
    `<li><a href="${areaEventos}/${evento.id}">${escapar(evento.name)}</a> · ${rotulos[evento.status]}</li>`,
  ).join('');
  return `<nav><a href="/">Vitrine</a> <a href="${areaEventos}/novo">Novo evento</a></nav>
    ${itens ? `<ul>${itens}</ul>` : '<p>Você ainda não tem eventos.</p>'}`;
}

export function formularioEvento(
  csrf: string, evento?: Evento, campos?: URLSearchParams, erro?: string,
): string {
  const valores = {
    nome: evento?.name ?? '',
    inicio: evento ? dataFormulario.format(evento.starts_at).replace(' ', 'T') : '',
    local: evento?.location ?? '',
    lotacao: evento ? String(evento.capacity) : '',
    preco: evento ? (evento.price_cents / 100).toFixed(2) : '',
  };
  const valor = (campo: keyof typeof valores) => escapar(campos?.get(campo) ?? valores[campo]);
  const rota = evento ? `${areaEventos}/${evento.id}/editar` : `${areaEventos}/novo`;
  const status = evento ? `<p>Status: ${rotulos[evento.status]}</p>` : '';
  const publicar = evento?.status === 'draft' ? `<form method="post" action="${areaEventos}/${evento.id}/publicar">
    <input type="hidden" name="csrf" value="${csrf}"><button>Publicar evento</button></form>` : '';
  const editar = evento?.status === 'cancelled' ? '<p>Evento cancelado.</p>' : `
    <form method="post" action="${rota}">
      <input type="hidden" name="csrf" value="${csrf}">
      <p><label>Nome <input name="nome" value="${valor('nome')}" maxlength="150" required></label></p>
      <p><label>Data e hora de início (horário de Brasília) <input type="datetime-local" name="inicio" value="${valor('inicio')}" required></label></p>
      <p><label>Local <input name="local" value="${valor('local')}" maxlength="200" required></label></p>
      <p><label>Lotação <input type="number" name="lotacao" min="1" step="1" value="${valor('lotacao')}" required></label></p>
      <p><label>Preço (R$) <input name="preco" inputmode="decimal" value="${valor('preco')}" required></label></p>
      <button>${evento ? 'Salvar alterações' : 'Criar rascunho'}</button>
    </form>`;
  return `<a href="${areaEventos}">Meus eventos</a>${status}${erro ? `<p role="alert">${escapar(erro)}</p>` : ''}${editar}${publicar}`;
}
