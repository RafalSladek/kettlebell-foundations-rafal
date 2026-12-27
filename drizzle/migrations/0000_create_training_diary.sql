CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Workout sessions
CREATE TABLE public.workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workout_type text NOT NULL CHECK (workout_type IN ('A', 'B')),
  session_date date NOT NULL DEFAULT current_date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed')),
  duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 0 AND 1440),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 4000),
  warmup_done text[] NOT NULL DEFAULT '{}',
  exercises jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (CASE WHEN jsonb_typeof(exercises) = 'array' THEN jsonb_array_length(exercises) <= 30 ELSE false END),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX workout_sessions_user_date_idx ON public.workout_sessions (user_id, session_date DESC, created_at DESC);
CREATE UNIQUE INDEX workout_sessions_one_draft_per_user ON public.workout_sessions (user_id) WHERE status = 'draft';

GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sessions TO authenticated;
GRANT ALL ON public.workout_sessions TO service_role;

ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view their sessions" ON public.workout_sessions
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can create their sessions" ON public.workout_sessions
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can update their sessions" ON public.workout_sessions
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can delete their sessions" ON public.workout_sessions
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TRIGGER workout_sessions_set_updated_at
  BEFORE UPDATE ON public.workout_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Technique video reviews
CREATE TABLE public.exercise_reviews (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  exercise_key text NOT NULL CHECK (char_length(exercise_key) BETWEEN 1 AND 64),
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, exercise_key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercise_reviews TO authenticated;
GRANT ALL ON public.exercise_reviews TO service_role;

ALTER TABLE public.exercise_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view their reviews" ON public.exercise_reviews
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can create their reviews" ON public.exercise_reviews
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can update their reviews" ON public.exercise_reviews
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can delete their reviews" ON public.exercise_reviews
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

-- Per-user settings
CREATE TABLE public.user_settings (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  custom_weights numeric[] NOT NULL DEFAULT '{}' CHECK (cardinality(custom_weights) <= 20),
  swing_ready boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_settings TO authenticated;
GRANT ALL ON public.user_settings TO service_role;

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view their settings" ON public.user_settings
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can create their settings" ON public.user_settings
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can update their settings" ON public.user_settings
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can delete their settings" ON public.user_settings
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TRIGGER user_settings_set_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();