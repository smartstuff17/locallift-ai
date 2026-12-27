-- New campaign rows default to the active text provider; legacy values remain valid.
alter table public.campaigns alter column generation_mode set default 'groq';
