const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(value: number): string {
  return brl.format(value);
}

/**
 * Máscara de valor monetário enquanto o usuário digita (estilo banco):
 * os dígitos entram como centavos e a vírgula/pontos aparecem sozinhos.
 * Ex.: "120050" -> "1.200,50". Retorna "" quando não há dígitos.
 */
export function maskMoneyInput(input: string): string {
  const digits = input
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 13);
  if (!digits) return "";

  const padded = digits.padStart(3, "0");
  const integer = padded.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${integer},${padded.slice(-2)}`;
}

/**
 * Converte texto digitado ("1.234,56", "45", "R$ 10,5") em string decimal
 * segura para o banco ("1234.56"). Retorna null se o formato for inválido.
 * Usamos string (e não number) para não passar por ponto flutuante.
 */
export function parseMoney(input: string): string | null {
  const cleaned = input.trim().replace(/\s/g, "").replace(/^R\$/, "");
  if (!cleaned) return null;

  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;

  return /^-?\d+(\.\d{1,2})?$/.test(normalized) ? normalized : null;
}

/**
 * Soma valores em centavos (inteiros) para evitar erros de ponto flutuante
 * ao somar números já exibidos na interface.
 */
export function sumMoney(values: number[]): number {
  const cents = values.reduce((acc, v) => acc + Math.round(v * 100), 0);
  return cents / 100;
}

/**
 * Variação percentual entre dois valores, calculada em centavos.
 * Retorna null quando não há base de comparação (anterior = 0).
 */
export function percentChange(current: number, previous: number): number | null {
  const c = Math.round(current * 100);
  const p = Math.round(previous * 100);
  if (p === 0) return null;
  return ((c - p) / Math.abs(p)) * 100;
}