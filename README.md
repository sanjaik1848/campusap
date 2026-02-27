# Smart Campus Connect

Attendance and campus monitoring app using GPS, face verification, and analytics.

## Modes

- **Demo (default)**: Mock auth, no backend. Pick a role and sign in with any email/password.
- **Backend connected**: Set Supabase env vars (see below) for real auth and profiles.

## Stack

- **Mobile**: Expo + React Native (TypeScript)
- **Backend**: Supabase (Auth, PostgreSQL, Realtime, Storage) — optional
- **Face AI** (optional): Python on Render

## Project Structure

```
campuscur/
├── app/              # Expo React Native app
│   ├── src/
│   │   ├── contexts/     # AuthContext (mock auth)
│   │   ├── navigation/   # Role-based routes
│   │   ├── screens/      # Login, Student/Staff/Admin dashboards
│   │   └── types/        # Auth types
│   └── App.tsx
├── face-api/         # Python face verification (later)
├── supabase/         # Migrations (for when backend is added)
└── README.md
```

## Setup

```bash
cd app
npm install
```

From the project root (folder that contains `app`):

```bash
npm start
```

Or from the `app` folder:

```bash
npx expo start
```

No .env or Supabase needed. On the login screen, pick **Student**, **Staff**, or **Admin** and sign in with any email/password to see the role-based dashboard.

## Connect to backend (Supabase)

1. **Create a Supabase project** at [supabase.com](https://supabase.com) → New project.

2. **Get API keys**: Project **Settings → API**. Copy:
   - **Project URL** → `SUPABASE_URL`
   - **anon public** key → `SUPABASE_ANON_KEY`

3. **Run migrations** (creates `profiles` and auth trigger):
   - In Supabase: **SQL Editor** → New query.
   - Paste and run contents of `supabase/migrations/001_create_profiles.sql`, then `supabase/migrations/002_add_face_encoding_and_extended_profile.sql`.

4. **Configure the app**:
   ```bash
   cd app
   cp .env.example .env
   ```
   Edit `.env` and set:
   ```env
   SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   SUPABASE_ANON_KEY=eyJ...your_anon_key...
   ```

5. **Restart the app** (env is read at start):
   ```bash
   npx expo start
   ```
   Sign up with a real email/password; the app will use Supabase Auth and store profiles in the database.

## Roles

| Role    | Features                  |
|---------|---------------------------|
| Admin   | Analytics, users, rules   |
| Staff   | Attendance, presence map  |
| Student | Check-in, attendance      |
