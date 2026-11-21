// "agora", "há 5 min", "há 3 dias"… para datas vindas da API (ISO).
export function tempoDesde(iso: string | null | undefined, agora = Date.now()): string {
  if (!iso) return 'Nunca';
  const data = Date.parse(iso);
  if (Number.isNaN(data)) return '—';
  const min = Math.floor((agora - data) / 60000);
  if (min < 2) return 'Agora';
  if (min < 60) return `Há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Há ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return d === 1 ? 'Ontem' : `Há ${d} dias`;
  const m = Math.floor(d / 30);
  if (m < 12) return m === 1 ? 'Há 1 mês' : `Há ${m} meses`;
  const a = Math.floor(m / 12);
  return a === 1 ? 'Há 1 ano' : `Há ${a} anos`;
}

export function iniciais(nome: string | null | undefined): string {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}
