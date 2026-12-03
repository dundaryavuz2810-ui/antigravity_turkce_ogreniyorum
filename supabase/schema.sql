-- ============================================================
-- TÜRKÇE ÖĞRENİYORUM — SUPABASE POSTGRESQL + RLS + STORAGE
-- Bu şemayı Supabase SQL Editor üzerinden çalıştırın.
-- Öğrenci verileri tamamen kullanıcıya özel (auth.uid()) izole edilir.
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. Öğrenci Profilleri
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (char_length(trim(first_name)) between 1 and 80),
  last_name text not null check (char_length(trim(last_name)) between 1 and 80),
  username text not null unique check (username ~ '^[a-zA-Z0-9_.-]{3,32}$'),
  email text not null unique,
  birth_date text,
  avatar_url text,
  preferred_level text not null default 'B1' check (preferred_level in ('A1', 'A2', 'B1', 'B2')),
  reset_attempts integer not null default 0,
  reset_locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists birth_date text,
  add column if not exists reset_attempts integer not null default 0,
  add column if not exists reset_locked_until timestamptz;

alter table public.profiles enable row level security;

create policy "Öğrenci kendi profilini görebilir"
  on public.profiles for select
  using (auth.uid() = user_id);

create policy "Öğrenci kendi profilini oluşturabilir"
  on public.profiles for insert
  with check (auth.uid() = user_id);

create policy "Öğrenci kendi profilini güncelleyebilir"
  on public.profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Kullanıcı adıyla giriş desteği için yalnızca user'ın kendi mail çözümlemesi veya RPC
create or replace function public.resolve_login_email(identifier text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  matched_email text;
begin
  select email into matched_email
  from public.profiles
  where lower(username) = lower(trim(identifier))
     or lower(email) = lower(trim(identifier))
  limit 1;
  return matched_email;
end;
$$;

grant execute on function public.resolve_login_email(text) to anon, authenticated;

-- 2. Öğrenci İlerleme ve Günlük 60 Dakika Hedef Verisi
create table if not exists public.student_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_level text not null default 'B1' check (current_level in ('A1', 'A2', 'B1', 'B2')),
  daily_minutes_today integer not null default 0 check (daily_minutes_today >= 0),
  last_active_date date not null default current_date,
  daily_buckets jsonb not null default '{"vocab":0,"grammar":0,"listening_reading":0,"speaking":0}'::jsonb,
  weekly_minutes jsonb not null default '{}'::jsonb,
  total_minutes integer not null default 0 check (total_minutes >= 0),
  total_answered integer not null default 0 check (total_answered >= 0),
  answered_ids jsonb not null default '[]'::jsonb,
  wrong_question_ids jsonb not null default '[]'::jsonb,
  vocab_status jsonb not null default '{}'::jsonb,
  listening_completed jsonb not null default '[]'::jsonb,
  reading_completed jsonb not null default '[]'::jsonb,
  speaking_completed jsonb not null default '[]'::jsonb,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.student_progress
  add column if not exists progress jsonb not null default '{}'::jsonb;

alter table public.student_progress enable row level security;

create policy "Öğrenci yalnızca kendi ilerlemesini okur"
  on public.student_progress for select
  using (auth.uid() = user_id);

create policy "Öğrenci yalnızca kendi ilerlemesini yazar"
  on public.student_progress for insert
  with check (auth.uid() = user_id);

create policy "Öğrenci yalnızca kendi ilerlemesini günceller"
  on public.student_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Sınav Sonuçları
create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_mode text not null,
  level text not null,
  category text,
  score_pct integer not null check (score_pct between 0 and 100),
  correct_count integer not null check (correct_count >= 0),
  total_questions integer not null check (total_questions > 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  wrong_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_exam_results_user_date on public.exam_results(user_id, created_at desc);

alter table public.exam_results enable row level security;

create policy "Öğrenci yalnızca kendi sınav sonuçlarını görür"
  on public.exam_results for select
  using (auth.uid() = user_id);

create policy "Öğrenci yalnızca kendi sınav sonucunu ekler"
  on public.exam_results for insert
  with check (auth.uid() = user_id);

-- 4. Konuşma Akademisi Kayıtları
create table if not exists public.speaking_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('scenario', 'prompt', 'dialogue', 'fluency', 'pronunciation')),
  topic_id text not null,
  transcript text not null,
  feedback jsonb not null default '{}'::jsonb,
  duration_seconds integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.speaking_sessions enable row level security;

create policy "Öğrenci yalnızca kendi konuşma kayıtlarını yönetir"
  on public.speaking_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Yazma Çalışmaları
create table if not exists public.writing_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null,
  level text not null check (level in ('A1', 'A2', 'B1', 'B2')),
  title text not null,
  content text not null,
  word_count integer not null default 0,
  feedback jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.writing_submissions enable row level security;

create policy "Öğrenci yalnızca kendi yazma çalışmalarını yönetir"
  on public.writing_submissions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Profil Fotoğrafları İçin Güvenli Depolama Alanı (Max 2 MB, PNG/JPEG/WebP)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set file_size_limit = 2097152,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'],
    public = false;

create policy "Öğrenci kendi avatar klasörünü okuyabilir"
  on storage.objects for select
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Öğrenci kendi avatar klasörüne yükleyebilir"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Öğrenci kendi avatarını güncelleyebilir"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Öğrenci kendi avatarını silebilir"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
