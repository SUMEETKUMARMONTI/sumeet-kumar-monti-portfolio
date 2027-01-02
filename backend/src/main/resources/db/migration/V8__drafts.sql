create table code_drafts(
 attempt bigint references attempts on delete cascade,
 question bigint references questions,
 language text not null, source text not null,
 primary key(attempt,question)
);
