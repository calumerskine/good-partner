-- One enrolment per program. A user may finish a program and move on to another,
-- but may not enrol in the same program twice. Abandoned rows are ignored, so a
-- program someone dropped can still be started again.
--
-- user_programs_one_active (initial schema) still limits a user to one active
-- program at a time; this is the second, independent rule.
create unique index user_programs_once
  on public.user_programs(user_id, program_id)
  where status <> 'abandoned';
