-- One-tap reflection captured on the action-complete celebration screen.
-- Values are fixed so the Sanity `todayPage.reflectionOptions` labels can be
-- edited freely without letting content authors invent new stored values.

alter table public.user_action_completions
  add column reflection text
  check (reflection in ('easy', 'insightful', 'challenging'));

-- Insert-only until now: the reflection is written a moment after the
-- completion row, from the celebration screen. Scoped to the owner's rows and
-- to the reflection column only — day_number/action_id stay immutable, so the
-- day-advance trigger can't be replayed by an update.
create policy "users can set own completion reflection"
  on public.user_action_completions for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.freeze_completion_columns()
returns trigger
language plpgsql
as $$
begin
  if new.user_id    is distinct from old.user_id
  or new.program_id is distinct from old.program_id
  or new.day_number is distinct from old.day_number
  or new.action_id  is distinct from old.action_id
  or new.completed_at is distinct from old.completed_at then
    raise exception 'only reflection may be updated on user_action_completions';
  end if;
  return new;
end;
$$;

create trigger on_completion_update
  before update on public.user_action_completions
  for each row execute procedure public.freeze_completion_columns();
