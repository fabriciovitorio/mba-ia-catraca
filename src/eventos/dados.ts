export type DadosEvento = {
  nome: string;
  inicio: string;
  local: string;
  lotacao: number;
  precoCentavos: number;
};

export const fusoEventos = 'America/Sao_Paulo';

export function validarEvento(formulario: URLSearchParams): DadosEvento | string {
  const nome = formulario.get('nome')?.trim() ?? '';
  const inicio = formulario.get('inicio') ?? '';
  const local = formulario.get('local')?.trim() ?? '';
  const lotacaoTexto = formulario.get('lotacao')?.trim() ?? '';
  const preco = formulario.get('preco')?.trim() ?? '';

  if (!nome || nome.length > 150 || nome.includes('\0')) return 'Informe um nome de até 150 caracteres.';
  if (!local || local.length > 200 || local.includes('\0')) return 'Informe um local de até 200 caracteres.';
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio) || inicio.startsWith('0000')) {
    return 'Informe uma data e hora de início válidas.';
  }
  const calendario = new Date(inicio + 'Z');
  if (!Number.isFinite(calendario.getTime()) || calendario.toISOString().slice(0, 16) !== inicio) {
    return 'Informe uma data e hora de início válidas.';
  }

  const lotacao = Number(lotacaoTexto);
  if (!/^\d+$/.test(lotacaoTexto) || lotacao < 1 || lotacao > 2147483647) {
    return 'Informe uma lotação inteira de pelo menos uma vaga.';
  }

  const partes = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(preco);
  const precoCentavos = partes ? Number(partes[1]) * 100 + Number((partes[2] ?? '').padEnd(2, '0')) : 0;
  if (precoCentavos < 1 || precoCentavos > 2147483647) {
    return 'Informe um preço positivo em reais, com até duas casas decimais.';
  }
  return { nome, inicio, local, lotacao, precoCentavos };
}
