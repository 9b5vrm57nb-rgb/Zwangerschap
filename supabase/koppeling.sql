-- Opslag voor het gelijklopen van twee telefoons.
-- De inhoud is op de telefoon versleuteld. De server ziet alleen een kamernummer, onleesbare
-- sleutels en onleesbare tekst. Tabellen zijn niet bereikbaar; alleen de functies hieronder.
create schema koppeling;
revoke all on schema koppeling from public, anon, authenticated;

create table koppeling.kamers (
  id text primary key check (id ~ '^[0-9a-f]{32}$'),
  bewijs bytea not null,
  teller bigint not null default 0,
  gemaakt timestamptz not null default now()
);
create table koppeling.regels (
  kamer text not null references koppeling.kamers(id) on delete cascade,
  sleutel text not null check (sleutel ~ '^[0-9a-f]{64}$'),
  nr bigint not null,
  inhoud text not null check (length(inhoud) <= 2500000),
  primary key (kamer, sleutel)
);
create unique index regels_volgorde on koppeling.regels (kamer, nr);
alter table koppeling.kamers enable row level security;
alter table koppeling.regels enable row level security;

create function public.koppel_maak(p_kamer text, p_bewijs text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_bewijs !~ '^[0-9a-f]{64}$' then return false; end if;
  -- Dit is een app voor één gezin: een klein aantal kamers voorkomt dat anderen de opslag vullen.
  lock table koppeling.kamers in share row exclusive mode;
  if (select count(*) from koppeling.kamers) >= 4 then return false; end if;
  insert into koppeling.kamers (id, bewijs) values (p_kamer, sha256(convert_to(p_bewijs, 'UTF8')));
  return true;
end $$;

-- Geeft null als de kamer niet (meer) bestaat of het bewijs niet klopt.
create function public.koppel_haal(p_kamer text, p_bewijs text, p_na bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from koppeling.kamers where id = p_kamer and bewijs = sha256(convert_to(p_bewijs, 'UTF8'))) then
    return null;
  end if;
  return jsonb_build_object('regels', coalesce((
    select jsonb_agg(jsonb_build_object('k', r.sleutel, 'nr', r.nr, 'd', r.inhoud) order by r.nr)
    from (select sleutel, nr, inhoud, row_number() over w as rij, sum(length(inhoud)) over w as totaal
          from (select sleutel, nr, inhoud from koppeling.regels
                where kamer = p_kamer and nr > p_na order by nr limit 300) x
          window w as (order by nr)) r
    -- Altijd minstens 10 als ze er zijn: de app stopt met ophalen bij minder dan 10.
    where r.rij <= 10 or r.totaal <= 1000000), '[]'::jsonb));
end $$;

-- Een regel wordt alleen vervangen als de afzender de laatste stand kende (nr klopt).
create function public.koppel_stuur(p_kamer text, p_bewijs text, p_regels jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t bigint; r jsonb; huidig bigint; ok jsonb := '{}';
begin
  select teller into t from koppeling.kamers
    where id = p_kamer and bewijs = sha256(convert_to(p_bewijs, 'UTF8')) for update;
  if not found then return null; end if;
  if jsonb_typeof(p_regels) <> 'array' or jsonb_array_length(p_regels) > 200 then
    raise exception 'ongeldig';
  end if;
  if (select coalesce(sum(length(inhoud)), 0) from koppeling.regels where kamer = p_kamer)
     + length(p_regels::text) > 100000000 then
    return jsonb_build_object('vol', true);
  end if;
  for r in select * from jsonb_array_elements(p_regels) loop
    select nr into huidig from koppeling.regels where kamer = p_kamer and sleutel = r->>'k';
    if coalesce(huidig, 0) = (r->>'nr')::bigint then
      t := t + 1;
      insert into koppeling.regels (kamer, sleutel, nr, inhoud) values (p_kamer, r->>'k', t, r->>'d')
        on conflict (kamer, sleutel) do update set nr = excluded.nr, inhoud = excluded.inhoud;
      ok := ok || jsonb_build_object(r->>'k', t);
    end if;
  end loop;
  update koppeling.kamers set teller = t where id = p_kamer;
  return jsonb_build_object('ok', ok);
end $$;

create function public.koppel_wis(p_kamer text, p_bewijs text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from koppeling.kamers where id = p_kamer and bewijs = sha256(convert_to(p_bewijs, 'UTF8'));
  return found;
end $$;

revoke all on function public.koppel_maak(text, text), public.koppel_haal(text, text, bigint),
  public.koppel_stuur(text, text, jsonb), public.koppel_wis(text, text) from public, anon, authenticated;
grant execute on function public.koppel_maak(text, text), public.koppel_haal(text, text, bigint),
  public.koppel_stuur(text, text, jsonb), public.koppel_wis(text, text) to anon;
