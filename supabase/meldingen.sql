-- Herinneringen. De server kent alleen tijdstippen en het meldadres van een telefoon,
-- niet waarover een herinnering gaat. Die tekst staat op de telefoon zelf.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create table koppeling.adressen (
  adres text primary key,
  kamer text not null references koppeling.kamers(id) on delete cascade,
  gemaakt timestamptz not null default now()
);
create table koppeling.tijden (
  id bigint generated always as identity primary key,
  kamer text not null references koppeling.kamers(id) on delete cascade,
  tijd timestamptz not null,
  adres text references koppeling.adressen(adres) on delete cascade -- alleen bij een proefmelding
);
create index adressen_kamer on koppeling.adressen (kamer);
create index tijden_tijd on koppeling.tijden (tijd);
create index tijden_kamer on koppeling.tijden (kamer);
create index tijden_adres on koppeling.tijden (adres);
-- De sleutel waarmee de meldingen worden ondertekend, en het geheim tussen klok en melder.
create table koppeling.melder (
  een boolean primary key default true check (een),
  geheim text not null default encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex'),
  publiek text,
  prive jsonb
);
insert into koppeling.melder default values;
alter table koppeling.adressen enable row level security;
alter table koppeling.tijden enable row level security;
alter table koppeling.melder enable row level security;

create function koppeling.klopt(p_kamer text, p_bewijs text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from koppeling.kamers where id = p_kamer and bewijs = sha256(convert_to(p_bewijs, 'UTF8')));
$$;

-- Zet meldingen voor één telefoon aan of uit. Geeft het aantal telefoons dat aan staat, of null zonder koppeling.
create function public.koppel_adres(p_kamer text, p_bewijs text, p_adres text, p_aan boolean) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  if not koppeling.klopt(p_kamer, p_bewijs) then return null; end if;
  if p_aan then
    -- Alleen echte meldingsdiensten, zodat de server nooit een ander adres aanroept.
    if p_adres is null or length(p_adres) > 1000 or p_adres !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.apple\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)/[A-Za-z0-9._~:/?=&%+-]+$' then
      raise exception 'ongeldig';
    end if;
    perform 1 from koppeling.kamers where id = p_kamer for update;
    if (select count(*) from koppeling.adressen where kamer = p_kamer and adres <> p_adres) >= 6 then raise exception 'te veel'; end if;
    insert into koppeling.adressen (adres, kamer) values (p_adres, p_kamer)
      on conflict (adres) do update set kamer = excluded.kamer;
  else
    delete from koppeling.adressen where adres = p_adres and kamer = p_kamer;
  end if;
  return (select count(*) from koppeling.adressen where kamer = p_kamer);
end $$;

-- Vervangt de komende tijdstippen (milliseconden).
create function public.koppel_tijden(p_kamer text, p_bewijs text, p_tijden bigint[]) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not koppeling.klopt(p_kamer, p_bewijs) then return null; end if;
  if cardinality(p_tijden) > 200 then raise exception 'te veel'; end if;
  perform 1 from koppeling.kamers where id = p_kamer for update;
  delete from koppeling.tijden where kamer = p_kamer and adres is null and tijd > now();
  insert into koppeling.tijden (kamer, tijd)
    select distinct p_kamer, to_timestamp(x / 1000.0) from unnest(p_tijden) x
    where to_timestamp(x / 1000.0) between now() and now() + interval '3 years';
  return true;
end $$;

create function public.koppel_proef(p_kamer text, p_bewijs text, p_adres text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not koppeling.klopt(p_kamer, p_bewijs) then return null; end if;
  if not exists (select 1 from koppeling.adressen where adres = p_adres and kamer = p_kamer) then return false; end if;
  delete from koppeling.tijden where adres = p_adres;
  insert into koppeling.tijden (kamer, tijd, adres) values (p_kamer, now(), p_adres);
  return true;
end $$;

-- Alleen voor de melder (edge function).
create function public.melder_sleutel(p_geheim text, p_publiek text, p_prive jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from koppeling.melder where geheim = p_geheim) then return null; end if;
  update koppeling.melder set publiek = p_publiek, prive = p_prive where prive is null and p_prive is not null;
  return (select jsonb_build_object('publiek', publiek, 'prive', prive) from koppeling.melder);
end $$;
create function public.melder_pak(p_geheim text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare uit text[];
begin
  if not exists (select 1 from koppeling.melder where geheim = p_geheim) then return null; end if;
  with weg as (delete from koppeling.tijden where tijd <= now() returning kamer, tijd, adres)
  select array_agg(distinct a.adres) into uit from weg w
    join koppeling.adressen a on a.kamer = w.kamer and (w.adres is null or w.adres = a.adres)
    where w.tijd > now() - interval '12 hours';
  return coalesce(uit, '{}');
end $$;
create function public.melder_weg(p_geheim text, p_adres text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from koppeling.melder where geheim = p_geheim) then
    delete from koppeling.adressen where adres = p_adres;
  end if;
end $$;

revoke all on function koppeling.klopt(text, text), public.koppel_adres(text, text, text, boolean), public.koppel_tijden(text, text, bigint[]),
  public.koppel_proef(text, text, text), public.melder_sleutel(text, text, jsonb), public.melder_pak(text), public.melder_weg(text, text)
  from public, anon, authenticated;
grant execute on function public.koppel_adres(text, text, text, boolean), public.koppel_tijden(text, text, bigint[]), public.koppel_proef(text, text, text) to anon;
grant execute on function public.melder_sleutel(text, text, jsonb), public.melder_pak(text), public.melder_weg(text, text) to service_role;

-- Elke minuut kijken; de melder wordt alleen geroepen als er iets te versturen is.
create function koppeling.klok() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from koppeling.tijden where tijd <= now()) then
    perform net.http_post(
      url := 'https://fhcxwpbqbeqrwhjwgcic.supabase.co/functions/v1/melder',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-melder', (select geheim from koppeling.melder)),
      body := '{}'::jsonb, timeout_milliseconds := 30000);
  end if;
end $$;
revoke all on function koppeling.klok() from public, anon, authenticated;
select cron.schedule('herinneringen', '* * * * *', 'select koppeling.klok()');
-- Het logboek van de klok kort houden.
select cron.schedule('herinneringen-opruimen', '17 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '2 days'$$);
