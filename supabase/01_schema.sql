-- =====================================================================
-- 01_schema.sql — Дерекқор схемасы (кестелер, байланыстар, функциялар)
-- Жоба: «Жасанды интеллект негізінде бақылау тапсырмаларын әзірлеу»
-- Орындау: Supabase → SQL Editor → осы файлдың бүкіл мәтінін қойып → Run.
-- Ескерту: бұл файл БІР РЕТ орындалады (кестелер бұрын жоқ болса).
-- Кейінгі кезеңдерге қажет кестелер де осында бірден жасалады, сондықтан
-- 2–5 кезеңдерде схеманы қайта құру қажет болмайды.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Жалпы көмекші: updated_at өрісін автоматты жаңарту
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =====================================================================
-- 1. ОҚУ БАҒДАРЛАМАСЫ (КТЖ)
-- =====================================================================

-- КТЖ нұсқасы. Жаңа КТЖ жүктелгенде жаңа жол қосылады, ескісі өшпейді.
create table public.curriculum_versions (
  id              uuid primary key default gen_random_uuid(),
  subject         text not null,                 -- «Информатика және жасанды интеллект»
  grade           int  not null check (grade between 1 and 11),
  academic_year   text not null,                 -- «2026–2027»
  title           text not null,
  hours_per_week  int  not null default 1 check (hours_per_week > 0),
  total_hours     int  not null check (total_hours > 0),
  source_note     text,                          -- дереккөз туралы жазба
  tjb_enabled     boolean not null default false, -- ТЖБ режимі (әдепкіде өшірулі)
  is_active       boolean not null default true,
  created_by      uuid references auth.users(id) on delete set null, -- seed үшін null
  created_at      timestamptz not null default now()
);

-- Тоқсан бөлімдерінің атаулары
create table public.curriculum_sections (
  id                    uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  quarter               int  not null check (quarter between 1 and 4),
  title                 text not null,
  unique (curriculum_version_id, quarter)
);

-- Оқу мақсаттары (код – мәтін)
create table public.learning_objectives (
  id                    uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  code                  text not null,           -- мысалы 7.3.1.1
  text                  text not null,
  sort_order            int  not null default 0,
  unique (curriculum_version_id, code)
);

-- Сабақтар: әр сабақ — жеке жазба
create table public.lessons (
  id                    uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  quarter               int  not null check (quarter between 1 and 4),
  lesson_number         int  not null check (lesson_number >= 1), -- 7-сынып КТЖ-да 1–34
  topic                 text not null,
  is_bjb                boolean not null default false,
  bjb_number            int check (bjb_number between 1 and 4),
  is_tjb                boolean not null default false,
  constraint lessons_bjb_consistency check (
    (is_bjb and bjb_number is not null) or (not is_bjb and bjb_number is null)
  ),
  unique (curriculum_version_id, lesson_number)
);

-- Сабақ ↔ оқу мақсаты (бір сабақта бірнеше мақсат болуы мүмкін)
create table public.lesson_objectives (
  lesson_id    uuid not null references public.lessons(id) on delete cascade,
  objective_id uuid not null references public.learning_objectives(id) on delete cascade,
  primary key (lesson_id, objective_id)
);

-- =====================================================================
-- 2. ПАЙДАЛАНУШЫЛАР ЖӘНЕ СЫНЫПТАР
-- =====================================================================

-- Профиль: Supabase Auth пайдаланушысына рөл мен атын қосады.
-- Жазбаны тек сервер (service role) жасайды — клиент өз рөлін өзгерте алмайды.
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        text not null check (role in ('teacher', 'student')),
  full_name   text not null check (char_length(full_name) between 2 and 120),
  login       text unique,  -- оқушы логині (мұғалімде null)
  email       text,         -- мұғалім email-і (оқушыда null)
  created_at  timestamptz not null default now(),
  constraint profiles_role_fields check (
    (role = 'student' and login is not null) or (role = 'teacher' and email is not null)
  )
);

create table public.classes (
  id                    uuid primary key default gen_random_uuid(),
  teacher_id            uuid not null references public.profiles(id) on delete cascade,
  name                  text not null check (char_length(name) between 1 and 60), -- «7 А»
  code                  text not null unique,  -- оқушы тіркелетін код
  curriculum_version_id uuid references public.curriculum_versions(id) on delete set null,
  created_at            timestamptz not null default now()
);

-- Сынып кодын жасау: 6 таңба, шатастыратын таңбаларсыз (0/O, 1/I жоқ)
create or replace function public.generate_class_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  chars  text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text;
  i      int;
begin
  loop
    result := '';
    for i in 1..6 loop
      result := result || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.classes c where c.code = result);
  end loop;
  return result;
end;
$$;

alter table public.classes alter column code set default public.generate_class_code();

create table public.class_members (
  class_id   uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (class_id, student_id)
);

-- =====================================================================
-- 3. ГЕНЕРАЦИЯ ЖӘНЕ ТАПСЫРМАЛАР (2–3 кезеңде қолданылады)
-- =====================================================================

