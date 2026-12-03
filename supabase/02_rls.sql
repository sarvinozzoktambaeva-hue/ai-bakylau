-- =====================================================================
-- 02_rls.sql — Қолжетімділік ережелері (Row Level Security)
-- 01_schema.sql-ден КЕЙІН орындалады.
-- Негізгі қағида:
--   • мұғалім тек өз сыныптарын, өз тапсырмаларын, өз оқушыларын көреді;
--   • оқушы тек өз сыныбын, өз жұмыстарын көреді;
--   • оқушы tasks кестесін (дұрыс жауаптарды) мүлде оқи алмайды —
--     тапсырма мәтіні оған 4-кезеңде сервер арқылы, жауапсыз беріледі;
--   • профиль, сыныпқа қосылу, журнал, баға қою — тек сервер арқылы.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Рұқсаттар (Supabase Data API үшін). RLS бәрібір әр жолды тексереді.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
revoke all on all tables in schema public from anon;
grant execute on function public.health_ping() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Көмекші функциялар (security definer — RLS-тің өзін-өзі шақыруын болдырмайды)
-- ---------------------------------------------------------------------
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher');
$$;

create or replace function public.owns_class(p_class_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.classes c where c.id = p_class_id and c.teacher_id = auth.uid());
$$;

create or replace function public.is_class_member(p_class_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.class_members m where m.class_id = p_class_id and m.student_id = auth.uid());
$$;

create or replace function public.teacher_has_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.class_members m
    join public.classes c on c.id = m.class_id
    where m.student_id = p_student_id and c.teacher_id = auth.uid()
  );
$$;

create or replace function public.owns_curriculum_version(p_version_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.curriculum_versions v
    where v.id = p_version_id and v.created_by = auth.uid()
  );
$$;

create or replace function public.owns_assignment(p_assignment_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assignments a where a.id = p_assignment_id and a.teacher_id = auth.uid());
$$;

create or replace function public.owns_submission(p_submission_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.submissions s where s.id = p_submission_id and s.student_id = auth.uid());
$$;

create or replace function public.teacher_owns_submission(p_submission_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.submissions s
    join public.assignments a on a.id = s.assignment_id
    where s.id = p_submission_id and a.teacher_id = auth.uid()
  );
$$;

revoke execute on function public.is_teacher(), public.owns_class(uuid), public.is_class_member(uuid),
  public.teacher_has_student(uuid), public.owns_curriculum_version(uuid), public.owns_assignment(uuid),
  public.owns_submission(uuid), public.teacher_owns_submission(uuid) from public, anon;
grant execute on function public.is_teacher(), public.owns_class(uuid), public.is_class_member(uuid),
  public.teacher_has_student(uuid), public.owns_curriculum_version(uuid), public.owns_assignment(uuid),
  public.owns_submission(uuid), public.teacher_owns_submission(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- RLS қосу
-- ---------------------------------------------------------------------
alter table public.curriculum_versions  enable row level security;
alter table public.curriculum_sections  enable row level security;
alter table public.learning_objectives  enable row level security;
alter table public.lessons              enable row level security;
alter table public.lesson_objectives    enable row level security;
alter table public.profiles             enable row level security;
alter table public.classes              enable row level security;
alter table public.class_members        enable row level security;
alter table public.generation_logs      enable row level security;
alter table public.tasks                enable row level security;
alter table public.assignments          enable row level security;
alter table public.assignment_tasks     enable row level security;
alter table public.submissions          enable row level security;
alter table public.submission_answers   enable row level security;
alter table public.task_ratings         enable row level security;

-- ---------------------------------------------------------------------
-- Оқу бағдарламасы: кірген кез келген пайдаланушы оқиды.
-- Жаңа КТЖ нұсқасын тек мұғалім қосады және тек өз нұсқасын өзгертеді.
-- Ресми seed нұсқасы (created_by = null) ешкімге өзгертілмейді.
-- ---------------------------------------------------------------------
create policy "curriculum_versions: read" on public.curriculum_versions
  for select to authenticated using (true);
create policy "curriculum_versions: teacher insert" on public.curriculum_versions
  for insert to authenticated with check (public.is_teacher() and created_by = auth.uid());
create policy "curriculum_versions: owner update" on public.curriculum_versions
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy "curriculum_sections: read" on public.curriculum_sections
  for select to authenticated using (true);
create policy "curriculum_sections: owner write" on public.curriculum_sections
  for all to authenticated
  using (public.owns_curriculum_version(curriculum_version_id))
  with check (public.owns_curriculum_version(curriculum_version_id));

create policy "learning_objectives: read" on public.learning_objectives
  for select to authenticated using (true);
create policy "learning_objectives: owner write" on public.learning_objectives
  for all to authenticated
  using (public.owns_curriculum_version(curriculum_version_id))
  with check (public.owns_curriculum_version(curriculum_version_id));

create policy "lessons: read" on public.lessons
  for select to authenticated using (true);
create policy "lessons: owner write" on public.lessons
  for all to authenticated
  using (public.owns_curriculum_version(curriculum_version_id))
  with check (public.owns_curriculum_version(curriculum_version_id));

create policy "lesson_objectives: read" on public.lesson_objectives
  for select to authenticated using (true);
create policy "lesson_objectives: owner write" on public.lesson_objectives
  for all to authenticated
  using (exists (select 1 from public.lessons l where l.id = lesson_id
                 and public.owns_curriculum_version(l.curriculum_version_id)))
  with check (exists (select 1 from public.lessons l where l.id = lesson_id
                 and public.owns_curriculum_version(l.curriculum_version_id)));

-- ---------------------------------------------------------------------
-- Профильдер: әркім өзін көреді; мұғалім өз сыныптарындағы оқушыларды көреді.
-- Жазу саясаты жоқ → профильді тек сервер жасайды (рөлді ешкім өзі ауыстыра алмайды).
-- ---------------------------------------------------------------------
create policy "profiles: self or own students" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.teacher_has_student(id));

