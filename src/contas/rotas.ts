import type { FastifyInstance, FastifyReply } from 'fastify';
import { duracaoSessao, type Contas } from './contas.js';
import { cookieToken, definirCookie, tokenFormulario, verificarFormulario } from './web.js';

function renderizar(resposta: FastifyReply, titulo: string, conteudo: string): FastifyReply {
  return resposta.header('Cache-Control', 'no-store').type('text/html; charset=utf-8').send(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${titulo} · Catraca</title><main><h1>${titulo}</h1>${conteudo}</main></html>`,
  );
}

function escapar(texto: string): string {
  return texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function formulario(resposta: FastifyReply, cadastro: boolean, csrf: string, mensagem = ''): FastifyReply {
  const titulo = cadastro ? 'Criar conta' : 'Entrar';
  const nome = cadastro ? '<label>Nome <input name="nome" autocomplete="name" required maxlength="100"></label>' : '';
  return renderizar(resposta, titulo, `
    ${mensagem ? `<p role="alert">${mensagem}</p>` : ''}
    <form method="post" action="${cadastro ? '/cadastro' : '/entrar'}">
      <input type="hidden" name="csrf" value="${csrf}">
      ${nome}
      <label>E-mail <input name="email" type="email" autocomplete="email" required maxlength="254"></label>
      <label>Senha <input name="senha" type="password" autocomplete="${cadastro ? 'new-password' : 'current-password'}" required maxlength="128"></label>
      <button>${titulo}</button>
    </form>
    <a href="/">Voltar para a vitrine</a>
  `);
}

export function registrarRotasContas(app: FastifyInstance, contas: Contas): void {
  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string', bodyLimit: 8192 },
    (_requisicao, body, pronto) => pronto(null, new URLSearchParams(body.toString())),
  );

  app.get('/cadastro', async (req, res) => formulario(res, true, tokenFormulario(req, res)));
  app.get('/entrar', async (req, res) => formulario(res, false, tokenFormulario(req, res)));
  app.post('/cadastro', async (req, res) => {
    const dados = verificarFormulario(req);
    if (!dados) return res.code(403).send('Formulário inválido.');
    const nome = dados.get('nome')?.trim() ?? '';
    const email = dados.get('email')?.trim().toLowerCase() ?? '';
    const senha = dados.get('senha') ?? '';
    const csrf = tokenFormulario(req, res);
    if (!nome || nome.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      senha.length < 8 || senha.length > 128) {
      return formulario(res.code(422), true, csrf, 'Informe nome, e-mail válido e senha de 8 a 128 caracteres.');
    }
    if (!await contas.cadastrar(nome, email, senha)) {
      return formulario(res.code(422), true, csrf, 'Não foi possível cadastrar esse e-mail.');
    }
    return res.redirect('/entrar', 303);
  });
  app.post('/entrar', async (req, res) => {
    const dados = verificarFormulario(req);
    if (!dados) return res.code(403).send('Formulário inválido.');
    const email = dados.get('email')?.trim().toLowerCase() ?? '';
    const senha = dados.get('senha') ?? '';
    const csrf = tokenFormulario(req, res);
    if (!email || !senha || email.length > 254 || senha.length > 128) {
      return formulario(res.code(422), false, csrf, 'Informe e-mail e senha válidos.');
    }
    const token = await contas.entrar(email, senha, cookieToken(req, 'catraca_sid'));
    if (!token) return formulario(res.code(401), false, csrf, 'E-mail ou senha inválidos.');
    definirCookie(req, res, 'catraca_sid', token, duracaoSessao);
    return res.redirect('/', 303);
  });
  app.post('/sair', async (req, res) => {
    if (!verificarFormulario(req)) return res.code(403).send('Formulário inválido.');
    await contas.sair(cookieToken(req, 'catraca_sid'));
    definirCookie(req, res, 'catraca_sid', '', 0);
    return res.redirect('/', 303);
  });
  app.get('/', async (req, res) => {
    const identidade = await contas.identificarSessao(cookieToken(req, 'catraca_sid'));
    if (!identidade) return renderizar(res, 'Catraca', '<nav><a href="/cadastro">Criar conta</a> <a href="/entrar">Entrar</a></nav>');
    const csrf = tokenFormulario(req, res);
    const perfil = identidade.role === 'organizador' ? 'Organizador' : 'Participante';
    return renderizar(res, 'Catraca', `<p>${escapar(identidade.name)} · ${perfil}</p>
      <form method="post" action="/sair"><input type="hidden" name="csrf" value="${csrf}"><button>Sair</button></form>`);
  });
}
