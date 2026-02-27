# Connect app to Supabase backend

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New project**.
3. Set org, project name, database password; choose a region; create.

## 2. Get API keys

1. In the project, open **Settings** (gear) → **API**.
2. Copy:
   - **Project URL** (e.g. `https://xxxxx.supabase.co`)
   - **anon public** key (long string under "Project API keys")

## 3. Run database migrations

1. In Supabase, open **SQL Editor** → **New query**.
2. Open `supabase/migrations/001_create_profiles.sql` in this repo, copy all, paste into the editor, run.
3. New query again; open `supabase/migrations/002_add_face_encoding_and_extended_profile.sql`, copy all, paste, run.

## 4. Configure the app

1. In the **app** folder, open `.env`.
2. Replace the placeholders:
   - `SUPABASE_URL` = your Project URL (from step 2).
   - `SUPABASE_ANON_KEY` = your anon public key (from step 2).
3. Save the file.

## 5. Restart the app

Env is read at startup. Restart Expo:

```bash
npx expo start
```

On the **Login** screen, at the bottom you should see **"Supabase Connected"** in green. You can then sign up with a real email/password and use real auth and profiles.
