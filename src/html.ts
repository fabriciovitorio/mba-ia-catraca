import type { FastifyReply } from 'fastify';

export function escapar(texto: string): string {
  return texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function renderizar(resposta: FastifyReply, titulo: string, conteudo: string): FastifyReply {
  const texto = escapar(titulo);
  return resposta.header('Cache-Control', 'no-store').type('text/html; charset=utf-8').send(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${texto} · Catraca</title><main><h1>${texto}</h1>${conteudo}</main></html>`,
  );
}
