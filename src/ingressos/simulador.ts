export type ResultadoPagamento = 'confirmed' | 'declined';
export type PagamentoSimulado = Readonly<{ resultado: ResultadoPagamento; atrasoMs: 3000 | 35000 }>;

export function simularPagamento(numero: string): PagamentoSimulado | null {
  if (numero.length !== 16 || !/^[0-9]{16}$/.test(numero)) return null;
  const final = numero.slice(-4);
  return {
    resultado: final === '0001' || final === '0003' ? 'confirmed' : 'declined',
    atrasoMs: final === '0003' || final === '0004' ? 35000 : 3000,
  };
}
