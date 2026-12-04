create table public.medicine_units (
  name text primary key,
  constraint medicine_units_name_valid check (name = trim(name) and length(name) between 1 and 40)
);

create unique index medicine_units_name_unique on public.medicine_units (lower(name));
alter table public.medicine_units enable row level security;
create policy "units_select_authenticated" on public.medicine_units for select to authenticated
  using (private.current_user_role() is not null);
create policy "units_insert_staff" on public.medicine_units for insert to authenticated
  with check (private.is_staff());

insert into public.medicine_units (name) values
  ('unit'), ('tablet'), ('capsule'), ('strip'), ('blister'), ('box'),
  ('bottle'), ('tube'), ('sachet'), ('pack'), ('vial'), ('ampoule'),
  ('inhaler'), ('syringe'), ('dropper'), ('patch'), ('suppository'),
  ('pessary'), ('jar'), ('canister');

insert into public.medicine_units (name)
select distinct on (lower(trim(unit))) trim(unit) from public.medicines
where length(trim(unit)) between 1 and 40
on conflict do nothing;
