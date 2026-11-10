-- Ejecutar después de schema.sql. Proveedores privados por organización.
create table if not exists public.suppliers (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null, category text, phone text, email text, website text,
 tax_id text, notes text, created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists suppliers_org_idx on public.suppliers(organization_id);
alter table public.suppliers enable row level security;
drop policy if exists suppliers_read on public.suppliers;
drop policy if exists suppliers_insert on public.suppliers;
drop policy if exists suppliers_update on public.suppliers;
drop policy if exists suppliers_delete on public.suppliers;
create policy suppliers_read on public.suppliers for select to authenticated using (public.is_org_member(organization_id));
create policy suppliers_insert on public.suppliers for insert to authenticated with check (public.is_org_admin(organization_id) and created_by=auth.uid());
create policy suppliers_update on public.suppliers for update to authenticated using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));
create policy suppliers_delete on public.suppliers for delete to authenticated using (public.is_org_admin(organization_id));
-- Ejecutar una sola vez, sustituyendo el UUID por el del primer usuario de Authentication > Users:
-- insert into public.organizations(name) values ('INDUSTRIAL TECHNOLOGY AJ E.I.R.L.') returning id;
-- insert into public.profiles(id, organization_id, full_name, role)
-- values ('UUID_DEL_USUARIO_AUTH', 'UUID_DE_LA_ORGANIZACION', 'Administrador principal', 'Administrador');
