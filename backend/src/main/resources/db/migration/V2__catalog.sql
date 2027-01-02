create table targets(id int primary key, role text not null, company text not null, band text not null, unique(role,company,band));
alter table users add foreign key(target) references targets;
create table requirements(target int references targets, skill text, weight int check(weight>0), difficulty text, required int check(required between 1 and 100), mandatory boolean, hours int, prerequisites text, estimated boolean default true,primary key(target,skill));
create table questions(id bigserial primary key, skill text not null,topic text not null,difficulty text not null,kind text not null,prompt text unique not null,choices text[] not null,answer text not null, explanation text not null,status text not null, source text default 'Original',tests jsonb default '[]');
create index bank on questions(skill,kind,status);
create table audit(id bigserial primary key,uid bigint references users,action text,created timestamptz default now());
