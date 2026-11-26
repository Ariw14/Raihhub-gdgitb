-- Terapkan batas yang sama pada upload langsung ke bucket privat CV.
update storage.buckets
set file_size_limit = 2097152
where id = 'cv';
