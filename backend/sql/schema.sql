-- ==============================================================================
-- GIRALIVRO: SCHEMA DO BANCO (SUPABASE / POSTGRES)
-- ==============================================================================
-- Espelha o banco de produção da equipe (levantado em 2026-12-03 via
-- information_schema, pg_constraint, pg_policies e pg_enum), já com a
-- migration_condicao_4_niveis.sql aplicada.
--
-- Uso: criar um projeto Supabase NOVO do zero. Supabase > SQL Editor > colar e
-- executar. O script é idempotente (pode rodar mais de uma vez).
-- NÃO rode migration_release_2.sql depois deste arquivo: ele já está incluído.
--
-- Diferenças conhecidas em relação à produção:
--   1. Até migration_remover_permitir_tudo.sql, produção tinha 4 políticas "Permitir tudo em <tabela>" (FOR ALL USING true
--      WITH CHECK true) em profiles, listings, books e wishlist. Elas liberam
--      leitura e escrita para qualquer pessoa com a chave anon e anulam as
--      políticas abaixo. NÃO estão aqui de propósito (falha de segurança).
--   2. Este arquivo acrescenta as políticas que o app precisa e que só
--      funcionavam por causa do "Permitir tudo": INSERT em profiles, UPDATE em
--      wishlist (upsert) e UPDATE em books (tela de editar anúncio).
--   3. Produção ainda tem as tabelas legadas chats, messages, genres e
--      book_genres, vazias e sem uso no código. Não são criadas aqui.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. ENUMS
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'book_condition') THEN
        CREATE TYPE public.book_condition AS ENUM
            ('NOVO', 'EXCELENTE', 'COM_MARCAS', 'BOM', 'RUIM', 'PESSIMO');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'listing_status') THEN
        CREATE TYPE public.listing_status AS ENUM
            ('ATIVO', 'NEGOCIADO', 'EXCLUIDO', 'RESERVADO', 'TROCADO', 'VENDIDO', 'DOADO');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transaction_type') THEN
        CREATE TYPE public.transaction_type AS ENUM
            ('VENDA', 'TROCA', 'DOACAO', 'VENDA_TROCA');
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 2. TABELAS
-- ------------------------------------------------------------------------------

