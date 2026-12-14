-- Run this script in the Supabase SQL Editor for the project configured in
-- index.html and jubging.html.
-- The anon policies below allow this client-only portal to read/write rows
-- without Supabase Auth. That makes every submission and PPT publicly
-- accessible to anyone who can reach this project's Data API. Use only for a
-- private demo; production use needs Supabase Auth or a server-side API.

CREATE TABLE IF NOT EXISTS public.submissions (
  id TEXT PRIMARY KEY,
  team_name TEXT NOT NULL,
  track TEXT NOT NULL,
  leader_name TEXT NOT NULL,
  leader_email TEXT NOT NULL,
  phone TEXT NOT NULL,
  college TEXT NOT NULL,
  project_title TEXT NOT NULL DEFAULT '',
  abstract TEXT NOT NULL DEFAULT '',
  ppt_url TEXT NOT NULL DEFAULT '',
  repo_url TEXT,
  file_name TEXT,
  file_data TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  score_problem NUMERIC,
  score_innovation NUMERIC,
  score_feasibility NUMERIC,
  score_technical NUMERIC,
  score_presentation NUMERIC,
  total_score NUMERIC,
  judge_remarks TEXT,
  evaluated_at TIMESTAMPTZ
);

ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS file_name TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS file_data TEXT;

CREATE TABLE IF NOT EXISTS public.allowed_teams (
  team_name TEXT PRIMARY KEY,
  allowed BOOLEAN NOT NULL DEFAULT TRUE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hackathon_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allowed_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathon_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.submissions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.allowed_teams TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hackathon_settings TO anon;

DROP POLICY IF EXISTS "Portal access submissions" ON public.submissions;
CREATE POLICY "Portal access submissions" ON public.submissions
  FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Portal access allowed teams" ON public.allowed_teams;
CREATE POLICY "Portal access allowed teams" ON public.allowed_teams
  FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Portal access hackathon settings" ON public.hackathon_settings;
CREATE POLICY "Portal access hackathon settings" ON public.hackathon_settings
  FOR ALL TO anon USING (true) WITH CHECK (true);
