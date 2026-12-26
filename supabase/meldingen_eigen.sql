-- Herinneringen voor één telefoon, zoals medicatie. De tijden van een telefoon staan los van die van de kamer.
create function public.koppel_tijden_eigen(p_kamer text, p_bewijs text, p_adres text, p_tijden bigint[]) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not koppeling.klopt(p_kamer, p_bewijs) then return null; end if;
  if p_tijden is null or cardinality(p_tijden) > 200 then raise exception 'ongeldig'; end if;
  perform 1 from koppeling.kamers where id = p_kamer for update;
  if not exists (select 1 from koppeling.adressen where adres = p_adres and kamer = p_kamer) then return false; end if;
  delete from koppeling.tijden where kamer = p_kamer and adres = p_adres and tijd > now();
  insert into koppeling.tijden (kamer, tijd, adres)
    select distinct p_kamer, to_timestamp(x / 1000.0), p_adres from unnest(p_tijden) x
    where to_timestamp(x / 1000.0) between now() and now() + interval '100 days';
  return true;
end $$;
revoke all on function public.koppel_tijden_eigen(text, text, text, bigint[]) from public, anon, authenticated;
grant execute on function public.koppel_tijden_eigen(text, text, text, bigint[]) to anon;

-- Een proefmelding mag de komende eigen tijden niet wissen.
create or replace function public.koppel_proef(p_kamer text, p_bewijs text, p_adres text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not koppeling.klopt(p_kamer, p_bewijs) then return null; end if;
  if not exists (select 1 from koppeling.adressen where adres = p_adres and kamer = p_kamer) then return false; end if;
  delete from koppeling.tijden where adres = p_adres and tijd <= now();
  insert into koppeling.tijden (kamer, tijd, adres) values (p_kamer, now(), p_adres);
  return true;
end $$;
