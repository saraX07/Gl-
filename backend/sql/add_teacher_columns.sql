-- =====================================================================
-- QuizArena - Script SQL additif et non destructif pour Supabase
-- Objectif : Aligner public.quizzes et public.questions sur l'espace enseignant
-- ATTENTION : À exécuter manuellement dans Supabase > SQL Editor.
-- Ne supprime ni ne recrée aucune table, aucun UUID et aucune donnée existante.
-- =====================================================================

-- 1. Catégorie du quiz (nullable, valeur par défaut compatible avec l'existant)
ALTER TABLE public.quizzes
ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'Génie logiciel';

-- 2. Tirage aléatoire par niveau de difficulté (nullable, 0 = désactivé / tout tirer)
ALTER TABLE public.quizzes
ADD COLUMN IF NOT EXISTS easy_count INTEGER DEFAULT 0;

ALTER TABLE public.quizzes
ADD COLUMN IF NOT EXISTS medium_count INTEGER DEFAULT 0;

ALTER TABLE public.quizzes
ADD COLUMN IF NOT EXISTS hard_count INTEGER DEFAULT 0;

-- 3. Explication pédagogique optionnelle sur chaque question (nullable)
ALTER TABLE public.questions
ADD COLUMN IF NOT EXISTS explanation TEXT;