-- ---------------------------------------------------------------------
-- Сыныптар
-- ---------------------------------------------------------------------
create policy "classes: teacher or member read" on public.classes
  for select to authenticated
  using (teacher_id = auth.uid() or public.is_class_member(id));
create policy "classes: teacher insert" on public.classes
  for insert to authenticated
  with check (teacher_id = auth.uid() and public.is_teacher());
create policy "classes: teacher update" on public.classes
  for update to authenticated
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy "classes: teacher delete" on public.classes
  for delete to authenticated using (teacher_id = auth.uid());

-- Сынып мүшелері: қосу тек сервер арқылы (сынып кодын тексергеннен кейін)
create policy "class_members: read" on public.class_members
  for select to authenticated
  using (student_id = auth.uid() or public.owns_class(class_id));
create policy "class_members: teacher remove" on public.class_members
  for delete to authenticated using (public.owns_class(class_id));

-- ---------------------------------------------------------------------
-- Генерация журналы: мұғалім өзінікін тек оқиды; жазады тек сервер
-- (статистика нақты болуы үшін).
-- ---------------------------------------------------------------------
create policy "generation_logs: own read" on public.generation_logs
  for select to authenticated using (teacher_id = auth.uid());

-- ---------------------------------------------------------------------
-- Тапсырмалар: тек иесі-мұғалім. Оқушыға саясат ЖОҚ (дұрыс жауап жасырын).
-- ---------------------------------------------------------------------
create policy "tasks: owner read" on public.tasks
  for select to authenticated using (teacher_id = auth.uid());
create policy "tasks: owner insert" on public.tasks
  for insert to authenticated with check (teacher_id = auth.uid() and public.is_teacher());
create policy "tasks: owner update" on public.tasks
  for update to authenticated using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy "tasks: owner delete" on public.tasks
  for delete to authenticated using (teacher_id = auth.uid());

-- ---------------------------------------------------------------------
-- Тағайындаулар
-- ---------------------------------------------------------------------
create policy "assignments: teacher or member read" on public.assignments
  for select to authenticated
  using (teacher_id = auth.uid() or public.is_class_member(class_id));
create policy "assignments: teacher insert" on public.assignments
  for insert to authenticated
  with check (teacher_id = auth.uid() and public.owns_class(class_id));
create policy "assignments: teacher update" on public.assignments
  for update to authenticated
  using (teacher_id = auth.uid())
  with check (teacher_id = auth.uid() and public.owns_class(class_id));
create policy "assignments: teacher delete" on public.assignments
  for delete to authenticated using (teacher_id = auth.uid());

-- Тағайындаудағы тапсырмалар: тек мұғалім (оқушыға сервер арқылы беріледі)
create policy "assignment_tasks: teacher all" on public.assignment_tasks
  for all to authenticated
  using (public.owns_assignment(assignment_id))
  with check (
    public.owns_assignment(assignment_id)
    and exists (select 1 from public.tasks t where t.id = task_id and t.teacher_id = auth.uid())
  );

-- ---------------------------------------------------------------------
-- Жұмыстар мен жауаптар: оқушы өзінікін, мұғалім өз тағайындауларын көреді.
-- Жазу (жауап сақтау, тексеру, балл) — тек сервер арқылы (4-кезең).
-- ---------------------------------------------------------------------
create policy "submissions: student own read" on public.submissions
  for select to authenticated using (student_id = auth.uid());
create policy "submissions: teacher read" on public.submissions
  for select to authenticated using (public.owns_assignment(assignment_id));

create policy "submission_answers: student own read" on public.submission_answers
  for select to authenticated using (public.owns_submission(submission_id));
create policy "submission_answers: teacher read" on public.submission_answers
  for select to authenticated using (public.teacher_owns_submission(submission_id));
create policy "submission_answers: teacher manual check" on public.submission_answers
  for update to authenticated
  using (public.teacher_owns_submission(submission_id))
  with check (public.teacher_owns_submission(submission_id));

-- ---------------------------------------------------------------------
-- Сапа бағалары: мұғалім тек өз тапсырмаларын бағалайды
-- ---------------------------------------------------------------------
create policy "task_ratings: own all" on public.task_ratings
  for all to authenticated
  using (teacher_id = auth.uid())
  with check (
    teacher_id = auth.uid()
    and exists (select 1 from public.tasks t where t.id = task_id and t.teacher_id = auth.uid())
  );
