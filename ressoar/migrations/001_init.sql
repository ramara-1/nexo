create table if not exists products (
  id text primary key,
  name text not null,
  volume text not null default '200ml',
  notes text not null default '',
  price numeric(12,2) not null default 0,
  stock integer not null default 0,
  image text not null default '',
  gradient text not null default 'from-rosebrand-500/30 via-fuchsia-500/20 to-noir-900',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sales (
  id text primary key,
  client_name text not null,
  client_phone text not null default '',
  purchase_date text not null,
  due_date text,
  paid_date text,
  address text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  payment_method text not null default 'Pix',
  status text not null default 'PENDENTE',
  origin text not null default 'LOJA',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists caixa_state (
  id integer primary key check (id = 1),
  is_open boolean not null default false,
  opened_at text,
  initial_amount numeric(12,2) not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists caixa_movements (
  id text primary key,
  type text not null,
  amount numeric(12,2) not null,
  reason text not null default '',
  date text not null,
  created_at timestamptz not null default now()
);

create table if not exists store_config (
  id integer primary key check (id = 1),
  store_name text not null default 'Ressoar Body Splash',
  whatsapp text not null default '5588999999999',
  default_delivery_fee numeric(12,2) not null default 7.00,
  updated_at timestamptz not null default now()
);

insert into caixa_state (id, is_open, opened_at, initial_amount)
values (1, false, null, 0)
on conflict (id) do nothing;

insert into store_config (id, store_name, whatsapp, default_delivery_fee)
values (1, 'Ressoar Body Splash', '5588999999999', 7.00)
on conflict (id) do nothing;
