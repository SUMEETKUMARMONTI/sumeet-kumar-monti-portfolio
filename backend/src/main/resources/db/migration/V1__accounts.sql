create table users(
 id bigserial primary key, email varchar(254) unique not null, password_hash text not null,
 name text not null, role text not null default 'STUDENT', enabled boolean not null default true,
 target int, hours int not null default 10 check(hours between 1 and 100)
);
create table sessions(token text primary key, uid bigint references users not null, expires timestamptz not null);
create index sessions_user on sessions(uid);
