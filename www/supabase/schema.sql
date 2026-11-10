-- INDUSTEC OS v0.8 · ejecutar en SQL Editor de Supabase.
-- Base inicial con aislamiento por empresa y usuario; no concede permisos públicos.
create extension if not exists pgcrypto;
create table if not exists public.organizations (id uuid primary key default gen_random_uuid(), name text not null, phone text, email text, address text, created_at timestamptz not null default now());
create table if not exists public.profiles (id uuid primary key references auth.users(id) on delete cascade, organization_id uuid references public.organizations(id), full_name text not null default '', phone text, role text not null default 'Técnico' check (role in ('Administrador','Supervisor','Técnico')), active boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.jobs (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id), code text, title text not null, service_type text, status text not null default 'Programado', assigned_to uuid references public.profiles(id), created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.job_entries (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id), job_id uuid not null references public.jobs(id) on delete cascade, stage text not null check(stage in ('programacion','registro','observacion','solucion','historial')), description text not null default '', payload jsonb not null default '{}'::jsonb, created_by uuid references auth.users(id), created_at timestamptz not null default now());
create table if not exists public.evidence (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id), job_id uuid not null references public.jobs(id) on delete cascade, entry_id uuid references public.job_entries(id) on delete set null, storage_path text not null, caption text, created_by uuid references auth.users(id), created_at timestamptz not null default now());
create table if not exists public.technical_reports (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id), job_id uuid not null references public.jobs(id) on delete cascade, content jsonb not null default '{}'::jsonb, status text not null default 'Borrador', created_by uuid references auth.users(id), approved_by uuid references auth.users(id), updated_at timestamptz not null default now());
create or replace function public.is_org_member(org uuid) returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from public.profiles p where p.id=auth.uid() and p.organization_id=org and p.active)$$;
create or replace function public.is_org_admin(org uuid) returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from public.profiles p where p.id=auth.uid() and p.organization_id=org and p.role='Administrador' and p.active)$$;
revoke all on function public.is_org_member(uuid) from public; grant execute on function public.is_org_member(uuid) to authenticated;
revoke all on function public.is_org_admin(uuid) from public; grant execute on function public.is_org_admin(uuid) to authenticated;
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.job_entries enable row level security;
alter table public.evidence enable row level security;
alter table public.technical_reports enable row level security;
create policy org_read on public.organizations for select to authenticated using (public.is_org_member(id));
create policy org_update on public.organizations for update to authenticated using (public.is_org_admin(id)) with check (public.is_org_admin(id));
create policy profiles_read on public.profiles for select to authenticated using (public.is_org_member(organization_id));
create policy profiles_update on public.profiles for update to authenticated using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));
create policy jobs_read on public.jobs for select to authenticated using (public.is_org_member(organization_id));
create policy jobs_write on public.jobs for all to authenticated using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));
create policy entries_read on public.job_entries for select to authenticated using (public.is_org_member(organization_id));
create policy entries_write on public.job_entries for all to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id) and created_by=auth.uid());
create policy evidence_read on public.evidence for select to authenticated using (public.is_org_member(organization_id));
create policy evidence_write on public.evidence for all to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id) and created_by=auth.uid());
create policy reports_read on public.technical_reports for select to authenticated using (public.is_org_member(organization_id));
create policy reports_write on public.technical_reports for all to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id) and created_by=auth.uid());
-- Storage privado. Las políticas de acceso a objetos se definirán al implementar las rutas por organización.
insert into storage.buckets (id,name,public) values ('industec-evidencias','industec-evidencias',false) on conflict (id) do nothing;
