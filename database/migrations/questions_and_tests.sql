-- 1. QUESTIONS TABLE (Safe public columns; answer keys are NEVER stored here)
CREATE TABLE public.questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_level INTEGER NOT NULL CHECK (class_level IN (10, 12)),
    subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    chapter_id TEXT NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('mcq', 'short-answer')),
    text TEXT NOT NULL,
    marks INTEGER NOT NULL DEFAULT 1,
    options JSONB DEFAULT '[]'::jsonb, -- Array of strings for MCQs: ["Option A", "Option B", ...]
    source_year INTEGER,
    source_label TEXT NOT NULL DEFAULT 'sample' CHECK (source_label IN ('verified-pyq', 'sample')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. QUESTION ANSWERS TABLE (Confidential: Answer keys & explanations)
-- Isolated in its own table so students can NEVER select correct answers over the API
CREATE TABLE public.question_answers (
    question_id UUID PRIMARY KEY REFERENCES public.questions(id) ON DELETE CASCADE,
    correct_option_index INTEGER, -- For MCQs: 0, 1, 2, 3
    keywords JSONB DEFAULT '[]'::jsonb, -- For short-answer keyword matching: ["discriminant", "real roots"]
    sample_answer TEXT,
    explanation TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. TESTS TABLE (Mock tests and topic practice sets)
CREATE TABLE public.tests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    class_level INTEGER NOT NULL CHECK (class_level IN (10, 12)),
    subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'mock' CHECK (type IN ('mock', 'revision')),
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. TEST_QUESTIONS TABLE (Join table linking questions to tests in specific order)
CREATE TABLE public.test_questions (
    test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    question_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (test_id, question_id)
);

-- 5. DAILY_QUESTIONS TABLE (Question of the Day)
CREATE TABLE public.daily_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_level INTEGER NOT NULL CHECK (class_level IN (10, 12)),
    date DATE NOT NULL,
    question_text TEXT NOT NULL,
    chapter_id TEXT NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    concepts JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of concept keyword groups
    needed_hits INTEGER NOT NULL DEFAULT 2,
    sample_answer TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_daily_per_class_date UNIQUE (class_level, date)
);