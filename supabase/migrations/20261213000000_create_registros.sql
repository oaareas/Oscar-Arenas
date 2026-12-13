create table if not exists public.registros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 60),
  apellidos text not null check (char_length(btrim(apellidos)) between 2 and 80),
  email text not null check (char_length(email) <= 120),
  telefono text not null check (char_length(telefono) between 7 and 30),
  ciudad text not null default '' check (char_length(ciudad) <= 60),
  servicio text not null check (char_length(servicio) between 1 and 100),
  comentarios text not null default '' check (char_length(comentarios) <= 500),
  acepta_privacidad boolean not null check (acepta_privacidad),
  consentimiento_at timestamptz not null,
  origen text not null default 'web' check (origen in ('web', 'panel')),
  created_at timestamptz not null default now()
);

alter table public.registros enable row level security;
revoke all on table public.registros from anon, authenticated;

create index if not exists registros_created_at_idx
  on public.registros (created_at desc);

create index if not exists registros_email_idx
  on public.registros (lower(email));

