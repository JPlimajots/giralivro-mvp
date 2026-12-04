import { supabase } from './supabase';

/**
 * Leva os livros escolhidos no primeiro acesso para a wishlist do usuário.
 * Os ids ficam em user_metadata.interest_book_ids desde o cadastro; assim funciona
 * mesmo quando o Supabase exige confirmar o e-mail (sem sessão no cadastro):
 * a sincronização acontece no primeiro login. Roda uma única vez por conta.
 */
export async function syncOnboardingWishlist(user) {
  const meta = user?.user_metadata || {};
  const ids = Array.isArray(meta.interest_book_ids) ? meta.interest_book_ids : [];
  if (!user?.id || !ids.length || meta.interest_books_synced) return;

  const rows = ids.map((bookId) => ({ user_id: user.id, book_id: bookId }));
  const { error } = await supabase.from('wishlist').upsert(rows, { onConflict: 'user_id,book_id' });
  if (error) {
    console.log('Aviso: não foi possível salvar os livros de interesse na wishlist:', error.message);
    return;
  }
  await supabase.auth.updateUser({ data: { interest_books_synced: true } });
}
