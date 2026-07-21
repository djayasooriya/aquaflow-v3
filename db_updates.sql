-- ============================================================
-- SQL SCHEMA UPDATES
-- Run this in your Supabase SQL Editor to update your database.
-- ============================================================

-- 1. Add email column to public.profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

-- 2. Backfill existing emails from auth.users
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id;

-- 3. Create or update trigger function to sync details (including email) from auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, address, role, email)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'address',
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    new.email
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    email = COALESCE(new.email, profiles.email),
    full_name = COALESCE(new.raw_user_meta_data->>'full_name', profiles.full_name),
    phone = COALESCE(new.raw_user_meta_data->>'phone', profiles.phone),
    address = COALESCE(new.raw_user_meta_data->>'address', profiles.address);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Recreate auth.users trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE OF email, raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();