-- Perfis (1:1 com auth.users; criado pelo trigger on_auth_user_created)
CREATE TABLE IF NOT EXISTS public.profiles (
    id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name   VARCHAR,
    email       VARCHAR NOT NULL UNIQUE,
    whatsapp    VARCHAR,
    zip_code    VARCHAR,
    lat         NUMERIC,
    lng         NUMERIC,
    created_at  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Catálogo de livros (metadados da obra, compartilhado entre anúncios)
CREATE TABLE IF NOT EXISTS public.books (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    isbn             VARCHAR UNIQUE,
    title            VARCHAR NOT NULL,
    author           VARCHAR NOT NULL,
    pages            INTEGER,
    cover_image_url  TEXT,            -- uma ou mais URLs separadas por vírgula
    genre            TEXT,
    amazon_price     NUMERIC,
    amazon_url       TEXT,
    created_at       TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Anúncios (exemplar físico de um livro)
CREATE TABLE IF NOT EXISTS public.listings (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                     UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    book_id                     UUID REFERENCES public.books(id) ON DELETE RESTRICT,
    transaction_type            public.transaction_type NOT NULL,
    condition                   public.book_condition NOT NULL,
    price                       NUMERIC,
    observations                TEXT,
    status                      public.listing_status DEFAULT 'ATIVO',
    created_at                  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    condition_origin            VARCHAR DEFAULT 'MANUAL',   -- 'IA' ou 'MANUAL'
    condition_ai_justification  TEXT,
    reservado_para_id           UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    livro_recebido_troca        TEXT
);

-- Lista de desejos (chave composta usuário + livro)
CREATE TABLE IF NOT EXISTS public.wishlist (
    user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    book_id     UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, book_id)
);

-- Conversas de chat (uma por anúncio + interessado)
CREATE TABLE IF NOT EXISTS public.conversas (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id      UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
    anunciante_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    interessado_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status          VARCHAR DEFAULT 'ATIVA',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_conversa_listing_interessado UNIQUE (listing_id, interessado_id)
);

CREATE TABLE IF NOT EXISTS public.mensagens (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversa_id     UUID NOT NULL REFERENCES public.conversas(id) ON DELETE CASCADE,
    remetente_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    conteudo        VARCHAR NOT NULL,
    status_leitura  VARCHAR DEFAULT 'ENVIADA',
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Moderação
CREATE TABLE IF NOT EXISTS public.bloqueios_usuario (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bloqueador_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    bloqueado_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at     TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_bloqueio_dupla UNIQUE (bloqueador_id, bloqueado_id)
);

CREATE TABLE IF NOT EXISTS public.denuncias (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    denunciante_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    denunciado_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    conversa_id     UUID REFERENCES public.conversas(id) ON DELETE SET NULL,
    motivo          TEXT NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Auditoria de mudanças de status dos anúncios
CREATE TABLE IF NOT EXISTS public.auditoria_anuncios (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id       UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
    status_anterior  VARCHAR,
    novo_status      VARCHAR NOT NULL,
    alterado_por     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    detalhes         TEXT,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Interações usadas nas recomendações
CREATE TABLE IF NOT EXISTS public.interacoes_usuario (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    listing_id      UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
    tipo_interacao  VARCHAR NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversas_participantes ON public.conversas(anunciante_id, interessado_id);
CREATE INDEX IF NOT EXISTS idx_conversas_listing ON public.conversas(listing_id);
CREATE INDEX IF NOT EXISTS idx_mensagens_conversa ON public.mensagens(conversa_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_auditoria_listing ON public.auditoria_anuncios(listing_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_interacoes_user ON public.interacoes_usuario(user_id, tipo_interacao);

-- ------------------------------------------------------------------------------
-- 3. TRIGGER: cria o perfil quando um usuário se cadastra
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.email);
  RETURN new;
END;
$function$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversas           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensagens           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bloqueios_usuario   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.denuncias           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria_anuncios  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interacoes_usuario  ENABLE ROW LEVEL SECURITY;

-- Perfis
DROP POLICY IF EXISTS "Perfis públicos são legíveis por todos" ON public.profiles;
CREATE POLICY "Perfis públicos são legíveis por todos" ON public.profiles
    FOR SELECT USING (true);
DROP POLICY IF EXISTS "Usuários podem criar próprio perfil" ON public.profiles;      -- nova
CREATE POLICY "Usuários podem criar próprio perfil" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Usuários podem atualizar próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem atualizar próprio perfil" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Livros
DROP POLICY IF EXISTS "Catálogo de livros legível por todos" ON public.books;
CREATE POLICY "Catálogo de livros legível por todos" ON public.books
    FOR SELECT USING (true);
DROP POLICY IF EXISTS "Usuários logados podem cadastrar no catálogo" ON public.books;
CREATE POLICY "Usuários logados podem cadastrar no catálogo" ON public.books
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Usuários logados podem atualizar o catálogo" ON public.books;  -- nova
CREATE POLICY "Usuários logados podem atualizar o catálogo" ON public.books
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Anúncios
DROP POLICY IF EXISTS "Anúncios são públicos para leitura" ON public.listings;
CREATE POLICY "Anúncios são públicos para leitura" ON public.listings
    FOR SELECT USING (true);
DROP POLICY IF EXISTS "Usuários logados podem criar anúncios" ON public.listings;
CREATE POLICY "Usuários logados podem criar anúncios" ON public.listings
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Dono do anúncio pode atualizar" ON public.listings;
CREATE POLICY "Dono do anúncio pode atualizar" ON public.listings
    FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Dono do anúncio pode deletar" ON public.listings;
CREATE POLICY "Dono do anúncio pode deletar" ON public.listings
    FOR DELETE USING (auth.uid() = user_id);

-- Wishlist
DROP POLICY IF EXISTS "Dono pode ler própria wishlist" ON public.wishlist;
CREATE POLICY "Dono pode ler própria wishlist" ON public.wishlist
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Dono pode adicionar na wishlist" ON public.wishlist;
CREATE POLICY "Dono pode adicionar na wishlist" ON public.wishlist
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Dono pode atualizar própria wishlist" ON public.wishlist;    -- nova (upsert)
CREATE POLICY "Dono pode atualizar própria wishlist" ON public.wishlist
    FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Dono pode remover da wishlist" ON public.wishlist;
CREATE POLICY "Dono pode remover da wishlist" ON public.wishlist
    FOR DELETE USING (auth.uid() = user_id);

-- Conversas
DROP POLICY IF EXISTS "Participantes podem visualizar conversas" ON public.conversas;
CREATE POLICY "Participantes podem visualizar conversas" ON public.conversas
    FOR SELECT USING (auth.uid() IN (anunciante_id, interessado_id));
DROP POLICY IF EXISTS "Interessado pode iniciar conversa" ON public.conversas;
CREATE POLICY "Interessado pode iniciar conversa" ON public.conversas
    FOR INSERT WITH CHECK (auth.uid() = interessado_id AND interessado_id <> anunciante_id);
DROP POLICY IF EXISTS "Participantes podem atualizar conversa" ON public.conversas;
CREATE POLICY "Participantes podem atualizar conversa" ON public.conversas
    FOR UPDATE USING (auth.uid() IN (anunciante_id, interessado_id));

-- Mensagens
DROP POLICY IF EXISTS "Participantes podem ler mensagens da conversa" ON public.mensagens;
CREATE POLICY "Participantes podem ler mensagens da conversa" ON public.mensagens
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.conversas c
            WHERE c.id = mensagens.conversa_id
              AND auth.uid() IN (c.anunciante_id, c.interessado_id)
        )
    );
DROP POLICY IF EXISTS "Remetente envia mensagem se nao bloqueado" ON public.mensagens;
CREATE POLICY "Remetente envia mensagem se nao bloqueado" ON public.mensagens
    FOR INSERT WITH CHECK (
        auth.uid() = remetente_id
        AND EXISTS (
            SELECT 1 FROM public.conversas c
            WHERE c.id = mensagens.conversa_id
              AND auth.uid() IN (c.anunciante_id, c.interessado_id)
              AND NOT EXISTS (
                  SELECT 1 FROM public.bloqueios_usuario b
                  WHERE (b.bloqueador_id = c.anunciante_id AND b.bloqueado_id = c.interessado_id)
                     OR (b.bloqueador_id = c.interessado_id AND b.bloqueado_id = c.anunciante_id)
              )
        )
    );

-- Moderação
DROP POLICY IF EXISTS "Gerenciar proprios bloqueios" ON public.bloqueios_usuario;
CREATE POLICY "Gerenciar proprios bloqueios" ON public.bloqueios_usuario
    FOR ALL USING (auth.uid() = bloqueador_id) WITH CHECK (auth.uid() = bloqueador_id);
DROP POLICY IF EXISTS "Criar denuncia autenticada" ON public.denuncias;
CREATE POLICY "Criar denuncia autenticada" ON public.denuncias
    FOR INSERT WITH CHECK (auth.uid() = denunciante_id);

-- Auditoria
DROP POLICY IF EXISTS "Participantes leem auditoria" ON public.auditoria_anuncios;
CREATE POLICY "Participantes leem auditoria" ON public.auditoria_anuncios
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.listings l
            WHERE l.id = auditoria_anuncios.listing_id
              AND (l.user_id = auth.uid() OR l.reservado_para_id = auth.uid())
        )
    );
DROP POLICY IF EXISTS "Registrar auditoria autenticado" ON public.auditoria_anuncios;
CREATE POLICY "Registrar auditoria autenticado" ON public.auditoria_anuncios
    FOR INSERT WITH CHECK (auth.uid() = alterado_por);

-- Interações
DROP POLICY IF EXISTS "Gerenciar proprias interacoes" ON public.interacoes_usuario;
CREATE POLICY "Gerenciar proprias interacoes" ON public.interacoes_usuario
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 5. REALTIME (chat) E STORAGE (fotos)
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'mensagens'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.mensagens;
    END IF;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('book-covers', 'book-covers', true)
ON CONFLICT (id) DO NOTHING;
-- As políticas de upload do bucket book-covers não foram levantadas da produção;
-- confira em Storage > Policies ao criar um projeto novo.
