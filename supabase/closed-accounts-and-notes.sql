-- Run once in the Supabase SQL editor
alter table transfers add column if not exists note text;
alter table transfers add column if not exists reminder_date date;

update clients set account_status = 'Closed'
where btrim(name) ilike 'close%';

delete from transfers t using clients c
where t.client_id = c.id and t.status = 'pending' and c.account_status = 'Closed';
