-- Run once in the Supabase SQL editor (existing projects): adds the separate in-game display name.
alter table public.profiles add column if not exists game_name text check (game_name is null or char_length(game_name) between 2 and 14);
