DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'task_status' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.task_status AS ENUM ('todo', 'in_progress', 'in_review', 'done');
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(btrim(name)) > 0),
  description text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT 'blue',
  icon text NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS projects_user_id_sort_idx
  ON public.projects (user_id, is_archived, sort_order, created_at);

DROP TRIGGER IF EXISTS set_projects_updated_at ON public.projects;
CREATE TRIGGER set_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  project_id uuid NULL REFERENCES public.projects(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) > 0),
  description text NOT NULL DEFAULT '',
  status public.task_status NOT NULL DEFAULT 'todo',
  scheduled_date date NOT NULL DEFAULT CURRENT_DATE,
  sort_order integer NOT NULL DEFAULT 0,
  completed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS tasks_user_scheduled_date_idx
  ON public.tasks (user_id, scheduled_date, sort_order);

CREATE INDEX IF NOT EXISTS tasks_project_id_idx
  ON public.tasks (project_id);

DROP TRIGGER IF EXISTS set_tasks_updated_at ON public.tasks;
CREATE TRIGGER set_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.subtasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  parent_id uuid NULL REFERENCES public.subtasks(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) > 0),
  status public.task_status NOT NULL DEFAULT 'todo',
  depth smallint NOT NULL DEFAULT 1 CHECK (depth BETWEEN 1 AND 5),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT subtasks_no_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX IF NOT EXISTS subtasks_task_id_sort_idx
  ON public.subtasks (task_id, depth, sort_order);

CREATE INDEX IF NOT EXISTS subtasks_parent_id_idx
  ON public.subtasks (parent_id);

CREATE INDEX IF NOT EXISTS subtasks_user_id_idx
  ON public.subtasks (user_id);

DROP TRIGGER IF EXISTS set_subtasks_updated_at ON public.subtasks;
CREATE TRIGGER set_subtasks_updated_at
  BEFORE UPDATE ON public.subtasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tasks TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subtasks TO anon, authenticated;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;

-- Authenticated policies (no deprecated auth.role(), subselect on auth.uid() for InitPlan)
CREATE POLICY "projects_select_authenticated" ON public.projects
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "projects_insert_authenticated" ON public.projects
  FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "projects_update_authenticated" ON public.projects
  FOR UPDATE TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id)
  WITH CHECK (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "projects_delete_authenticated" ON public.projects
  FOR DELETE TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "tasks_select_authenticated" ON public.tasks
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "tasks_insert_authenticated" ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "tasks_update_authenticated" ON public.tasks
  FOR UPDATE TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id)
  WITH CHECK (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "tasks_delete_authenticated" ON public.tasks
  FOR DELETE TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "subtasks_select_authenticated" ON public.subtasks
  FOR SELECT TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "subtasks_insert_authenticated" ON public.subtasks
  FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "subtasks_update_authenticated" ON public.subtasks
  FOR UPDATE TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id)
  WITH CHECK (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "subtasks_delete_authenticated" ON public.subtasks
  FOR DELETE TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id);

-- Pre-auth single-workspace anon policies (restricted strictly to user_id IS NULL)
CREATE POLICY "projects_select_anon_workspace" ON public.projects
  FOR SELECT TO anon
  USING (user_id IS NULL);

CREATE POLICY "projects_insert_anon_workspace" ON public.projects
  FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

CREATE POLICY "projects_update_anon_workspace" ON public.projects
  FOR UPDATE TO anon
  USING (user_id IS NULL)
  WITH CHECK (user_id IS NULL);

CREATE POLICY "projects_delete_anon_workspace" ON public.projects
  FOR DELETE TO anon
  USING (user_id IS NULL);

CREATE POLICY "tasks_select_anon_workspace" ON public.tasks
  FOR SELECT TO anon
  USING (user_id IS NULL);

CREATE POLICY "tasks_insert_anon_workspace" ON public.tasks
  FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

CREATE POLICY "tasks_update_anon_workspace" ON public.tasks
  FOR UPDATE TO anon
  USING (user_id IS NULL)
  WITH CHECK (user_id IS NULL);

CREATE POLICY "tasks_delete_anon_workspace" ON public.tasks
  FOR DELETE TO anon
  USING (user_id IS NULL);

CREATE POLICY "subtasks_select_anon_workspace" ON public.subtasks
  FOR SELECT TO anon
  USING (user_id IS NULL);

CREATE POLICY "subtasks_insert_anon_workspace" ON public.subtasks
  FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

CREATE POLICY "subtasks_update_anon_workspace" ON public.subtasks
  FOR UPDATE TO anon
  USING (user_id IS NULL)
  WITH CHECK (user_id IS NULL);

CREATE POLICY "subtasks_delete_anon_workspace" ON public.subtasks
  FOR DELETE TO anon
  USING (user_id IS NULL);
