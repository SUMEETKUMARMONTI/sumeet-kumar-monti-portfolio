create table quick_results (
 uid bigint primary key references users on delete cascade,
 submission text not null, saved_at timestamptz not null default now()
);
create table quick_issues (
 question_id int not null, reason text not null, reports int not null default 1,
 last_report timestamptz not null default now(), resolved boolean not null default false,
 primary key(question_id,reason)
);
