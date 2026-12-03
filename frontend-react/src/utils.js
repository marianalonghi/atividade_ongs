export function fmtMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function fmtData(valor) {
  if (!valor) return '—';
  const bruto = String(valor);
  const data = new Date(/^\d{4}-\d{2}-\d{2}$/.test(bruto) ? `${bruto}T12:00:00` : bruto);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleDateString('pt-BR');
}