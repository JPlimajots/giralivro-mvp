-- ========================================================
-- MIGRATION: Preço de referência Amazon + colunas de perfil
-- Execute no SQL Editor do Supabase (100% idempotente)
-- ========================================================

-- 1. Colunas de ancoragem de preço Amazon na tabela books
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS amazon_price NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS amazon_url TEXT;

-- 2. Garantir colunas de contato/localização usadas no frontend em profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS zip_code VARCHAR(15),
  ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(30);
