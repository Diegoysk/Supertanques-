-- =====================================================================
-- VERIFIQ SUPERTANQUES - Base de datos (Supabase > SQL Editor > Run)
-- =====================================================================

-- 1) Lecturas enviadas por el ESP32-S3
create table if not exists public.lecturas (
  id               bigint generated always as identity primary key,
  tanque_id        text        not null,
  distancia_cm     numeric(6,2),
  nivel_cm         numeric(6,2),
  nivel_pct        numeric(5,2),
  temperatura_c    numeric(5,2),
  rssi             integer,
  firmware_version text,
  estado           text,           -- ok | bajo | critico | falla_sensor
  bomba            text check (bomba in ('on','off')),  -- null = sin sensor
  created_at       timestamptz not null default now()
);
-- Si la tabla ya existia, agrega las columnas nuevas:
alter table public.lecturas add column if not exists rssi integer;
alter table public.lecturas add column if not exists firmware_version text;
alter table public.lecturas add column if not exists estado text;
alter table public.lecturas add column if not exists bomba text;

-- 1b) Identificador unico por lectura (firmware 1.5): evita duplicados al reintentar
alter table public.lecturas add column if not exists uid text;
create unique index if not exists lecturas_uid_unico on public.lecturas (uid);

create index if not exists lecturas_tanque_fecha on public.lecturas (tanque_id, created_at desc);

-- 2) Configuracion de la aplicacion (solo visualizacion)
create table if not exists public.configuracion (
  id         text primary key,
  datos      jsonb not null,
  updated_at timestamptz not null default now()
);

-- 3) Eventos y alertas (para el servidor / notificaciones)
create table if not exists public.eventos (
  id         bigint generated always as identity primary key,
  tanque_id  text not null,
  tipo       text not null,
  severidad  text not null check (severidad in ('info','warn','crit')),
  mensaje    text,
  created_at timestamptz not null default now()
);

-- 4) Seguridad (RLS)
alter table public.lecturas      enable row level security;
alter table public.configuracion enable row level security;
alter table public.eventos       enable row level security;

-- El ESP32 (clave anon) SOLO puede insertar lecturas.
drop policy if exists "dispositivo inserta lecturas" on public.lecturas;
create policy "dispositivo inserta lecturas" on public.lecturas
  for insert to anon with check (true);

-- Solo usuarios con sesion iniciada leen datos.
drop policy if exists "usuarios leen lecturas" on public.lecturas;
create policy "usuarios leen lecturas" on public.lecturas
  for select to authenticated using (true);

drop policy if exists "usuarios leen eventos" on public.eventos;
create policy "usuarios leen eventos" on public.eventos
  for select to authenticated using (true);

drop policy if exists "usuarios gestionan configuracion" on public.configuracion;
create policy "usuarios gestionan configuracion" on public.configuracion
  for all to authenticated using (true) with check (true);

-- 5) Tiempo real: la app recibe cada lectura nueva al instante
alter publication supabase_realtime add table public.lecturas;

-- 6) Historial agregado (evita descargar miles de filas en 7 y 30 dias)
create or replace function public.historial(
  p_tanque text, p_desde timestamptz, p_hasta timestamptz, p_min int
) returns table (t timestamptz, pct numeric, cm numeric, temp numeric, rssi numeric, bomba numeric)
language sql stable security invoker as $$
  select date_bin(make_interval(mins => greatest(p_min,1)), created_at, '2000-01-01'::timestamptz) as t,
         avg(nivel_pct), avg(nivel_cm), avg(temperatura_c), avg(rssi),
         avg(case bomba when 'on' then 1 when 'off' then 0 end)
  from public.lecturas
  where tanque_id = p_tanque and created_at between p_desde and p_hasta
  group by 1 order by 1
$$;

-- =====================================================================
-- ENDURECIMIENTO OPCIONAL (recomendado antes de instalar):
-- la clave anon tambien viaja en la app web, asi que cualquiera podria
-- insertar lecturas falsas. Para evitarlo, el firmware envia un header
-- "x-device-key" con una clave larga propia y la politica la exige:
--
-- drop policy "dispositivo inserta lecturas" on public.lecturas;
-- create policy "dispositivo inserta lecturas" on public.lecturas
--   for insert to anon
--   with check ((current_setting('request.headers', true)::json ->> 'x-device-key') = 'CAMBIA-ESTA-CLAVE-LARGA');
-- =====================================================================
