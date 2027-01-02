create table shared_results(attempt bigint primary key references attempts on delete cascade, token uuid unique not null, expires timestamptz not null);
