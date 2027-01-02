create table submitted_code(attempt bigint references attempts(id) on delete cascade, question bigint, language text not null, source text not null, primary key(attempt,question));
