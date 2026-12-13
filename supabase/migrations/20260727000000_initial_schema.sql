-- Qore-OSS Initial Consolidated Database Schema
-- Runs before subsequent hardening and feature migrations in supabase/migrations/.

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  subscription_tier TEXT NOT NULL DEFAULT 'free',
  subscription_status TEXT NOT NULL DEFAULT 'inactive',
  current_period_end TIMESTAMPTZ,
  lemon_squeezy_customer_id TEXT,
  lemon_squeezy_subscription_id TEXT,
  customer_portal_url TEXT,
  plans_used INTEGER NOT NULL DEFAULT 0,
  plans_reset_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Note: column-level grants (UPDATE only on full_name) are enforced by
-- subsequent hardening migrations.

CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Coaches can view own clients" ON public.clients;
CREATE POLICY "Coaches can view own clients"
  ON public.clients FOR SELECT
  TO authenticated
  USING (auth.uid() = coach_id);

DROP POLICY IF EXISTS "Coaches can insert own clients" ON public.clients;
CREATE POLICY "Coaches can insert own clients"
  ON public.clients FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = coach_id);

DROP POLICY IF EXISTS "Coaches can update own clients" ON public.clients;
CREATE POLICY "Coaches can update own clients"
  ON public.clients FOR UPDATE
  TO authenticated
  USING (auth.uid() = coach_id)
  WITH CHECK (auth.uid() = coach_id);

DROP POLICY IF EXISTS "Coaches can delete own clients" ON public.clients;
CREATE POLICY "Coaches can delete own clients"
  ON public.clients FOR DELETE
  TO authenticated
  USING (auth.uid() = coach_id);

CREATE TABLE IF NOT EXISTS public.workout_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  coach_name TEXT DEFAULT '',
  goal TEXT NOT NULL DEFAULT '',
  exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_exercises INTEGER NOT NULL DEFAULT 0,
  total_sets INTEGER NOT NULL DEFAULT 0,
  score REAL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.workout_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Coaches can view own plans" ON public.workout_plans;
CREATE POLICY "Coaches can view own plans"
  ON public.workout_plans FOR SELECT
  TO authenticated
  USING (auth.uid() = coach_id);

DROP POLICY IF EXISTS "Coaches can insert own plans" ON public.workout_plans;
CREATE POLICY "Coaches can insert own plans"
  ON public.workout_plans FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = coach_id);

DROP POLICY IF EXISTS "Coaches can update own plans" ON public.workout_plans;
CREATE POLICY "Coaches can update own plans"
  ON public.workout_plans FOR UPDATE
  TO authenticated
  USING (auth.uid() = coach_id)
  WITH CHECK (auth.uid() = coach_id);

DROP POLICY IF EXISTS "Coaches can delete own plans" ON public.workout_plans;
CREATE POLICY "Coaches can delete own plans"
  ON public.workout_plans FOR DELETE
  TO authenticated
  USING (auth.uid() = coach_id);

CREATE INDEX IF NOT EXISTS idx_workout_plans_coach_id ON public.workout_plans(coach_id);
CREATE INDEX IF NOT EXISTS idx_workout_plans_created_at ON public.workout_plans(created_at DESC);

CREATE TABLE IF NOT EXISTS public.exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  body_part TEXT NOT NULL,
  equipment TEXT NOT NULL DEFAULT 'Bodyweight/Other',
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exercises_body_part ON public.exercises (body_part);
CREATE INDEX IF NOT EXISTS idx_exercises_equipment ON public.exercises (equipment);
CREATE INDEX IF NOT EXISTS idx_exercises_body_part_equipment ON public.exercises (body_part, equipment);

ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.exercises;
CREATE POLICY "Enable read access for authenticated users"
  ON public.exercises FOR SELECT
  TO authenticated
  USING (true);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Neutral open-source starter exercise seed (no third-party proprietary media URLs).
INSERT INTO public.exercises (name, body_part, equipment, image_url)
SELECT v.name, v.body_part, v.equipment, NULL
FROM (
  VALUES
    ('Barbell Bench Press', 'Chest', 'Barbell'),
    ('Dumbbell Incline Press', 'Chest', 'Dumbbell'),
    ('Push-Up', 'Chest', 'Bodyweight/Other'),
    ('Cable Chest Fly', 'Chest', 'Cable'),
    ('Pull-Up', 'Back', 'Bodyweight/Other'),
    ('Barbell Bent-Over Row', 'Back', 'Barbell'),
    ('Seated Cable Row', 'Back', 'Cable'),
    ('Lat Pulldown', 'Back', 'Cable'),
    ('Barbell Back Squat', 'Quadriceps', 'Barbell'),
    ('Romanian Deadlift', 'Hamstrings', 'Barbell'),
    ('Dumbbell Walking Lunge', 'Thighs', 'Dumbbell'),
    ('Standing Calf Raise', 'Calves', 'Machine'),
    ('Overhead Barbell Press', 'Shoulders', 'Barbell'),
    ('Dumbbell Lateral Raise', 'Shoulders', 'Dumbbell'),
    ('Barbell Bicep Curl', 'Biceps', 'Barbell'),
    ('Cable Tricep Pushdown', 'Triceps', 'Cable'),
    ('Forearm Wrist Curl', 'Forearms', 'Dumbbell'),
    ('Hanging Leg Raise', 'Waist', 'Bodyweight/Other'),
    ('Glute Bridge', 'Hips', 'Bodyweight/Other'),
    ('Rowing Ergometer Intervals', 'Cardio', 'Machine')
) AS v(name, body_part, equipment)
WHERE NOT EXISTS (SELECT 1 FROM public.exercises LIMIT 1);
