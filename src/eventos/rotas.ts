import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Contas } from '../contas/contas.js';
import { exigirPerfil, tokenFormulario, verificarFormulario } from '../contas/web.js';
import { renderizar } from '../html.js';
import { validarEvento } from './dados.js';
import type { Evento, Eventos } from './eventos.js';
import { mensagensCheckIn, secaoOperacoes } from './painel.js';
import { areaEventos, formularioEvento, listaGestao } from './paginas.js';

const inicioInvalido = 'A data e a hora de início precisam estar no futuro.';

function paginaFormulario(
  req: FastifyRequest, res: FastifyReply, evento?: Evento, campos?: URLSearchParams, erro?: string,
): FastifyReply {
  return renderizar(res.code(erro ? 422 : 200), evento?.name ?? 'Novo evento',
    formularioEvento(tokenFormulario(req, res), evento, campos, erro));
}

function indisponivel(res: FastifyReply): FastifyReply {
  return renderizar(res.code(404), 'Evento indisponível', '');
}

export function registrarRotasEventos(app: FastifyInstance, contas: Contas, eventos: Eventos): void {
  const organizador = (req: FastifyRequest, res: FastifyReply) => exigirPerfil(contas, req, res, 'organizador');

  async function paginaGestao(
    req: FastifyRequest, res: FastifyReply, evento: Evento, organizadorId: string, mensagem?: string,
  ): Promise<FastifyReply> {
    const painel = await eventos.operacoes.consultarPainel(evento.id, organizadorId);
    if (!painel) return indisponivel(res);
    const csrf = tokenFormulario(req, res);
    return renderizar(res, evento.name,
      formularioEvento(csrf, { ...evento, status: painel.status }) +
      secaoOperacoes(evento.id, csrf, painel, mensagem));
  }

  app.get(areaEventos, async (req, res) => {
    const identidade = await organizador(req, res);
    if (!identidade) return;
    return renderizar(res, 'Meus eventos', listaGestao(await eventos.listarDoOrganizador(identidade.id)));
  });

  app.get(`${areaEventos}/novo`, async (req, res) => {
    if (!await organizador(req, res)) return;
    return paginaFormulario(req, res);
  });

  app.post(`${areaEventos}/novo`, async (req, res) => {
    const identidade = await organizador(req, res);
    if (!identidade) return;
    const campos = verificarFormulario(req);
    if (!campos) return res.code(403).send('Formulário inválido.');
    const dados = validarEvento(campos);
    if (typeof dados === 'string') return paginaFormulario(req, res, undefined, campos, dados);
    const id = await eventos.criar(identidade.id, dados);
    return id ? res.redirect(`${areaEventos}/${id}`, 303) :
      paginaFormulario(req, res, undefined, campos, inicioInvalido);
  });

  app.get<{ Params: { id: string } }>(`${areaEventos}/:id`, async (req, res) => {
    const identidade = await organizador(req, res);
    if (!identidade) return;
    const evento = await eventos.buscarDoOrganizador(req.params.id, identidade.id);
    return evento ? paginaGestao(req, res, evento, identidade.id) : indisponivel(res);
  });

  app.post<{ Params: { id: string } }>(`${areaEventos}/:id/editar`, async (req, res) => {
    const identidade = await organizador(req, res);
    if (!identidade) return;
    const evento = await eventos.buscarDoOrganizador(req.params.id, identidade.id);
    if (!evento || evento.status === 'cancelled') return indisponivel(res);
    const campos = verificarFormulario(req);
    if (!campos) return res.code(403).send('Formulário inválido.');
    const dados = validarEvento(campos);
    if (typeof dados === 'string') return paginaFormulario(req, res, evento, campos, dados);
    const resultado = await eventos.editar(evento.id, identidade.id, dados);
    if (resultado === 'indisponivel') return indisponivel(res);
    if (resultado === 'inicio-invalido') return paginaFormulario(req, res, evento, campos, inicioInvalido);
    if (resultado === 'lotacao-insuficiente') {
      return paginaFormulario(req, res, evento, campos, 'A lotação não pode ser menor que as vagas ocupadas.');
    }
    return res.redirect(`${areaEventos}/${evento.id}`, 303);
  });

  app.post<{ Params: { id: string } }>(`${areaEventos}/:id/publicar`, async (req, res) => {
    const identidade = await organizador(req, res);
    if (!identidade) return;
    if (!verificarFormulario(req)) return res.code(403).send('Formulário inválido.');
    const publicado = await eventos.publicar(req.params.id, identidade.id);
    return publicado ? res.redirect(`${areaEventos}/${req.params.id}`, 303) : indisponivel(res);
  });

  app.post<{ Params: { id: string } }>(`${areaEventos}/:id/check-in`, async (req, res) => {
    const identidade = await organizador(req, res);
    if (!identidade) return;
    const evento = await eventos.buscarDoOrganizador(req.params.id, identidade.id);
    if (!evento) return indisponivel(res);
    const campos = verificarFormulario(req);
    if (!campos) return res.code(403).send('Formulário inválido.');
    const codigo = campos.get('codigo')?.trim().toUpperCase() ?? '';
    const codigoValido = codigo.length <= 100 && !codigo.includes('\0') ? codigo : '';
    const resultado = await eventos.operacoes.registrarCheckIn(evento.id, identidade.id, codigoValido);
    if (resultado === 'evento-indisponivel') return indisponivel(res);
    return paginaGestao(req, res, evento, identidade.id, mensagensCheckIn[resultado]);
  });

  app.post<{ Params: { id: string } }>(`${areaEventos}/:id/cancelar`, async (req, res) => {
    const identidade = await organizador(req, res);
    if (!identidade) return;
    if (!verificarFormulario(req)) return res.code(403).send('Formulário inválido.');
    const cancelado = await eventos.operacoes.cancelarEvento(req.params.id, identidade.id);
    return cancelado ? res.redirect(`${areaEventos}/${req.params.id}`, 303) : indisponivel(res);
  });
}
