// Valores dos enums do banco (Supabase) e como exibi-los na interface.
// O banco é a fonte da verdade: grave sempre os valores em MAIÚSCULAS daqui.

// ---------- Status do anúncio (enum listing_status) ----------
export const LISTING_STATUS = {
  ATIVO: 'ATIVO',
  RESERVADO: 'RESERVADO',
  NEGOCIADO: 'NEGOCIADO',
  TROCADO: 'TROCADO',
  VENDIDO: 'VENDIDO',
  DOADO: 'DOADO',
  EXCLUIDO: 'EXCLUIDO',
};

const STATUS_LABELS = {
  ATIVO: 'Disponível',
  RESERVADO: 'Reservado',
  NEGOCIADO: 'Negociado',
  TROCADO: 'Trocado',
  VENDIDO: 'Vendido',
  DOADO: 'Doado',
  EXCLUIDO: 'Excluído',
};

// Aceita valores antigos em português ("Disponível", "Reservado") e devolve o valor do enum.
export function normalizeListingStatus(status) {
  if (!status) return LISTING_STATUS.ATIVO;
  const upper = String(status)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();
  if (upper === 'DISPONIVEL') return LISTING_STATUS.ATIVO;
  return LISTING_STATUS[upper] || upper;
}

export function formatListingStatus(status) {
  const value = normalizeListingStatus(status);
  return STATUS_LABELS[value] || value;
}
