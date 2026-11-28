import { escapar } from '../html.js';
import type { PainelEvento, ResultadoCheckIn } from './operacoes.js';
import { areaEventos } from './paginas.js';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const mensagensCheckIn: Record<Exclude<ResultadoCheckIn, 'evento-indisponivel'>, string> = {
  'ingresso-invalido': 'Ingresso inválido para este evento',
  'evento-cancelado': 'Evento cancelado',
  'ingresso-nao-confirmado': 'Ingresso não confirmado',
  'ingresso-utilizado': 'Ingresso já utilizado',
  'entrada-liberada': 'Entrada liberada',
};

function formatarReceita(valor: string): string {
  const centavos = BigInt(valor);
  const fracao = String(centavos % 100n).padStart(2, '0');
  return moeda.formatToParts(centavos / 100n)
    .map((parte) => parte.type === 'fraction' ? fracao : parte.value).join('');
}

export function secaoOperacoes(eventoId: string, csrf: string, painel: PainelEvento, mensagem?: string): string {
  const rota = `${areaEventos}/${eventoId}`;
  const resultado = mensagem ? `<p role="status">${escapar(mensagem)}</p>` : '';
  const acoes = painel.status === 'published' ? `
    <section aria-label="Check-in">
      <h2>Check-in</h2>
      <form method="post" action="${rota}/check-in">
        <input type="hidden" name="csrf" value="${csrf}">
        <label>Código do ingresso <input name="codigo" maxlength="100" required></label>
        <button>Registrar check-in</button>
      </form>
      ${resultado}
    </section>
    <form method="post" action="${rota}/cancelar">
      <input type="hidden" name="csrf" value="${csrf}">
      <button>Cancelar evento</button>
    </form>` : resultado;
  return `<section aria-labelledby="titulo-painel">
    <h2 id="titulo-painel">Painel do evento</h2>
    <dl>
      <dt>Confirmados</dt><dd>${painel.confirmados}</dd>
      <dt>Pendentes</dt><dd>${painel.pendentes}</dd>
      <dt>Check-ins</dt><dd>${painel.check_ins}</dd>
      <dt>Vagas disponíveis</dt><dd>${painel.vagas}</dd>
      <dt>Receita</dt><dd>${formatarReceita(painel.receita_centavos)}</dd>
      <dt>Estornados</dt><dd>${painel.estornados}</dd>
    </dl>
  </section>${acoes}`;
}
