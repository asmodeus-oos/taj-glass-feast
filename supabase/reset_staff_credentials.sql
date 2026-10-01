-- ============================================================================
-- QUICK UTILITY: RESET STAFF / ADMIN CREDENTIALS
-- Paste and run in Lovable / Supabase SQL Editor
-- ============================================================================

DO $$
DECLARE
  -- >>> CHANGE THESE VALUES AS NEEDED <<<
  v_email text := 'mimix4ymu@gmail.com';
  v_new_password text := '5971352486';
  v_role text := 'owner'; -- 'owner', 'admin', 'manager', or 'staff'

  v_user_id uuid;
  v_hashed_password text;
BEGIN
  -- 1. Compute Blowfish hash for Supabase auth
  v_hashed_password := crypt(v_new_password, gen_salt('bf'));

  -- 2. Find existing user
  SELECT id INTO v_user_id FROM auth.users WHERE email = lower(trim(v_email));

  IF v_user_id IS NULL THEN
    -- If user does not exist, create a fresh account
    v_user_id := gen_random_uuid();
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
      updated_at
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      lower(trim(v_email)),
      v_hashed_password,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', 'Taj Staff Admin', 'role', v_role),
      now(),
      now()
    );
    RAISE NOTICE 'Created new staff account % with ID %', v_email, v_user_id;
  ELSE
    -- User exists: force update password and confirm email
    UPDATE auth.users
    SET
      encrypted_password = v_hashed_password,
      email_confirmed_at = COALESCE(email_confirmed_at, now()),
      updated_at = now()
    WHERE id = v_user_id;
    RAISE NOTICE 'Updated password for existing staff account % (ID %)', v_email, v_user_id;
  END IF;

  -- 3. Upsert identity in auth.identities
  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', lower(trim(v_email))),
    'email',
    now(),
    now(),
    now()
  ) ON CONFLICT (provider, id) DO NOTHING;

  -- 4. Ensure roles in public.user_roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, v_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  -- If owner or admin, grant complementary staff roles
  IF v_role = 'owner' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'staff') ON CONFLICT (user_id, role) DO NOTHING;
  ELSIF v_role = 'admin' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'staff') ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  -- 5. Ensure profile row exists
  INSERT INTO public.profiles (user_id, full_name, phone)
  VALUES (v_user_id, 'Taj Staff Member', '+201000000000')
  ON CONFLICT (user_id) DO NOTHING;

END $$;

-- Verification check:
SELECT 
  u.id, 
  u.email, 
  u.email_confirmed_at, 
  array_agg(ur.role) as assigned_roles
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'mimix4ymu@gmail.com'
GROUP BY u.id, u.email, u.email_confirmed_at;
