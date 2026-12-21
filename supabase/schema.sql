-- Art Attack: run this once in the Supabase SQL editor.
create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Player' check (char_length(display_name) between 2 and 14),
  avatar_url text,
  game_name text check (game_name is null or char_length(game_name) between 2 and 14),
  theme_css text check (char_length(theme_css) <= 500000),
  created_at timestamptz not null default now());
create table if not exists public.player_stats(
  user_id uuid primary key references auth.users(id) on delete cascade,
  games_played int not null default 0, games_won int not null default 0, correct_guesses int not null default 0,
  first_guesses int not null default 0, best_first_streak int not null default 0, perfect_rounds int not null default 0,
  fastest_guess_ms int not null default 0, best_game_score int not null default 0, turns_drawn int not null default 0,
  total_score bigint not null default 0);
create table if not exists public.achievements(
  user_id uuid not null references auth.users(id) on delete cascade, key text not null,
  unlocked_at timestamptz not null default now(), primary key(user_id,key));

alter table public.profiles enable row level security;
alter table public.player_stats enable row level security;
alter table public.achievements enable row level security;

create policy "profiles: signed-in users can read" on public.profiles for select to authenticated using (true);
create policy "profiles: insert own" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles: update own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "stats: own rows" on public.player_stats for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "achievements: own rows" on public.achievements for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create a profile + stats row automatically on sign-up (display name comes from sign-up metadata).
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name)
    values (new.id, left(coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'Player'),14)) on conflict do nothing;
  insert into public.player_stats(user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Public avatar bucket; each user can only write inside their own folder (<user id>/avatar.png).
insert into storage.buckets(id,name,public) values ('avatars','avatars',true) on conflict (id) do nothing;
create policy "avatars: public read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars: own folder insert" on storage.objects for insert to authenticated with check (bucket_id='avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: own folder update" on storage.objects for update to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: own folder delete" on storage.objects for delete to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1] = auth.uid()::text);
