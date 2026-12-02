-- Modelo 3D de cada producto, para abrirlo desde la app de pedidos.
--
-- Tabla aparte (y no columnas en `products`) porque `products` se lee en forma
-- pública: los enlaces a modelos comprados y los archivos propios no deben
-- quedar expuestos. Sólo el servidor (service role) lee y escribe aquí.
--
-- Se ejecuta una sola vez en Supabase → SQL Editor. Es seguro repetirlo.

create table if not exists product_models (
  product_id uuid primary key references products(id) on delete cascade,
  model_url text,
  file_path text,
  file_name text,
  updated_at timestamptz not null default now()
);

alter table product_models enable row level security;

-- Archivos .3mf/.stl propios: bucket privado. Se descargan con enlaces firmados
-- que genera el servidor para el administrador.
insert into storage.buckets (id, name, public)
values ('product-models', 'product-models', false)
on conflict (id) do nothing;
