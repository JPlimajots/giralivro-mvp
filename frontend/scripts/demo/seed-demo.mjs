#!/usr/bin/env node
/**
 * Dados de demonstração do GiraLivro.
 *
 *   npm run demo:simular   -> roda tudo em memória, sem tocar no Supabase (teste)
 *   npm run demo:popular   -> cria usuários, catálogo, anúncios, wishlist e conversas
 *   npm run demo:limpar    -> apaga apenas os dados de demonstração
 *
 * Variáveis (arquivo frontend/.env.demo.local, nunca vai para o Git):
 *   SUPABASE_URL               URL do projeto
 *   SUPABASE_SERVICE_ROLE_KEY  chave service_role (Project Settings > API)
 *   DEMO_PASSWORD              senha de todas as contas demo (padrão: GiraLivro@2026)
 *   GOOGLE_BOOKS_API_KEY       opcional; evita limite de requisições do Google Books
 *
 * Tudo o que o script cria usa e-mails @giralivro.demo, e o modo --limpar só
 * apaga esses usuários (os anúncios, conversas e wishlist deles vão junto por
 * cascata) e os livros do catálogo que não estiverem em uso por outras contas.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { CATALOGO } from './catalogo.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_FILE = path.join(__dirname, 'catalogo-resolvido.json');
const DEMO_DOMAIN = '@giralivro.demo';
const ARGS = new Set(process.argv.slice(2));
const MODE = ARGS.has('--limpar') ? 'limpar' : ARGS.has('--simular') ? 'simular' : 'popular';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'GiraLivro@2026';

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

// Gerador pseudoaleatório com semente fixa: rodar de novo gera os mesmos dados
function mulberry32(seed) {
  return function rand() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261204);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const sample = (arr, n) => {
  const copy = [...arr];
  const out = [];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  return out;
};
const weighted = (pairs) => {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [value, w] of pairs) {
    if ((r -= w) <= 0) return value;
  }
  return pairs[pairs.length - 1][0];
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const daysAgo = (d, extraMinutes = 0) =>
  new Date(Date.now() - d * 86400000 - extraMinutes * 60000).toISOString();
let quiet = false;
const log = (...a) => (quiet ? undefined : console.log(...a));

function must({ data, error }, context) {
  if (error) throw new Error(`${context}: ${error.message || JSON.stringify(error)}`);
  return data;
}

// ---------------------------------------------------------------------------
// Pessoas e lugares (bairros reais do Recife e região; CEPs aproximados)
// ---------------------------------------------------------------------------
const BAIRROS = [
  { nome: 'Dois Irmãos', cep: '52171-900', lat: -8.0170, lng: -34.9480 },
  { nome: 'Boa Viagem', cep: '51020-010', lat: -8.1196, lng: -34.9008 },
  { nome: 'Casa Forte', cep: '52061-420', lat: -8.0363, lng: -34.9178 },
  { nome: 'Graças', cep: '52011-040', lat: -8.0480, lng: -34.8990 },
  { nome: 'Espinheiro', cep: '52020-020', lat: -8.0440, lng: -34.8920 },
  { nome: 'Madalena', cep: '50610-000', lat: -8.0540, lng: -34.9090 },
  { nome: 'Várzea', cep: '50740-000', lat: -8.0470, lng: -34.9580 },
  { nome: 'Boa Vista', cep: '50050-000', lat: -8.0590, lng: -34.8890 },
  { nome: 'Casa Amarela', cep: '52070-000', lat: -8.0270, lng: -34.9180 },
  { nome: 'Torre', cep: '50710-000', lat: -8.0480, lng: -34.9150 },
  { nome: 'Olinda', cep: '53030-010', lat: -7.9990, lng: -34.8430 },
  { nome: 'Piedade', cep: '54400-000', lat: -8.1680, lng: -34.9180 },
];

const NOMES = [
  'Ana Beatriz Souza', 'Lucas Ferreira', 'Mariana Costa', 'Pedro Henrique Lima', 'Juliana Alves',
  'Rafael Oliveira', 'Beatriz Santos', 'Gabriel Rocha', 'Larissa Melo', 'Thiago Barbosa',
  'Fernanda Cavalcanti', 'Matheus Araújo', 'Camila Nascimento', 'Felipe Monteiro', 'Isabela Ribeiro',
  'Bruno Carvalho', 'Letícia Gomes', 'Vinícius Pereira', 'Amanda Correia', 'Gustavo Teixeira',
  'Natália Freitas', 'Diego Moura', 'Carolina Batista', 'Rodrigo Pinto',
];

const ALL_GENRES = [...new Set(CATALOGO.map((b) => b.genre))];
const OBJETIVOS = ['comprar', 'vender', 'trocar', 'doar'];

function slugEmail(nome) {
  return (
    nome
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .split(' ')
      .filter((_, i, arr) => i === 0 || i === arr.length - 1)
      .join('.') + DEMO_DOMAIN
  );
}

function buildUsers() {
  const users = NOMES.map((nome, i) => {
    const bairro = BAIRROS[i % BAIRROS.length];
    return {
      email: slugEmail(nome),
      full_name: nome,
      bairro,
      favorite_genres: sample(ALL_GENRES, 2 + Math.floor(rand() * 3)),
      objectives: sample(OBJETIVOS, 1 + Math.floor(rand() * 3)),
    };
  });
  // Conta usada ao vivo na apresentação
  users.unshift({
    email: `apresentacao${DEMO_DOMAIN}`,
    full_name: 'Camila Silva',
    bairro: BAIRROS[0],
    favorite_genres: ['Fantasia', 'Ficção Científica', 'Literatura Brasileira'],
    objectives: ['comprar', 'trocar'],
    isPresenter: true,
  });
  return users;
}

// ---------------------------------------------------------------------------
// Catálogo: busca ISBN, capa e páginas no Google Books / Open Library
// ---------------------------------------------------------------------------
function isbn13From(ids = []) {
  const id = ids.find((x) => x.type === 'ISBN_13');
  return id ? id.identifier : null;
}

const stats = { googleRateLimited: 0, networkErrors: 0 };
// Disjuntores: se o Google insistir no 429 ou a rede cair de vez, para de insistir
// e segue o resto do catálogo sem esperar minutos por livro.
const breaker = { google429Streak: 0, googleOff: false, netStreak: 0, offline: false };
const GOOGLE_429_LIMIT = 3;
const NETWORK_FAIL_LIMIT = 6;

// GET com timeout, novas tentativas e espera progressiva. Nunca lança erro: devolve null.
async function fetchJson(url, { tries = 3, source = '' } = {}) {
  if (breaker.offline) return null;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'GiraLivro-demo-seed/1.0' },
        signal: AbortSignal.timeout(15000),
      });
      breaker.netStreak = 0;
      if (res.ok) {
        if (source === 'google') breaker.google429Streak = 0;
        return await res.json();
      }
      if (res.status === 429) {
        if (source === 'google') stats.googleRateLimited++;
        await sleep(2000 * (i + 1));
        continue;
      }
      if (res.status >= 500) {
        await sleep(1500 * (i + 1));
        continue;
      }
      return null;
    } catch {
      // queda de conexão, DNS ou timeout: espera e tenta de novo
      stats.networkErrors++;
      if (++breaker.netStreak >= NETWORK_FAIL_LIMIT) {
        breaker.offline = true;
        log('    sem conexão com as APIs de livros; o restante do catálogo entra sem ISBN e sem capa.');
        return null;
      }
      await sleep(1500 * (i + 1));
    }
  }
  // Esgotou as tentativas por 429
  if (source === 'google' && ++breaker.google429Streak >= GOOGLE_429_LIMIT && !breaker.googleOff) {
    breaker.googleOff = true;
    log('    o Google Books bloqueou as consultas (429); seguindo só com a Open Library.');
    log('    dica: com GOOGLE_BOOKS_API_KEY no .env.demo.local o limite é bem maior.');
  }
  return null;
}

const lastName = (author) => author.split(' ').pop();
const cleanTitle = (title) => title.split(':')[0].trim();

function pickGoogle(items = []) {
  const vols = items.map((it) => it.volumeInfo || {});
  const withIsbn = vols.filter((v) => isbn13From(v.industryIdentifiers));
  const best =
    withIsbn.find((v) => v.language === 'pt' && v.imageLinks?.thumbnail) ||
    withIsbn.find((v) => v.imageLinks?.thumbnail) ||
    withIsbn[0];
  if (!best) return null;
  return {
    isbn: isbn13From(best.industryIdentifiers),
    pages: best.pageCount || null,
    cover_image_url: best.imageLinks?.thumbnail
      ? best.imageLinks.thumbnail.replace('http://', 'https://').replace('&edge=curl', '')
      : null,
  };
}

async function lookupGoogle(book) {
  const key = process.env.GOOGLE_BOOKS_API_KEY ? `&key=${process.env.GOOGLE_BOOKS_API_KEY}` : '';
  const title = cleanTitle(book.title);
  // Do mais específico para o mais amplo
  const queries = [
    `intitle:"${title}" inauthor:"${lastName(book.author)}"&langRestrict=pt`,
    `intitle:"${title}" inauthor:"${lastName(book.author)}"`,
    `${title} ${book.author}`,
  ];
  for (const q of queries) {
    if (breaker.googleOff || breaker.offline) return null;
    const [query, ...extra] = q.split('&');
    const url =
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}` +
      `&printType=books&maxResults=10${extra.length ? '&' + extra.join('&') : ''}${key}`;
    const found = pickGoogle((await fetchJson(url, { source: 'google' }))?.items);
    if (found) return found;
  }
  return null;
}

async function lookupOpenLibrary(book) {
  const url =
    `https://openlibrary.org/search.json?q=${encodeURIComponent(`${cleanTitle(book.title)} ${lastName(book.author)}`)}` +
    `&limit=5&fields=isbn,cover_i,number_of_pages_median`;
  const docs = (await fetchJson(url, { source: 'openlibrary' }))?.docs || [];
  const doc = docs.find((d) => d.isbn?.length || d.cover_i);
  if (!doc) return null;
  const isbns = (doc.isbn || []).filter((x) => x.length === 13);
  return {
    isbn: isbns.find((x) => x.startsWith('97885')) || isbns[0] || null,
    pages: doc.number_of_pages_median || null,
    cover_image_url: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : null,
  };
}

async function resolveCatalog({ offline }) {
  const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {};
  const keyOf = (b) => `${b.title}|${b.author}`;
  const resolved = [];
  let fetched = 0;
  if (!offline && !process.env.GOOGLE_BOOKS_API_KEY) {
    log('    dica: sem GOOGLE_BOOKS_API_KEY o Google Books limita as consultas; o script espera e tenta de novo.');
  }

  for (const book of CATALOGO) {
    const key = keyOf(book);
    let info = cache[key];
    // Só reaproveita do cache o que foi encontrado; faltas são consultadas de novo
    if (info && !info.isbn && !info.cover_image_url) info = null;
    if (!info && offline) {
      const n = String(CATALOGO.indexOf(book)).padStart(4, '0');
      // Na simulação, 1 a cada 7 livros fica sem ISBN para exercitar esse caminho
      const isbn = CATALOGO.indexOf(book) % 7 === 3 ? null : `978850000${n}`;
      info = { isbn, pages: 200, cover_image_url: null, simulated: true };
    }
    if (!info) {
      const google = await lookupGoogle(book);
      const ol = !google?.isbn || !google?.cover_image_url ? await lookupOpenLibrary(book) : null;
      info = {
        isbn: google?.isbn || ol?.isbn || null,
        pages: google?.pages || ol?.pages || null,
        cover_image_url: google?.cover_image_url || ol?.cover_image_url || null,
      };
      if (info.isbn || info.cover_image_url) cache[key] = info;
      fetched++;
      if (fetched % 10 === 0) {
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
        log(`    ${fetched} livros consultados...`);
      }
      if (!breaker.offline) await sleep(process.env.GOOGLE_BOOKS_API_KEY ? 150 : 600);
    }
    resolved.push({ ...book, ...info });
  }
  if (!offline) fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
  const semIsbn = resolved.filter((b) => !b.isbn);
  if (semIsbn.length) {
    log(`    ${semIsbn.length} livros sem ISBN encontrado entram mesmo assim (sem capa, o app mostra a imagem padrão):`);
    log(`      ${semIsbn.map((b) => b.title).join(', ')}`);
  }
  if (stats.googleRateLimited) log(`    o Google Books limitou ${stats.googleRateLimited} consultas (erro 429).`);
  if (stats.networkErrors) log(`    ${stats.networkErrors} falhas de conexão foram tentadas de novo.`);

  // ISBN é único no banco: descarta repetidos (livros sem ISBN são deduplicados por título e autor)
  const seen = new Set();
  return resolved.filter((b) => {
    const k = b.isbn || `${b.title}|${b.author}`;
    return seen.has(k) ? false : seen.add(k);
  });
}

// ---------------------------------------------------------------------------
// Geração dos anúncios, wishlist e conversas (puro, sem rede)
// ---------------------------------------------------------------------------
const JUSTIFICATIVAS_IA = {
  EXCELENTE: 'Capa e lombada íntegras, sem vincos; páginas limpas e sem anotações. Aparência de semi-novo.',
  BOM: 'Sinais leves de uso: pontas levemente gastas e um vinco sutil na lombada. Miolo limpo e legível.',
  RUIM: 'Capa com desgaste visível e páginas amareladas; há grifos em algumas páginas, mas o conteúdo está completo.',
  PESSIMO: 'Lombada quebrada e algumas folhas soltas; manchas de umidade na capa. Leitura possível com cuidado.',
};
const OBSERVACOES = [
  'Li uma vez só, está muito bem conservado.',
  'Livro da faculdade, tem algumas anotações a lápis.',
  'Edição com capa comum. Posso entregar na UFRPE.',
  'Comprei repetido de presente, nunca foi lido.',
  'Entrego no metrô ou combino um ponto perto de casa.',
  'Tem dedicatória na primeira página.',
  'Faz parte da minha estante, quero abrir espaço para novos livros.',
  'Aceito troca por outro livro do mesmo gênero.',
  'Páginas um pouco amareladas pelo tempo, nada que atrapalhe a leitura.',
  '',
];
const FATOR_CONDICAO = { EXCELENTE: 1, BOM: 0.8, RUIM: 0.55, PESSIMO: 0.35 };

function priceFor(condition) {
  const base = 25 + Math.floor(rand() * 40); // R$ 25 a 64
  return Math.max(5, Math.round(base * FATOR_CONDICAO[condition]) - 0.1);
}

function buildListings(books, users) {
  const presenter = users.find((u) => u.isPresenter);
  const others = users.filter((u) => !u.isPresenter);
  const listings = [];

  const newListing = (book, owner, overrides = {}) => {
    const transaction_type = weighted([
      ['TROCA', 35], ['VENDA', 30], ['VENDA_TROCA', 20], ['DOACAO', 15],
    ]);
    const condition = weighted([['EXCELENTE', 30], ['BOM', 38], ['RUIM', 22], ['PESSIMO', 10]]);
    const byIA = rand() < 0.55;
    const l = {
      key: `L${listings.length + 1}`,
      bookKey: book.isbn || `${book.title}|${book.author}`,
      genre: book.genre,
      ownerEmail: owner.email,
      transaction_type,
      condition,
      price: transaction_type === 'VENDA' || transaction_type === 'VENDA_TROCA' ? priceFor(condition) : null,
      observations: pick(OBSERVACOES),
      condition_origin: byIA ? 'IA' : 'MANUAL',
      condition_ai_justification: byIA ? JUSTIFICATIVAS_IA[condition] : null,
      status: 'ATIVO',
      created_at: daysAgo(1 + Math.floor(rand() * 45), Math.floor(rand() * 600)),
      ...overrides,
    };
    if (l.transaction_type !== 'VENDA' && l.transaction_type !== 'VENDA_TROCA') l.price = null;
    listings.push(l);
    return l;
  };

  // ~100 anúncios ativos de outras pessoas, cobrindo todos os gêneros
  const shuffled = sample(books, books.length);
  shuffled.forEach((book, i) => {
    const copies = i < 20 ? 2 : i < 85 ? 1 : 0;
    for (let c = 0; c < copies; c++) newListing(book, pick(others));
  });

  // Histórico de outras pessoas (aparece na estante delas)
  sample(listings, 8).forEach((l, i) => {
    l.status = ['TROCADO', 'VENDIDO', 'DOADO', 'NEGOCIADO'][i % 4];
  });

  // Estante da conta de apresentação: 6 anúncios em estados diferentes
  const keyOfBook = (b) => b.isbn || `${b.title}|${b.author}`;
  const presenterBooks = sample(books.filter((b) => !listings.some((l) => l.bookKey === keyOfBook(b))), 6);
  const states = ['ATIVO', 'ATIVO', 'ATIVO', 'RESERVADO', 'TROCADO', 'VENDIDO'];
  presenterBooks.forEach((book, i) => {
    const forced = states[i] === 'VENDIDO' ? { transaction_type: 'VENDA' } : states[i] === 'TROCADO' ? { transaction_type: 'TROCA' } : {};
    const l = newListing(book, presenter, { status: states[i], ...forced });
    if (l.transaction_type === 'VENDA' && l.price == null) l.price = priceFor(l.condition);
  });

  return listings;
}

function buildWishlists(books, users, listings) {
  const rows = [];
  const presenter = users.find((u) => u.isPresenter);
  // Conta de apresentação: livros dos gêneros favoritos que têm anúncio ativo de outra pessoa
  const wanted = listings
    .filter((l) => l.status === 'ATIVO' && l.ownerEmail !== presenter.email && presenter.favorite_genres.includes(l.genre))
    .map((l) => l.bookKey);
  [...new Set(wanted)].slice(0, 5).forEach((bookKey) => rows.push({ email: presenter.email, bookKey }));
  users
    .filter((u) => !u.isPresenter)
    .forEach((u) => {
      const pool = books.filter((b) => u.favorite_genres.includes(b.genre));
      sample(pool.length ? pool : books, 2 + Math.floor(rand() * 3)).forEach((b) =>
        rows.push({ email: u.email, bookKey: b.isbn || `${b.title}|${b.author}` })
      );
    });
  return rows;
}

function buildConversations(users, listings) {
  const presenter = users.find((u) => u.isPresenter);
  const convs = [];
  const active = listings.filter((l) => l.status === 'ATIVO' && l.ownerEmail !== presenter.email);

  // 1 e 2: Camila interessada em anúncios de outras pessoas
  const [a, b] = sample(
    active.filter((l) => presenter.favorite_genres.includes(l.genre)).length >= 2
      ? active.filter((l) => presenter.favorite_genres.includes(l.genre))
      : active,
    2
  );
  convs.push({
    listingKey: a.key,
    anunciante: a.ownerEmail,
    interessado: presenter.email,
    messages: [
      ['interessado', 'Oi! Esse livro ainda está disponível?'],
      ['anunciante', 'Oi, Camila! Está sim 😊'],
      ['interessado', a.transaction_type.includes('TROCA') ? 'Tenho alguns de fantasia para trocar. Posso te mandar a lista?' : 'Consegue entregar na UFRPE?'],
      ['anunciante', 'Pode sim! Combinamos amanhã à tarde?'],
    ],
  });
  convs.push({
    listingKey: b.key,
    anunciante: b.ownerEmail,
    interessado: presenter.email,
    messages: [
      ['interessado', 'Olá! Qual o estado real das páginas?'],
      ['anunciante', 'Estão inteiras, só um pouco amareladas. Posso mandar mais fotos.'],
    ],
  });

  // 3: alguém interessado no anúncio RESERVADO da Camila
  const reserved = listings.find((l) => l.ownerEmail === presenter.email && l.status === 'RESERVADO');
  const buyer = pick(users.filter((u) => !u.isPresenter));
  reserved.reservado_para_email = buyer.email;
  convs.push({
    listingKey: reserved.key,
    anunciante: presenter.email,
    interessado: buyer.email,
    messages: [
      ['interessado', 'Oi Camila, tenho interesse no seu livro!'],
      ['anunciante', 'Oi! Que bom. Posso reservar pra você.'],
      ['anunciante', '📌 O exemplar foi reservado para você! Combine os detalhes para finalizar.'],
      ['interessado', 'Perfeito, obrigado! Sábado de manhã fica bom?'],
    ],
  });
  return convs;
}

// ---------------------------------------------------------------------------
// Execução no Supabase
// ---------------------------------------------------------------------------
async function listDemoUsers(db) {
  const found = [];
  for (let page = 1; page < 50; page++) {
    const data = must(await db.auth.admin.listUsers({ page, perPage: 200 }), 'listar usuários');
    const batch = data.users || [];
    found.push(...batch.filter((u) => (u.email || '').endsWith(DEMO_DOMAIN)));
    if (batch.length < 200) break;
  }
  return found;
}

async function popular(db, { offline }) {
  log('1/6 Resolvendo catálogo de livros...');
  const books = await resolveCatalog({ offline });
  log(`    ${books.length} livros (${books.filter((b) => b.isbn).length} com ISBN, ${books.filter((b) => b.cover_image_url).length} com capa)`);

  log('2/6 Gravando catálogo...');
  const bookKey = (b) => b.isbn || `${b.title}|${b.author}`;
  const toRow = (b) => ({
    isbn: b.isbn || null,
    title: b.title,
    author: b.author,
    genre: b.genre,
    pages: b.pages,
    cover_image_url: b.cover_image_url,
  });
  const bookIdByKey = {};
  const withIsbn = books.filter((b) => b.isbn);
  if (withIsbn.length) {
    const saved = must(
      await db.from('books').upsert(withIsbn.map(toRow), { onConflict: 'isbn' }).select('id, isbn'),
      'gravar livros'
    );
    saved.forEach((row) => (bookIdByKey[row.isbn] = row.id));
  }
  // Sem ISBN não dá para usar upsert: reaproveita o livro com mesmo título e autor, se existir
  for (const b of books.filter((x) => !x.isbn)) {
    const existing = must(
      await db.from('books').select('id').eq('title', b.title).eq('author', b.author).limit(1),
      `buscar livro ${b.title}`
    );
    if (existing.length) {
      bookIdByKey[bookKey(b)] = existing[0].id;
      if (b.cover_image_url) await db.from('books').update({ cover_image_url: b.cover_image_url }).eq('id', existing[0].id);
    } else {
      const inserted = must(await db.from('books').insert(toRow(b)).select('id'), `gravar livro ${b.title}`);
      bookIdByKey[bookKey(b)] = inserted[0].id;
    }
  }
  log(`    ${Object.keys(bookIdByKey).length} livros no catálogo`);

  log('3/6 Criando usuários de demonstração...');
  const users = buildUsers();
  const existing = Object.fromEntries((await listDemoUsers(db)).map((u) => [u.email, u.id]));
  const userIdByEmail = {};
  for (const u of users) {
    if (existing[u.email]) {
      userIdByEmail[u.email] = existing[u.email];
      continue;
    }
    const data = must(
      await db.auth.admin.createUser({
        email: u.email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: {
          full_name: u.full_name,
          cep: u.bairro.cep,
          favorite_genres: u.favorite_genres,
          objectives: u.objectives,
        },
      }),
      `criar usuário ${u.email}`
    );
    userIdByEmail[u.email] = data.user.id;
  }
  // O trigger on_auth_user_created cria o perfil; aqui completamos CEP e coordenadas
  const profileRows = users.map((u) => ({
    id: userIdByEmail[u.email],
    full_name: u.full_name,
    email: u.email,
    zip_code: u.bairro.cep,
    lat: u.bairro.lat,
    lng: u.bairro.lng,
  }));
  must(await db.from('profiles').upsert(profileRows, { onConflict: 'id' }), 'completar perfis');
  log(`    ${users.length} usuários prontos`);

  log('4/6 Publicando anúncios...');
  const userIds = Object.values(userIdByEmail);
  // Rodar de novo recria os anúncios das contas demo do zero (sem duplicar)
  must(await db.from('listings').delete().in('user_id', userIds), 'limpar anúncios antigos das contas demo');
  const listings = buildListings(books, users);
  const conversations = buildConversations(users, listings);
  const listingRows = listings.map((l) => ({
    user_id: userIdByEmail[l.ownerEmail],
    book_id: bookIdByKey[l.bookKey],
    transaction_type: l.transaction_type,
    condition: l.condition,
    price: l.price,
    observations: l.observations,
    status: l.status,
    condition_origin: l.condition_origin,
    condition_ai_justification: l.condition_ai_justification,
    reservado_para_id: l.reservado_para_email ? userIdByEmail[l.reservado_para_email] : null,
    created_at: l.created_at,
    updated_at: l.created_at,
  }));
  const savedListings = must(await db.from('listings').insert(listingRows).select('id'), 'gravar anúncios');
  const listingIdByKey = Object.fromEntries(listings.map((l, i) => [l.key, savedListings[i].id]));

  const audit = listings
    .filter((l) => l.status !== 'ATIVO')
    .map((l) => ({
      listing_id: listingIdByKey[l.key],
      status_anterior: l.status === 'RESERVADO' ? 'ATIVO' : 'RESERVADO',
      novo_status: l.status,
      alterado_por: userIdByEmail[l.ownerEmail],
      detalhes: 'Dados de demonstração',
    }));
  if (audit.length) must(await db.from('auditoria_anuncios').insert(audit), 'gravar auditoria');
  log(`    ${listings.length} anúncios (${listings.filter((l) => l.status === 'ATIVO').length} ativos)`);

  log('5/6 Montando wishlists...');
  const wishRows = buildWishlists(books, users, listings).map((w) => ({
    user_id: userIdByEmail[w.email],
    book_id: bookIdByKey[w.bookKey],
  }));
  must(await db.from('wishlist').upsert(wishRows, { onConflict: 'user_id,book_id' }), 'gravar wishlist');
  log(`    ${wishRows.length} itens`);

  log('6/6 Criando conversas no chat...');
  let msgCount = 0;
  for (const c of conversations) {
    const conv = must(
      await db
        .from('conversas')
        .insert({
          listing_id: listingIdByKey[c.listingKey],
          anunciante_id: userIdByEmail[c.anunciante],
          interessado_id: userIdByEmail[c.interessado],
          created_at: daysAgo(2),
          updated_at: daysAgo(0, 30),
        })
        .select('id'),
      'criar conversa'
    )[0];
    const msgs = c.messages.map(([who, text], i) => ({
      conversa_id: conv.id,
      remetente_id: userIdByEmail[who === 'anunciante' ? c.anunciante : c.interessado],
      conteudo: text,
      status_leitura: 'LIDA',
      created_at: daysAgo(1, (c.messages.length - i) * 17),
    }));
    must(await db.from('mensagens').insert(msgs), 'gravar mensagens');
    msgCount += msgs.length;
  }
  log(`    ${conversations.length} conversas, ${msgCount} mensagens`);

  log('\nPronto! Conta para a apresentação:');
  log(`  e-mail: apresentacao${DEMO_DOMAIN}`);
  log(`  senha:  ${DEMO_PASSWORD}`);
  log(`Todas as outras contas demo usam a mesma senha (ex.: ${users[1].email}).`);
  return { books, users, listings, wishRows, conversations };
}

async function limpar(db) {
  const users = await listDemoUsers(db);
  log(`Apagando ${users.length} usuários de demonstração (anúncios, wishlist e conversas vão junto)...`);
  for (const u of users) must(await db.auth.admin.deleteUser(u.id), `apagar ${u.email}`);

  let removed = 0;
  // Livro ainda usado em anúncio de conta real: o banco recusa (ON DELETE RESTRICT) e ele fica.
  // Busca por título e autor para pegar também os livros gravados sem ISBN.
  for (const book of CATALOGO) {
    const { error, count } = await db
      .from('books')
      .delete({ count: 'exact' })
      .eq('title', book.title)
      .eq('author', book.author);
    if (!error) removed += count || 0;
  }
  log(`Removidos ${removed} livros do catálogo demo que não estavam em uso.`);
}

// ---------------------------------------------------------------------------
// Cliente falso para --simular: valida enums e chaves como o Postgres faria
// ---------------------------------------------------------------------------
function createFakeClient() {
  const ENUMS = {
    listings: {
      transaction_type: ['VENDA', 'TROCA', 'DOACAO', 'VENDA_TROCA'],
      condition: ['NOVO', 'EXCELENTE', 'COM_MARCAS', 'BOM', 'RUIM', 'PESSIMO'],
      status: ['ATIVO', 'NEGOCIADO', 'EXCLUIDO', 'RESERVADO', 'TROCADO', 'VENDIDO', 'DOADO'],
    },
  };
  const FKS = {
    listings: { user_id: 'profiles', book_id: 'books', reservado_para_id: 'profiles' },
    wishlist: { user_id: 'profiles', book_id: 'books' },
    conversas: { listing_id: 'listings', anunciante_id: 'profiles', interessado_id: 'profiles' },
    mensagens: { conversa_id: 'conversas', remetente_id: 'profiles' },
    auditoria_anuncios: { listing_id: 'listings', alterado_por: 'profiles' },
  };
  const tables = { books: [], profiles: [], listings: [], wishlist: [], conversas: [], mensagens: [], auditoria_anuncios: [] };
  const authUsers = [];
  let seq = 0;
  const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

  const validate = (table, row) => {
    for (const [col, allowed] of Object.entries(ENUMS[table] || {})) {
      if (row[col] != null && !allowed.includes(row[col])) return `invalid input value for enum ${col}: "${row[col]}"`;
    }
    for (const [col, ref] of Object.entries(FKS[table] || {})) {
      if (row[col] != null && !tables[ref].some((r) => r.id === row[col])) return `violates foreign key ${table}.${col}`;
    }
    if (table === 'books' && (!row.title || !row.author)) return 'books.title/author NOT NULL';
    if (table === 'listings' && (!row.transaction_type || !row.condition)) return 'listings enum NOT NULL';
    return null;
  };

  function query(table) {
    let rows = null;
    let op = 'select';
    const filters = [];
    let opts = {};
    const builder = {
      select() { return builder; },
      insert(r) { op = 'insert'; rows = Array.isArray(r) ? r : [r]; return builder; },
      upsert(r, o) { op = 'upsert'; rows = Array.isArray(r) ? r : [r]; opts = o || {}; return builder; },
      delete() { op = 'delete'; return builder; },
      update(r) { op = 'update'; rows = [r]; return builder; },
      limit() { return builder; },
      eq(c, v) { filters.push((x) => x[c] === v); return builder; },
      in(c, vs) { filters.push((x) => vs.includes(x[c])); return builder; },
      then(resolve) { resolve(run()); },
    };
    function run() {
      const t = tables[table];
      if (op === 'insert' || op === 'upsert') {
        const keys = (opts.onConflict || 'id').split(',');
        const out = [];
        for (const r of rows) {
          const row = { ...r };
          const existing = op === 'upsert' ? t.find((x) => keys.every((k) => x[k] === row[k])) : null;
          if (existing) { Object.assign(existing, row); out.push(existing); continue; }
          if (!row.id && table !== 'wishlist') row.id = uuid();
          const err = validate(table, row);
          if (err) return { data: null, error: { message: err } };
          t.push(row);
          out.push(row);
        }
        return { data: out, error: null };
      }
      const match = t.filter((x) => filters.every((f) => f(x)));
      if (op === 'update') {
        match.forEach((x) => Object.assign(x, rows[0]));
        return { data: match, error: null };
      }
      if (op === 'delete') {
        // ON DELETE RESTRICT: livro com anúncio não pode ser apagado
        if (table === 'books' && match.some((b) => tables.listings.some((l) => l.book_id === b.id))) {
          return { data: null, error: { message: 'violates foreign key listings.book_id' }, count: 0 };
        }
        tables[table] = t.filter((x) => !match.includes(x));
        return { data: null, error: null, count: match.length };
      }
      return { data: match, error: null };
    }
    return builder;
  }

  return {
    tables,
    from: query,
    auth: {
      admin: {
        async listUsers() { return { data: { users: authUsers }, error: null }; },
        async createUser({ email, user_metadata }) {
          const user = { id: uuid(), email, user_metadata };
          authUsers.push(user);
          tables.profiles.push({ id: user.id, email, full_name: user_metadata.full_name }); // trigger
          return { data: { user }, error: null };
        },
        async deleteUser(id) {
          const i = authUsers.findIndex((u) => u.id === id);
          authUsers.splice(i, 1);
          // ON DELETE CASCADE do banco real
          const mine = new Set(tables.listings.filter((l) => l.user_id === id).map((l) => l.id));
          for (const [name, rows] of Object.entries(tables)) {
            tables[name] = rows.filter(
              (r) => r.id !== (name === 'profiles' ? id : undefined) && r.user_id !== id && !mine.has(r.listing_id)
            );
          }
          return { data: null, error: null };
        },
      },
    },
  };
}

// ---------------------------------------------------------------------------
async function main() {
  if (MODE === 'simular') {
    const fake = createFakeClient();
    const offline = !fs.existsSync(CACHE_FILE);
    log(`Modo simulação (nada é gravado no Supabase${offline ? '; ISBNs fictícios, sem rede' : ''}).\n`);
    await popular(fake, { offline });
    const t = fake.tables;
    const byStatus = {};
    t.listings.forEach((l) => (byStatus[l.status] = (byStatus[l.status] || 0) + 1));
    const count = (col) => t.listings.reduce((acc, l) => ((acc[l[col]] = (acc[l[col]] || 0) + 1), acc), {});
    log('\nResumo da simulação:');
    log('  status:', byStatus);
    log('  modalidade:', count('transaction_type'));
    log('  condição:', count('condition'));
    log('  gêneros com anúncio ativo:', new Set(t.listings.filter((l) => l.status === 'ATIVO').map((l) => t.books.find((b) => b.id === l.book_id).genre)).size);
    if (ARGS.has('--json')) fs.writeFileSync(path.join(__dirname, 'simulacao.json'), JSON.stringify(t, null, 2));

    // Rodar de novo não pode duplicar livros nem anúncios; limpar remove tudo que é demo
    const before = { books: t.books.length, listings: fake.tables.listings.length };
    quiet = true;
    await popular(fake, { offline });
    const after = { books: fake.tables.books.length, listings: fake.tables.listings.length };
    await limpar(fake);
    quiet = false;
    const ok = before.books === after.books && before.listings === after.listings;
    log(`  segunda execução: ${ok ? 'sem duplicar' : 'DUPLICOU'} (livros ${before.books}->${after.books}, anúncios ${before.listings}->${after.listings})`);
    log(`  depois de limpar: ${fake.tables.books.length} livros, ${fake.tables.listings.length} anúncios`);
    if (!ok) process.exitCode = 1;
    return;
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em frontend/.env.demo.local (veja .env.demo.example).');
    process.exit(1);
  }
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  if (MODE === 'limpar') await limpar(db);
  else await popular(db, { offline: false });
}

main().catch((err) => {
  console.error('\nErro:', err.message);
  process.exit(1);
});
