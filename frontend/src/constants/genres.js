// Lista única de gêneros literários do GiraLivro.
// O valor salvo em books.genre é exatamente um destes textos.

// Gêneros exibidos em destaque (primeiro acesso, filtros rápidos)
export const MAIN_GENRES = [
  'Romance',
  'Fantasia',
  'Ficção Científica',
  'Suspense',
  'Mistério e Detetive',
  'Terror',
  'Literatura Brasileira',
  'Autoajuda',
];

// Demais gêneros, em ordem alfabética (lista "Mais gêneros")
export const OTHER_GENRES = [
  'Acadêmico',
  'Biografia',
  'Ciência',
  'Clássicos',
  'Contos',
  'Ficção Contemporânea',
  'Ficção Histórica',
  'Filosofia',
  'HQ e Mangá',
  'História',
  'Humor',
  'Infantil',
  'Jovem Adulto',
  'Negócios',
  'Poesia',
  'Religião e Espiritualidade',
  'Teatro',
  'Outros',
];

export const ALL_GENRES = [...MAIN_GENRES, ...OTHER_GENRES];

// Palavras-chave (em inglês, como vêm do Open Library / Google Books) -> gênero.
// A ordem importa: entradas mais específicas primeiro.
export const SUBJECT_TO_GENRE = [
  { keys: ['science fiction', 'sci-fi', 'cyberpunk', 'dystopia'], genre: 'Ficção Científica' },
  { keys: ['fantasy', 'magic', 'dragons'], genre: 'Fantasia' },
  { keys: ['historical fiction'], genre: 'Ficção Histórica' },
  { keys: ['horror'], genre: 'Terror' },
  { keys: ['mystery', 'detective', 'crime'], genre: 'Mistério e Detetive' },
  { keys: ['thriller', 'suspense'], genre: 'Suspense' },
  { keys: ['comics', 'graphic novel', 'manga'], genre: 'HQ e Mangá' },
  { keys: ['young adult'], genre: 'Jovem Adulto' },
  { keys: ['juvenile', 'children'], genre: 'Infantil' },
  { keys: ['self-help', 'personal development', 'success'], genre: 'Autoajuda' },
  { keys: ['biography', 'autobiography', 'memoir'], genre: 'Biografia' },
  { keys: ['business', 'economics', 'management'], genre: 'Negócios' },
  { keys: ['philosophy'], genre: 'Filosofia' },
  { keys: ['religion', 'spirituality'], genre: 'Religião e Espiritualidade' },
  { keys: ['science', 'physics', 'biology'], genre: 'Ciência' },
  { keys: ['history'], genre: 'História' },
  { keys: ['humor', 'comedy'], genre: 'Humor' },
  { keys: ['plays', 'drama'], genre: 'Teatro' },
  { keys: ['poetry'], genre: 'Poesia' },
  { keys: ['short stories'], genre: 'Contos' },
  { keys: ['brazilian literature', 'brazil'], genre: 'Literatura Brasileira' },
  { keys: ['classic'], genre: 'Clássicos' },
  { keys: ['romance', 'love'], genre: 'Romance' },
  { keys: ['textbook', 'study and teaching'], genre: 'Acadêmico' },
  { keys: ['fiction', 'literature'], genre: 'Ficção Contemporânea' },
];

// Escolhe o gênero cuja palavra-chave aparece primeiro no texto de assuntos.
export function genreFromSubjects(subjectsText) {
  const text = String(subjectsText || '').toLowerCase();
  let best = 'Outros';
  let bestIndex = Infinity;
  SUBJECT_TO_GENRE.forEach(({ keys, genre }) => {
    keys.forEach((key) => {
      const idx = text.indexOf(key);
      if (idx !== -1 && idx < bestIndex) {
        bestIndex = idx;
        best = genre;
      }
    });
  });
  return best;
}

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function sameGenre(a, b) {
  return normalize(a) !== '' && normalize(a) === normalize(b);
}
