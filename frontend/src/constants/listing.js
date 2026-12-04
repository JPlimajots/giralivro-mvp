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

// ---------- Modalidade (enum transaction_type) ----------
export const TRANSACTION_TYPE = {
  VENDA: 'VENDA',
  TROCA: 'TROCA',
  DOACAO: 'DOACAO',
  VENDA_TROCA: 'VENDA_TROCA',
};

const TRANSACTION_LABELS = {
  VENDA: 'VENDA',
  TROCA: 'TROCA',
  DOACAO: 'DOAÇÃO',
  VENDA_TROCA: 'VENDA OU TROCA',
};

// Converte as opções marcadas na tela para o valor do enum.
export function toDbTransactionType({ isTrade, isSale, isDonation }) {
  if (isDonation) return TRANSACTION_TYPE.DOACAO;
  if (isSale && isTrade) return TRANSACTION_TYPE.VENDA_TROCA;
  if (isSale) return TRANSACTION_TYPE.VENDA;
  return TRANSACTION_TYPE.TROCA;
}

export function formatTransactionType(type) {
  if (!type) return 'DISPONÍVEL';
  return TRANSACTION_LABELS[type] || String(type).replace(/_/g, ' ');
}

// Valores do enum que aparecem ao filtrar por uma modalidade na busca.
// Ex.: filtrar por TROCA também traz anúncios VENDA_TROCA.
export function transactionTypesForFilter(label) {
  const upper = String(label || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();
  if (upper === 'TROCA') return [TRANSACTION_TYPE.TROCA, TRANSACTION_TYPE.VENDA_TROCA];
  if (upper === 'VENDA') return [TRANSACTION_TYPE.VENDA, TRANSACTION_TYPE.VENDA_TROCA];
  if (upper === 'DOACAO') return [TRANSACTION_TYPE.DOACAO];
  return null;
}

// ---------- Condição do livro (enum book_condition) ----------
// A IA e a tela usam 4 níveis. NOVO e COM_MARCAS são valores antigos, mantidos só para exibir anúncios velhos.
export const CONDITION_OPTIONS = ['Excelente', 'Bom', 'Ruim', 'Péssimo'];

const CONDITION_TO_DB = {
  Excelente: 'EXCELENTE',
  Bom: 'BOM',
  Ruim: 'RUIM',
  'Péssimo': 'PESSIMO',
};

const CONDITION_FROM_DB = {
  NOVO: 'Excelente',
  EXCELENTE: 'Excelente',
  COM_MARCAS: 'Bom',
  BOM: 'Bom',
  RUIM: 'Ruim',
  PESSIMO: 'Péssimo',
};

export function toDbCondition(label) {
  return CONDITION_TO_DB[label] || CONDITION_TO_DB[formatCondition(label)] || 'EXCELENTE';
}

// Aceita tanto o valor do banco (EXCELENTE) quanto o texto da tela (Excelente).
export function formatCondition(value) {
  if (!value) return 'Excelente';
  if (CONDITION_TO_DB[value]) return value;
  const upper = String(value)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();
  return CONDITION_FROM_DB[upper] || value;
}
