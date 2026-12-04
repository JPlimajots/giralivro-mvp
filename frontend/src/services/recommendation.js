// Recomendação por conteúdo (content-based filtering) dos anúncios da tela inicial.
//
// Cada anúncio ativo de outra pessoa recebe uma pontuação a partir de sinais do perfil:
//   - livro está na wishlist do usuário ............ +40
//   - gênero entre os favoritos do cadastro ........ +30
//   - modalidade que o usuário quer (objetivos) .... +20
//   - interesse aprendido (livros abertos) ......... até +15
//   - proximidade (coordenadas do perfil) .......... até +10
//   - estado de conservação ........................ até +5
//   - anúncio recente (até 7 dias) ................. +3
//   - gênero rejeitado ("não tenho interesse") ..... -15 por rejeição (até -30)
// Os anúncios são ordenados pela pontuação e cada um mostra os motivos principais.
// Funções puras, sem dependências de React Native, para poder testar em Node.

import { TRANSACTION_TYPE } from '../constants/listing.js';

export const WEIGHTS = {
  wishlist: 40,
  genre: 30,
  modality: 20,
  learnedGenrePerView: 5,
  learnedGenreMax: 15,
  dislikedGenrePerHit: 15,
  dislikedGenreMax: 30,
  recent: 3,
};

// Objetivos do primeiro acesso -> modalidades de anúncio que interessam
const MODALITIES_BY_OBJECTIVE = {
  comprar: [TRANSACTION_TYPE.VENDA, TRANSACTION_TYPE.VENDA_TROCA],
  trocar: [TRANSACTION_TYPE.TROCA, TRANSACTION_TYPE.VENDA_TROCA],
  doar: [TRANSACTION_TYPE.DOACAO],
};

const CONDITION_POINTS = { NOVO: 5, EXCELENTE: 5, BOM: 3, COM_MARCAS: 2, RUIM: 1, PESSIMO: 0 };

const MODALITY_REASON = {
  [TRANSACTION_TYPE.VENDA]: 'À venda, como você procura',
  [TRANSACTION_TYPE.TROCA]: 'Para troca, como você procura',
  [TRANSACTION_TYPE.VENDA_TROCA]: 'Venda ou troca, como você procura',
  [TRANSACTION_TYPE.DOACAO]: 'Doação disponível',
};

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function distanceKm(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const toRad = (d) => (Number(d) * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function preferredModalities(objectives = []) {
  const set = new Set();
  objectives.forEach((o) => (MODALITIES_BY_OBJECTIVE[normalize(o)] || []).forEach((m) => set.add(m)));
  return set;
}

/**
 * @param {object} p
 * @param {Array}  p.listings          anúncios com books(genre...) e owner {lat,lng}
 * @param {string} p.userId
 * @param {Array}  p.favoriteGenres    gêneros escolhidos no cadastro
 * @param {Array}  p.objectives        objetivos do cadastro (comprar, trocar...)
 * @param {Array}  p.wishlistBookIds
 * @param {object} p.userCoords        { lat, lng } do perfil
 * @param {object} p.viewedGenres      { [genero]: vezes que abriu um livro desse gênero }
 * @param {object} p.dislikedGenres    { [genero]: rejeições }
 * @param {Array}  p.dislikedListingIds
 * @param {number} p.limit
 * @param {Date}   p.now
 */
export function recommendListings({
  listings = [],
  userId,
  favoriteGenres = [],
  objectives = [],
  wishlistBookIds = [],
  userCoords = null,
  viewedGenres = {},
  dislikedGenres = {},
  dislikedListingIds = [],
  limit = 10,
  now = new Date(),
}) {
  const favs = new Map(favoriteGenres.map((g) => [normalize(g), g]));
  const wish = new Set(wishlistBookIds);
  const wantedModalities = preferredModalities(objectives);
  const disliked = new Set(dislikedListingIds);
  const viewed = Object.fromEntries(Object.entries(viewedGenres).map(([g, n]) => [normalize(g), n]));
  const rejected = Object.fromEntries(Object.entries(dislikedGenres).map(([g, n]) => [normalize(g), n]));

  const scored = listings
    .filter((l) => l.user_id !== userId && (l.status || 'ATIVO') === 'ATIVO' && !disliked.has(l.id))
    .map((l) => {
      const genre = l.books?.genre || '';
      const g = normalize(genre);
      const reasons = []; // [pontos, texto]
      let score = 0;

      if (l.book_id && wish.has(l.book_id)) {
        score += WEIGHTS.wishlist;
        reasons.push([WEIGHTS.wishlist, 'Está na sua lista de desejos']);
      }
      if (g && favs.has(g)) {
        score += WEIGHTS.genre;
        reasons.push([WEIGHTS.genre, `Porque você curte ${favs.get(g)}`]);
      }
      if (wantedModalities.has(l.transaction_type)) {
        score += WEIGHTS.modality;
        reasons.push([WEIGHTS.modality, MODALITY_REASON[l.transaction_type]]);
      }
      if (g && viewed[g]) {
        const pts = Math.min(WEIGHTS.learnedGenreMax, viewed[g] * WEIGHTS.learnedGenrePerView);
        score += pts;
        if (!favs.has(g)) reasons.push([pts, `Você tem visto livros de ${genre}`]);
      }
      if (g && rejected[g]) {
        score -= Math.min(WEIGHTS.dislikedGenreMax, rejected[g] * WEIGHTS.dislikedGenrePerHit);
      }

      const km = distanceKm(userCoords, l.owner);
      if (km != null) {
        const pts = km <= 3 ? 10 : km <= 8 ? 6 : km <= 15 ? 3 : 0;
        score += pts;
        if (pts) reasons.push([pts, km < 1 ? 'A menos de 1 km de você' : `A ${Math.round(km)} km de você`]);
      }

      score += CONDITION_POINTS[l.condition] ?? 0;

      const ageDays = l.created_at ? (now - new Date(l.created_at)) / 86400000 : Infinity;
      if (ageDays <= 7) score += WEIGHTS.recent;

      reasons.sort((a, b) => b[0] - a[0]);
      const reason = reasons.length
        ? reasons.slice(0, 2).map(([, text]) => text).join(' • ')
        : 'Popular na comunidade';
      return { ...l, score, reason, distanceKm: km };
    });

  // Desempate: mais recente primeiro
  scored.sort((a, b) => b.score - a.score || String(b.created_at).localeCompare(String(a.created_at)));
  return scored.slice(0, limit);
}

// Conta interações por gênero a partir de linhas de interacoes_usuario com listings(books(genre))
export function countGenres(interactions = [], type) {
  return interactions
    .filter((i) => i.tipo_interacao === type)
    .reduce((acc, i) => {
      const genre = i.listings?.books?.genre;
      if (genre) acc[genre] = (acc[genre] || 0) + 1;
      return acc;
    }, {});
}
