create table peer_rooms(
 code uuid primary key, host bigint references users on delete cascade not null,
 guest bigint references users on delete cascade, turns text[] not null default '{}',
 expires timestamptz not null default now()+interval '1 hour',
 check(host<>guest)
);
create index peer_expiry on peer_rooms(expires);
