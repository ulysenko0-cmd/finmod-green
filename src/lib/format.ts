// Утилиты форматирования чисел для финансовой модели
// Используем явное форматирование с разделителем разрядов (обычный пробел)
export const formatNumber = (n: number): string => {
  const fixed = Math.abs(n).toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  // Группируем целую часть по три цифры справа налево
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return decPart ? `${grouped},${decPart}` : grouped;
};

export const fmtRub = (n: number): string => {
  if (!isFinite(n)) return "—";
  const sign = n < 0 ? "−" : "";
  return sign + formatNumber(n);
};

export const fmtMln = (n: number): string => {
  if (!isFinite(n)) return "—";
  const v = n / 1_000_000;
  const sign = v < 0 ? "−" : "";
  return sign + formatNumber(v) + " млн";
};

export const fmtKg = (n: number): string => {
  if (!isFinite(n)) return "—";
  const sign = n < 0 ? "−" : "";
  return sign + formatNumber(n);
};

export const fmtPerKg = (n: number): string => {
  if (!isFinite(n)) return "—";
  const sign = n < 0 ? "−" : "";
  return sign + formatNumber(n);
};

export const fmtPct = (n: number): string => {
  if (!isFinite(n)) return "—";
  const sign = n > 0 ? "+" : n < 0 ? "−" : "";
  return sign + formatNumber(n) + "%";
};

export const signClass = (n: number): string => {
  if (n > 0) return "text-positive";
  if (n < 0) return "text-negative";
  return "text-foreground";
};
