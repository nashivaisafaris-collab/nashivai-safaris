create table if not exists nashivai.photographs (
  id integer generated always as identity (start with 10000) primary key,
  caption text not null,
  image bytea not null check (octet_length(image) between 30 and 1500000)
);
