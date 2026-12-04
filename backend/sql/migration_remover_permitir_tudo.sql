-- ==============================================================================
-- MIGRATION: remover as políticas "Permitir tudo" (falha de segurança)
-- ==============================================================================
-- O banco tinha políticas FOR ALL USING (true) WITH CHECK (true) em profiles,
-- listings, books e wishlist. Como a chave anon vai dentro do app, qualquer
-- pessoa podia ler, alterar ou apagar dados de outros usuários.
--
-- Este script, numa única transação:
--   1. cria as 3 políticas que o app precisa e que só funcionavam por causa do
--      "Permitir tudo" (criar o próprio perfil, upsert na wishlist, editar livro);
--   2. remove as 4 políticas "Permitir tudo".
-- As demais políticas (já existentes) continuam valendo. Pode rodar mais de uma vez.
--
-- Para DESFAZER, rode backend/sql/rollback_permitir_tudo.sql.
-- Como rodar: Supabase > SQL Editor > New query > colar e executar.

BEGIN;

-- 1. Políticas que o app precisa
DROP POLICY IF EXISTS "Usuários podem criar próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem criar próprio perfil" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Dono pode atualizar própria wishlist" ON public.wishlist;
CREATE POLICY "Dono pode atualizar própria wishlist" ON public.wishlist
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários logados podem atualizar o catálogo" ON public.books;
CREATE POLICY "Usuários logados podem atualizar o catálogo" ON public.books
    FOR UPDATE USING (auth.role() = 'authenticated');

-- 2. Remoção das políticas abertas
DROP POLICY IF EXISTS "Permitir tudo em profiles" ON public.profiles;
DROP POLICY IF EXISTS "Permitir tudo em listings" ON public.listings;
DROP POLICY IF EXISTS "Permitir tudo em books"    ON public.books;
DROP POLICY IF EXISTS "Permitir tudo em wishlist" ON public.wishlist;

COMMIT;

-- Conferência: não deve aparecer nenhuma linha "Permitir tudo"
-- select tablename, policyname, cmd from pg_policies
-- where schemaname = 'public' order by tablename, policyname;
