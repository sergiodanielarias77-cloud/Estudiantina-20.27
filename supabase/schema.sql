-- ESTUDIANTINA 2026 · Ejecutar UNA vez en Supabase > SQL Editor (proyecto nuevo).
create table cursos(id int primary key check(id between 1 and 6), nombre text not null, ciudad text, lema text,
 color text not null default '#6366f1' check(color ~ '^#[0-9a-fA-F]{6}$'), color2 text not null default '#ec4899' check(color2 ~ '^#[0-9a-fA-F]{6}$'));
insert into cursos(id,nombre) select g, g||'.º año' from generate_series(1,6) g;

create table coordinadores(user_id uuid primary key references auth.users on delete cascade, nombre text not null);
create table cuentas_curso(user_id uuid primary key references auth.users on delete cascade, curso_id int not null references cursos);
create table puntos(id bigserial primary key, curso_id int not null references cursos, delta int not null check(delta<>0),
 motivo text not null check(length(trim(motivo))>0), coord uuid default auth.uid() references auth.users on delete set null, created_at timestamptz not null default now());
create table noticias(id bigserial primary key, titulo text not null, texto text, imagen text, curso_id int references cursos, destacada bool not null default false, created_at timestamptz not null default now());
create table juegos(id bigserial primary key, titulo text not null, descripcion text, habilitado bool not null default true, cursos int[] not null default '{1,2,3,4,5,6}',
 inicio timestamptz, fin timestamptz, resultado text, created_at timestamptz not null default now(), check(fin is null or inicio is null or fin>=inicio));
create table actividades(id bigserial primary key, titulo text not null, consigna text, reglas text, cursos int[] not null default '{1,2,3,4,5,6}', inicio timestamptz, resultado text, created_at timestamptz not null default now());
create table participaciones(id bigserial primary key, curso_id int not null references cursos, juego_id bigint references juegos on delete cascade, actividad_id bigint references actividades on delete cascade,
 detalle text, created_at timestamptz not null default now(), check(juego_id is not null or actividad_id is not null));
create table notificaciones(id bigserial primary key, tipo text, mensaje text, created_at timestamptz not null default now());
create table auditoria(id bigserial primary key, usuario uuid, tabla text, accion text, datos jsonb, created_at timestamptz not null default now());

create index on cuentas_curso(curso_id);
create index on puntos(curso_id); create index on puntos(created_at desc);
create index on noticias(curso_id); create index on noticias(created_at desc);
create index on juegos using gin(cursos); create index on actividades using gin(cursos);
create index on participaciones(curso_id); create index on participaciones(juego_id); create index on participaciones(actividad_id);
create index on notificaciones(created_at desc); create index on auditoria(created_at desc); create index on auditoria(tabla);

create function is_coord() returns bool language sql security definer stable set search_path=public as
$$ select exists(select 1 from coordinadores where user_id=auth.uid()) $$;
create function is_member() returns bool language sql security definer stable set search_path=public as
$$ select is_coord() or exists(select 1 from cuentas_curso where user_id=auth.uid()) $$;

create view ranking with(security_invoker=on) as
select c.*, coalesce(sum(p.delta),0)::int as puntos from cursos c left join puntos p on p.curso_id=c.id group by c.id;

-- RLS: leen coordinadores y cuentas de curso; escriben SOLO coordinadores.
do $$ declare t text; begin
 foreach t in array array['cursos','puntos','noticias','juegos','actividades','participaciones','notificaciones'] loop
  execute format('alter table %I enable row level security',t);
  execute format('create policy leer on %I for select to authenticated using(is_member())',t);
  execute format('create policy escribir on %I for all to authenticated using(is_coord()) with check(is_coord())',t);
 end loop; end $$;
-- coordinadores y cuentas_curso: cada uno ve su fila; nadie escribe desde el navegador (solo service_role).
alter table coordinadores enable row level security; alter table cuentas_curso enable row level security;
create policy leer on coordinadores for select to authenticated using(user_id=auth.uid() or is_coord());
create policy leer on cuentas_curso for select to authenticated using(user_id=auth.uid() or is_coord());
alter table auditoria enable row level security;
create policy leer on auditoria for select to authenticated using(is_coord());

-- Auditoría y notificaciones automáticas
create function audit() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into auditoria(usuario,tabla,accion,datos) values(auth.uid(),tg_table_name,tg_op, case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end); return null; end $$;
create function notif() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into notificaciones(tipo,mensaje) values(tg_table_name,
 case tg_table_name when 'noticias' then '📰 Nueva noticia: '||new.titulo when 'juegos' then '🎮 Nuevo juego: '||new.titulo
  when 'actividades' then '🏁 Nueva actividad: '||new.titulo
  else '⭐ Puntaje modificado: '||new.delta||' pts al curso '||new.curso_id||' ('||new.motivo||')' end); return null; end $$;
do $$ declare t text; begin
 foreach t in array array['cursos','puntos','noticias','juegos','actividades'] loop
  execute format('create trigger auditar after insert or update or delete on %I for each row execute function audit()',t); end loop;
 foreach t in array array['puntos','noticias','juegos','actividades'] loop
  execute format('create trigger notificar after insert on %I for each row execute function notif()',t); end loop; end $$;

-- Imágenes (lectura pública por URL; solo coordinadores suben, cambian o borran)
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('imagenes','imagenes',true,5242880,array['image/jpeg','image/png','image/webp','image/gif']);
create policy img_insert on storage.objects for insert to authenticated with check(bucket_id='imagenes' and is_coord());
create policy img_update on storage.objects for update to authenticated using(bucket_id='imagenes' and is_coord());
create policy img_delete on storage.objects for delete to authenticated using(bucket_id='imagenes' and is_coord());
alter publication supabase_realtime add table notificaciones;
