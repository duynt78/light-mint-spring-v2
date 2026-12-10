create table if not exists comments (
  id text primary key,
  email text not null,
  body text not null,
  created_at timestamptz not null default now()
);
