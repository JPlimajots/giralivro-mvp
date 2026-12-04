-- ==============================================================================
-- ROLLBACK de migration_remover_permitir_tudo.sql
-- ==============================================================================
-- Use SÓ se algum fluxo do app quebrar depois da migration. Recria as 4
-- políticas abertas exatamente como estavam (volta a falha de segurança).
-- As 3 políticas novas podem ficar: elas não atrapalham.

BEGIN;

DROP POLICY IF EXISTS "Permitir tudo em profiles" ON public.profiles;
CREATE POLICY "Permitir tudo em profiles" ON public.profiles FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir tudo em listings" ON public.listings;
CREATE POLICY "Permitir tudo em listings" ON public.listings FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir tudo em books" ON public.books;
CREATE POLICY "Permitir tudo em books" ON public.books FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir tudo em wishlist" ON public.wishlist;
CREATE POLICY "Permitir tudo em wishlist" ON public.wishlist FOR ALL USING (true) WITH CHECK (true);

COMMIT;
