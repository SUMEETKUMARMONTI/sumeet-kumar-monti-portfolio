create table participation(uid bigint primary key references users on delete cascade, since timestamptz not null default now());
create table visits(uid bigint references participation on delete cascade, day date default (now() at time zone 'Asia/Kolkata')::date,primary key(uid,day));
create table task_events(uid bigint references participation on delete cascade, entry_id bigint,primary key(uid,entry_id));
create table question_flags(uid bigint references users, prompt varchar(600), reason varchar(300), created timestamptz default now(),primary key(uid,prompt));