create table public.generation_logs (
  id             uuid primary key default gen_random_uuid(),
  teacher_id     uuid not null references public.profiles(id) on delete cascade,
  model          text not null,
  request        jsonb not null default '{}'::jsonb, -- мұғалім таңдаған параметрлер
  started_at     timestamptz not null default now(),
  duration_ms    int,
  input_tokens   int,
  output_tokens  int,
  attempts       int not null default 1,            -- 2 болса, бір рет қайта сұралған
  status         text not null default 'success' check (status in ('success', 'failed')),
  error_message  text,
  tasks_created  int not null default 0,
  -- нәтиже: қабылданды / өңделді / қайта генерацияланды (мұғалім әрекетінен кейін толады)
  outcome        text check (outcome in ('accepted', 'edited', 'regenerated')),
  created_at     timestamptz not null default now()
);

create index generation_logs_teacher_day_idx on public.generation_logs (teacher_id, created_at);

create table public.tasks (
  id                    uuid primary key default gen_random_uuid(),
  teacher_id            uuid not null references public.profiles(id) on delete cascade,
  curriculum_version_id uuid references public.curriculum_versions(id) on delete set null,
  lesson_id             uuid references public.lessons(id) on delete set null,
  assessment_type       text not null check (assessment_type in ('FB', 'BJB', 'TJB')),
  bjb_number            int check (bjb_number between 1 and 4),
  level                 text not null check (level in ('knowledge', 'application', 'higher')),
  type                  text not null check (type in (
                          'single_choice',   -- бір жауапты тест
                          'multiple_choice', -- көп жауапты тест
                          'matching',        -- сәйкестендіру
                          'short_answer',    -- қысқа жауап
                          'open_answer',     -- ашық жауап
                          'python_practice'  -- Python коды бар практикалық тапсырма
                        )),
  objective_code        text not null,
  stem                  text not null,                        -- тапсырма мәтіні
  options               jsonb not null default '[]'::jsonb,   -- варианттар
  correct_answer        jsonb,                                -- дұрыс жауап (оқушыға берілмейді!)
  descriptors           jsonb not null default '[]'::jsonb,   -- [{text, points}]
  points                int  not null default 1 check (points >= 0),
  explanation           text,
  status                text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  origin                text not null default 'ai' check (origin in ('ai', 'manual')),
  was_edited            boolean not null default false,       -- мұғалім өңдеді ме
  generation_log_id     uuid references public.generation_logs(id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index tasks_teacher_idx on public.tasks (teacher_id, status);
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 4. ТАҒАЙЫНДАУ ЖӘНЕ ОРЫНДАУ (4-кезеңде қолданылады)
-- =====================================================================

create table public.assignments (
  id                 uuid primary key default gen_random_uuid(),
  class_id           uuid not null references public.classes(id) on delete cascade,
  teacher_id         uuid not null references public.profiles(id) on delete cascade,
  title              text not null,
  assessment_type    text not null check (assessment_type in ('FB', 'BJB', 'TJB')),
  instructions       text,
  opens_at           timestamptz,
  due_at             timestamptz,
  is_open            boolean not null default true,
  show_answers_after boolean not null default true, -- тапсырғаннан кейін дұрыс жауапты көрсету
  created_at         timestamptz not null default now()
);

create table public.assignment_tasks (
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  task_id       uuid not null references public.tasks(id) on delete restrict,
  position      int  not null default 0,
  primary key (assignment_id, task_id)
);

create table public.submissions (
  id            uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id    uuid not null references public.profiles(id) on delete cascade,
  status        text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'graded')),
  started_at    timestamptz not null default now(),
  submitted_at  timestamptz,
  score         numeric(6,2),
  max_score     numeric(6,2),
  unique (assignment_id, student_id)
);

create table public.submission_answers (
  id                 uuid primary key default gen_random_uuid(),
  submission_id      uuid not null references public.submissions(id) on delete cascade,
  task_id            uuid not null references public.tasks(id) on delete restrict,
  answer             jsonb,
  is_correct         boolean,
  score              numeric(6,2),
  descriptor_results jsonb,          -- әр дескриптор бойынша балл
  needs_manual_check boolean not null default false, -- ашық жауапты мұғалім тексереді
  checked_by         uuid references public.profiles(id) on delete set null,
  unique (submission_id, task_id)
);

-- =====================================================================
-- 5. САПАНЫ БАҒАЛАУ (5-кезеңде қолданылады)
-- =====================================================================

create table public.task_ratings (
  id               uuid primary key default gen_random_uuid(),
  task_id          uuid not null references public.tasks(id) on delete cascade,
  teacher_id       uuid not null references public.profiles(id) on delete cascade,
  alignment        smallint not null check (alignment between 1 and 5),        -- оқу мақсатына сәйкестігі
  correctness      smallint not null check (correctness between 1 and 5),      -- мазмұнның дұрыстығы
  clarity          smallint not null check (clarity between 1 and 5),          -- тұжырымның анықтығы
  difficulty_fit   smallint not null check (difficulty_fit between 1 and 5),   -- қиындықтың деңгейге сәйкестігі
  language_quality smallint not null check (language_quality between 1 and 5), -- тіл сауаттылығы
  comment          text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (task_id, teacher_id)
);

create trigger task_ratings_updated_at before update on public.task_ratings
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 6. /api/health үшін жеңіл сұраныс (Supabase тегін жобасы тоқтап қалмасын)
-- =====================================================================
create or replace function public.health_ping()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.curriculum_versions;
$$;
