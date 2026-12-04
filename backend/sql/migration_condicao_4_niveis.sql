-- ==============================================================================
-- MIGRATION: condição do livro em 4 níveis (Excelente, Bom, Ruim, Péssimo)
-- ==============================================================================
-- A IA de visão e a tela de anúncio usam 4 níveis, mas o enum book_condition
-- só tinha NOVO, EXCELENTE e COM_MARCAS. Este script apenas ACRESCENTA valores:
-- nenhum dado existente é alterado ou apagado. Pode ser executado mais de uma vez.
--
-- Como rodar: Supabase > SQL Editor > New query > colar e executar.

ALTER TYPE public.book_condition ADD VALUE IF NOT EXISTS 'BOM';
ALTER TYPE public.book_condition ADD VALUE IF NOT EXISTS 'RUIM';
ALTER TYPE public.book_condition ADD VALUE IF NOT EXISTS 'PESSIMO';

-- Conferência (deve listar NOVO, EXCELENTE, COM_MARCAS, BOM, RUIM, PESSIMO):
-- select enum_range(null::public.book_condition);
