-- 작업 우선순위와 마감일. 달력 위치는 계속 scheduled_date를 따른다.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'task_priority' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.task_priority AS ENUM ('none', 'low', 'medium', 'high');
  END IF;
END
$$;

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS priority public.task_priority NOT NULL DEFAULT 'none';

ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS due_date date NULL;
