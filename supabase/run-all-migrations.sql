-- Run this entire file in Supabase: SQL Editor → New query → Paste → Run
-- This creates the public.profiles table and trigger so the app can connect.

-- 1) Profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff', 'student')) DEFAULT 'student',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Helper: check if current user is staff/admin (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.current_user_is_staff_or_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('staff', 'admin')
  );
$$;

-- Staff and admin can read all student profiles (for Students list)
DROP POLICY IF EXISTS "Staff can read student profiles" ON public.profiles;
CREATE POLICY "Staff can read student profiles"
  ON public.profiles FOR SELECT
  USING (role = 'student' AND public.current_user_is_staff_or_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 2) Trigger: create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    CASE WHEN NEW.raw_user_meta_data->>'role' IN ('admin','staff','student')
      THEN NEW.raw_user_meta_data->>'role' ELSE 'student' END
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', public.profiles.full_name),
    role = CASE WHEN NEW.raw_user_meta_data->>'role' IN ('admin','staff','student')
      THEN NEW.raw_user_meta_data->>'role' ELSE public.profiles.role END,
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3) Extended profile columns (face, student_id, etc.)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS student_id TEXT,
  ADD COLUMN IF NOT EXISTS staff_id TEXT,
  ADD COLUMN IF NOT EXISTS admin_id TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS course TEXT,
  ADD COLUMN IF NOT EXISTS designation TEXT,
  ADD COLUMN IF NOT EXISTS year TEXT,
  ADD COLUMN IF NOT EXISTS section TEXT,
  ADD COLUMN IF NOT EXISTS face_encoding JSONB;

COMMENT ON COLUMN public.profiles.face_encoding IS 'Face embedding (128 floats) for verification';

-- 4) Students page: class roster, attendance, reports (backend for Staff Students)
CREATE TABLE IF NOT EXISTS public.class_roster (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id TEXT NOT NULL,
  student_email TEXT NOT NULL,
  student_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(class_id, student_email)
);

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  class_name TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  department TEXT NOT NULL,
  year TEXT NOT NULL,
  section TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_reports (
  report_key TEXT PRIMARY KEY,
  report_text TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.class_roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_reports ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read/write (app enforces staff vs student)
DROP POLICY IF EXISTS "Allow authenticated class_roster" ON public.class_roster;
CREATE POLICY "Allow authenticated class_roster" ON public.class_roster
  FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Allow authenticated attendance_records" ON public.attendance_records;
CREATE POLICY "Allow authenticated attendance_records" ON public.attendance_records
  FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Allow authenticated student_reports" ON public.student_reports;
CREATE POLICY "Allow authenticated student_reports" ON public.student_reports
  FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 5) Live location: student app sends location when open; staff can view
CREATE TABLE IF NOT EXISTS public.student_live_locations (
  student_email TEXT PRIMARY KEY,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.student_live_locations ENABLE ROW LEVEL SECURITY;

-- Students can upsert their own row (email = their profile email); staff/admin can read all
DROP POLICY IF EXISTS "Student can update own live location" ON public.student_live_locations;
CREATE POLICY "Student can update own live location" ON public.student_live_locations
  FOR ALL USING (
    (student_email = (SELECT email FROM public.profiles WHERE id = auth.uid()))
    OR public.current_user_is_staff_or_admin()
  )   WITH CHECK (
    (student_email = (SELECT email FROM public.profiles WHERE id = auth.uid()))
    OR public.current_user_is_staff_or_admin()
  );

-- 6) Students can read staff profiles (campus staff list)
DROP POLICY IF EXISTS "Allow read staff profiles" ON public.profiles;
CREATE POLICY "Allow read staff profiles" ON public.profiles FOR SELECT
  USING (role = 'staff');

-- 7) Staff office location (optional) for "View location" in student app
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS office_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS office_longitude DOUBLE PRECISION;

-- 8) Appointment requests: student books time + reason, staff accepts/rejects
CREATE TABLE IF NOT EXISTS public.appointment_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_email TEXT NOT NULL,
  student_name TEXT NOT NULL,
  staff_email TEXT NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.appointment_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Student can create appointment" ON public.appointment_requests;
CREATE POLICY "Student can create appointment" ON public.appointment_requests FOR INSERT
  WITH CHECK (LOWER(TRIM(student_email)) = LOWER(TRIM((SELECT email FROM public.profiles WHERE id = auth.uid()))));

DROP POLICY IF EXISTS "Student can read own appointments" ON public.appointment_requests;
CREATE POLICY "Student can read own appointments" ON public.appointment_requests FOR SELECT
  USING (LOWER(TRIM(student_email)) = LOWER(TRIM((SELECT email FROM public.profiles WHERE id = auth.uid()))));

DROP POLICY IF EXISTS "Staff can read own appointment requests" ON public.appointment_requests;
CREATE POLICY "Staff can read own appointment requests" ON public.appointment_requests FOR SELECT
  USING (LOWER(TRIM(staff_email)) = LOWER(TRIM((SELECT email FROM public.profiles WHERE id = auth.uid()))));

DROP POLICY IF EXISTS "Staff can update own appointment requests" ON public.appointment_requests;
CREATE POLICY "Staff can update own appointment requests" ON public.appointment_requests FOR UPDATE
  USING (LOWER(TRIM(staff_email)) = LOWER(TRIM((SELECT email FROM public.profiles WHERE id = auth.uid()))))
  WITH CHECK (LOWER(TRIM(staff_email)) = LOWER(TRIM((SELECT email FROM public.profiles WHERE id = auth.uid()))));

-- Enable Realtime for appointment_requests so staff get in-app notifications when students book.
-- If this errors with "already in publication", you can ignore it.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'appointment_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointment_requests;
  END IF;
END $$;
