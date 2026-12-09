SchoolManager RDC - Version complete avec Supabase
1. Dans Supabase > SQL Editor, lance :
create table if not exists public.app_data (id text primary key, data jsonb);
insert into public.app_data (id, data) values ('schoolmanager_v1', '{}'::jsonb) on conflict (id) do nothing;
2. Dans src/supabaseClient.ts, remplace TON-PROJECT-URL et TA-CLE-PUBLIQUE par ton Project URL et ta cle sb_publishable_...
JAMAIS sb_secret_... ici.
3. GitHub : uploader tout, Vercel : Vite, npm run build, dist, Redeploy.
