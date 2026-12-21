-- Run once in the Supabase SQL editor on an existing project (allows themes up to 500,000 characters).
alter table public.profiles drop constraint if exists profiles_theme_css_check;
alter table public.profiles add constraint profiles_theme_css_check check (char_length(theme_css) <= 500000);
