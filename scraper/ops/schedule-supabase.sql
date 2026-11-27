-- Jalankan sekali di SQL Editor project Supabase production.
-- Buat rahasia raihhub_scraper_url (origin HTTPS) dan raihhub_scraper_admin_secret di Vault.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (
    select 1 from vault.decrypted_secrets
    where name = 'raihhub_scraper_url'
      and decrypted_secret ~ '^https://[^/]+/?$'
  ) or not exists (
    select 1 from vault.decrypted_secrets
    where name = 'raihhub_scraper_admin_secret'
      and decrypted_secret <> ''
  ) then
    raise exception 'Isi URL scraper dan admin secret di Supabase Vault terlebih dahulu.';
  end if;
end
$$;

select cron.schedule(
  'raihhub-scraper',
  '0 5,17 * * *', -- tiap 12 jam: 00.00 & 12.00 WIB. Ubah interval dari panel /admin/scraper (migrasi 012).
  $job$
  select net.http_post(
    url := rtrim(endpoint.decrypted_secret, '/') || '/cron/tick',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Scraper-Secret', credential.decrypted_secret
    ),
    timeout_milliseconds := 115000
  )
  from vault.decrypted_secrets endpoint
  cross join vault.decrypted_secrets credential
  where endpoint.name = 'raihhub_scraper_url'
    and credential.name = 'raihhub_scraper_admin_secret';
  $job$
);
