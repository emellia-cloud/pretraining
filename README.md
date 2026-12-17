# Pre-Training Practice: Supabase + Netlify

## 1. Supabase (about 5 minutes)
1. Create a project at supabase.com.
2. SQL Editor > paste `supabase/schema.sql` > Run.
3. Project Settings > API: copy the **Project URL** and the **anon public key** into `public/config.js`.
4. Authentication > URL Configuration: set **Site URL** to your Netlify URL (add it after step 2 below) and add the same URL under **Redirect URLs**. Sign-in links use email (magic link), which is on by default.

## 2. Netlify
1. Put this folder in a GitHub repo (or drag the folder onto app.netlify.com/drop; the report function needs a repo or the CLI deploy to be built, so a repo is easier).
2. New site > Import from Git. Netlify reads `netlify.toml` (publish `public`, functions `netlify/functions`).
3. Site configuration > Environment variables, add:
   - `SUPABASE_URL` (same as in config.js)
   - `SUPABASE_ANON_KEY` (same as in config.js)
   - `ANTHROPIC_API_KEY` (from console.anthropic.com; used only by the admin "Generate team report" button)
4. Deploy, then go back to Supabase step 4 and enter the final site URL.

## 3. Make yourself an admin
Open the site, sign in with your email once, then run in the Supabase SQL Editor:

    insert into public.admins (user_id) select id from auth.users where email = 'you@ryzewith.com';

Reload the site: you will see the **Team report** and **Edit scenarios** tabs.

## Notes
- Agents sign in with an emailed one-time link; each can only read and edit their own answers. Admins can read all.
- The report streams from the function. If a long report is cut off, raise the function timeout in Netlify settings.
- Supabase's built-in email sender is rate limited; for 30+ agents signing in on the same day, set up custom SMTP in Supabase (Authentication > SMTP).
