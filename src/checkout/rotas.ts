import type { FastifyInstance, FastifyReply } from 'fastify';
import type { Contas } from '../contas/contas.js';
import { exigirPerfil, tokenFormulario, verificarFormulario } from '../contas/web.js';
import type { Eventos } from '../eventos/eventos.js';
import { escapar, renderizar } from '../html.js';
import type { Ingressos } from '../ingressos/ingressos.js';
import { simularPagamento } from '../ingressos/simulador.js';

const rotulos = {
  pending: 'pendente',
  confirmed: 'confirmado',
  declined: 'recusado',
  cancelled: 'cancelado',
  refunded: 'estornado',
};

type ParametrosCompra = { Params: { id: string } };
const voltar = '<a href="/">Voltar para a vitrine</a>';
const mensagemEsgotado = 'Ingressos esgotados';

export function acaoCompra(eventoId: string, vagas: number): string {
  if (vagas === 0) return `<p>${mensagemEsgotado}</p>`;
  return `<a href="/eventos/${escapar(eventoId)}/comprar">Comprar ingresso</a>`;
}

function indisponivel(resposta: FastifyReply): FastifyReply {
  return renderizar(resposta.code(404), 'Evento indisponível', voltar);
}

function esgotado(resposta: FastifyReply): FastifyReply {
  return renderizar(resposta.code(409), mensagemEsgotado, voltar);
}

function formulario(eventoId: string, nomeEvento: string, csrf: string, erro = ''): string {
  return `<p>${escapar(nomeEvento)}</p>
    ${erro ? `<p role="alert">${escapar(erro)}</p>` : ''}
    <form method="post" action="/eventos/${escapar(eventoId)}/comprar">
      <input type="hidden" name="csrf" value="${escapar(csrf)}">
      <label>Número do cartão <input name="cartao" inputmode="numeric" autocomplete="off" maxlength="16" required></label>
      <button>Comprar ingresso</button>
    </form>
    ${voltar}`;
}

export function registrarRotasCompra(app: FastifyInstance, contas: Contas, eventos: Eventos, ingressos: Ingressos): void {
  app.get<ParametrosCompra>('/eventos/:id/comprar', async (req, res) => {
    if (!await exigirPerfil(contas, req, res, 'participante')) return;
    const evento = (await eventos.listarPublicados()).find(({ id }) => id === req.params.id);
    if (!evento) return indisponivel(res);
    if ((await ingressos.listarDisponibilidade()).get(evento.id) === 0) return esgotado(res);
    return renderizar(res, 'Comprar ingresso', formulario(evento.id, evento.name, tokenFormulario(req, res)));
  });

  app.post<ParametrosCompra>('/eventos/:id/comprar', async (req, res) => {
    const participante = await exigirPerfil(contas, req, res, 'participante');
    if (!participante) return;
    const campos = verificarFormulario(req);
    if (!campos) return res.code(403).send('Formulário inválido.');

    const pagamento = simularPagamento(campos.get('cartao') ?? '');
    if (!pagamento) {
      const evento = (await eventos.listarPublicados()).find(({ id }) => id === req.params.id);
      if (!evento) return indisponivel(res);
      return renderizar(res.code(422), 'Comprar ingresso',
        formulario(evento.id, evento.name, tokenFormulario(req, res), 'Informe um cartão com 16 dígitos.'));
    }

    const reserva = await ingressos.reservarIngresso(req.params.id,
      { canal: 'vitrine', email: participante.email, participanteId: participante.id }, pagamento);
    if (reserva.tipo === 'evento-indisponivel') return indisponivel(res);
    if (reserva.tipo === 'esgotado') return esgotado(res);
    return res.redirect('/meus-ingressos', 303);
  });

  app.get('/meus-ingressos', async (req, res) => {
    const participante = await exigirPerfil(contas, req, res, 'participante');
    if (!participante) return;
    const registros = await ingressos.listarIngressosDoParticipante(participante.id);
    const lista = registros.map((ingresso) => `<li><h2>${escapar(ingresso.nomeEvento)}</h2>
      <p>Status: ${rotulos[ingresso.status]}</p><p>Código: <code>${escapar(ingresso.code)}</code></p></li>`).join('');
    return renderizar(res, 'Meus ingressos', (lista ? `<ul>${lista}</ul>` : '<p>Você ainda não tem ingressos.</p>') + voltar);
  });
}
