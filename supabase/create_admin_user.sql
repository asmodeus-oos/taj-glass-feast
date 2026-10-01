-- ============================================================================
-- DIRECT STANDALONE SCRIPT: CREATE / REPAIR USER & ASSIGN ROLES
-- Target: mimix4ymu@gmail.com | Password: 5971352486
-- Run this directly in Lovable / Supabase SQL Editor
-- ============================================================================

-- 1. Ensure required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Ensure user_id column exists on orders & profiles
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- 3. Ensure user_roles table exists with all roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'staff', 'customer')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS role text;

-- 4. Create or Update user mimix4ymu@gmail.com with password 5971352486
DO $$
DECLARE
  target_user_id uuid;
  target_email text := 'mimix4ymu@gmail.com';
  target_password text := '5971352486';
  hashed_password text;
BEGIN
  -- Generate Blowfish hash compatible with Supabase auth
  hashed_password := crypt(target_password, gen_salt('bf'));

  -- Find existing user
  SELECT id INTO target_user_id FROM auth.users WHERE email = target_email;

  IF target_user_id IS NULL THEN
    target_user_id := gen_random_uuid();

    -- Create user in auth.users
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      target_user_id,
      'authenticated',
      'authenticated',
      target_email,
      hashed_password,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Mimix Admin"}'::jsonb,
      now(),
      now(),
      '', '', '', ''
    );

    -- Create identity entry
    BEGIN
      INSERT INTO auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
      ) VALUES (
        target_user_id,
        target_user_id,
        jsonb_build_object('sub', target_user_id::text, 'email', target_email),
        'email',
        target_email,
        now(),
        now(),
        now()
      ) ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  ELSE
    -- User exists: reset password and confirm email
    UPDATE auth.users
    SET 
      encrypted_password = hashed_password,
      email_confirmed_at = COALESCE(email_confirmed_at, now()),
      updated_at = now()
    WHERE id = target_user_id;
  END IF;

  -- Ensure profile entry
  BEGIN
    INSERT INTO public.profiles (id, user_id, full_name, phone)
    VALUES (target_user_id, target_user_id, 'Mimix Admin', '+201000000000')
    ON CONFLICT (id) DO UPDATE SET full_name = 'Mimix Admin';
  EXCEPTION WHEN OTHERS THEN
    BEGIN
      INSERT INTO public.profiles (user_id, full_name, phone)
      VALUES (target_user_id, 'Mimix Admin', '+201000000000')
      ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END;

  -- Assign owner, admin, and staff roles
  DELETE FROM public.user_roles WHERE user_id = target_user_id;
  INSERT INTO public.user_roles (user_id, role)
  VALUES 
    (target_user_id, 'owner'),
    (target_user_id, 'admin'),
    (target_user_id, 'staff');

END $$;

-- 5. Verification output: Displays the created user and assigned roles
SELECT 
  u.id AS user_id,
  u.email,
  u.email_confirmed_at IS NOT NULL AS is_email_confirmed,
  COALESCE(array_agg(r.role), '{}') AS assigned_roles
FROM auth.users u
LEFT JOIN public.user_roles r ON r.user_id = u.id
WHERE u.email = 'mimix4ymu@gmail.com'
GROUP BY u.id, u.email, u.email_confirmed_at;
