alter table store_config
  add column if not exists passcode_hash text;

create table if not exists app_secrets (
  id integer primary key check (id = 1),
  session_secret text not null,
  created_at timestamptz not null default now()
);
