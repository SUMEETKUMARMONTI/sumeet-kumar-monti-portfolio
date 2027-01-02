create table ratings(uid bigint references users,skill text,rating int check(rating between 1 and 5),primary key(uid,skill));
create table attempts(id bigserial primary key,uid bigint references users,target int references targets,kind text,expires timestamptz,items text,requirements text,answers text default '{}',report text,created timestamptz default now());
create unique index active on attempts(uid) where report is null;
create table seen(uid bigint references users,qid bigint references questions,last_used timestamptz,primary key(uid,qid));
create table entries(id bigserial primary key,uid bigint references users,kind text,title text,body text,stage text,due date,done boolean default false,created timestamptz default now());
create index personal on entries(uid,kind);
create table activity(uid bigint references users, day date default current_date,primary key(uid,day));
create table resources(id bigserial primary key,provider text,skill text,level text,language text,kind text,url text,status text default 'Unverified',checked timestamptz);
create table ai_usage(id bigserial primary key,uid bigint references users,feature text,created timestamptz default now());
