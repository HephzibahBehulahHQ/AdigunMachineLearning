-- REVIEW-ONLY acceptance fixture. NOT EXECUTED against fqcb.
-- Run only against the newly installed MachineLearning namespace BEFORE real proof provisioning.
-- Creates no auth users/sessions, reads no account contents, and rolls everything back.
begin;
do $$
declare
  proof text := repeat('a',72);
  first jsonb;
  second jsonb;
  expired jsonb;
  old_start bigint := floor(extract(epoch from clock_timestamp())*1000)::bigint - 240001;
begin
  if exists(select 1 from adigunmachinelearning_private.account_worker_key) then
    raise exception 'Fixture requires an unprovisioned product proof table; do not overwrite real proof';
  end if;
  insert into adigunmachinelearning_private.account_worker_key(singleton,proof_hash)
  values(true,sha256(convert_to(proof,'UTF8')));
  if public.adigunmachinelearning_guest_trial_status(repeat('b',72),repeat('c',64),true) is not null then
    raise exception 'Cross-product/wrong proof accepted';
  end if;
  if public.adigunmachinelearning_guest_trial_status(proof,repeat('c',64),false) is not null then
    raise exception 'Read-only status unexpectedly created lease';
  end if;
  first := public.adigunmachinelearning_guest_trial_status(proof,repeat('c',64),true);
  second := public.adigunmachinelearning_guest_trial_status(proof,repeat('c',64),true);
  if (first->>'expiresAt')::bigint-(first->>'startedAt')::bigint <> 240000
     or first->>'startedAt' is distinct from second->>'startedAt'
     or first->>'expiresAt' is distinct from second->>'expiresAt' then
    raise exception 'Lease duration or insert-on-conflict immutability failed';
  end if;
  insert into adigunmachinelearning_private.guest_trials(installation_key,started_ms)
  values(repeat('d',64),old_start);
  expired := public.adigunmachinelearning_guest_trial_status(proof,repeat('d',64),true);
  if (expired->>'expiresAt')::bigint <> old_start+240000
     or (expired->>'expiresAt')::bigint >= (expired->>'serverNow')::bigint then
    raise exception 'Expired first entry was renewed';
  end if;
  if public.adigunmachinelearning_account_rate_limit(repeat('b',72),'guest:edge-global') is distinct from false
     or public.adigunmachinelearning_account_rate_limit(proof,'another-product:unbounded') is distinct from false then
    raise exception 'Throttle proof or bucket scope failed';
  end if;
  if public.adigunmachinelearning_activate_product_account(proof,'synthetic@example.test',repeat('f',64)) is distinct from false
     or public.adigunmachinelearning_verify_product_session(proof,'synthetic@example.test',repeat('f',64)) is distinct from false
     or public.adigunmachinelearning_has_verified_product_session() is distinct from false then
    raise exception 'Missing provider JWT/OTP authenticated an account';
  end if;
  if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='adigunmachinelearning_private' and c.relkind='r' and not c.relrowsecurity) then
    raise exception 'Private product table missing RLS';
  end if;
  if has_table_privilege('anon','adigunmachinelearning_private.guest_trials','SELECT,INSERT,UPDATE,DELETE')
     or has_table_privilege('authenticated','adigunmachinelearning_private.product_accounts','SELECT,INSERT,UPDATE,DELETE')
     or has_table_privilege('authenticated','adigunmachinelearning_private.verified_sessions','SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'Client has direct private table grants';
  end if;
end;
$$;
-- Execute the actual public wrapper under the browser role, not just as owner.
set local role anon;
do $$
begin
  if public.adigunmachinelearning_guest_trial_status(repeat('b',72),repeat('c',64),true) is not null then
    raise exception 'Anon wrong proof accepted';
  end if;
  begin
    perform 1 from adigunmachinelearning_private.guest_trials;
    raise exception 'Anon directly read private ledger';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
-- Additional owned role regression: authenticated still has no provider identity/OTP.
set local role authenticated;
do $$
begin
  if public.adigunmachinelearning_has_verified_product_session() is distinct from false
     or public.adigunmachinelearning_activate_product_account(repeat('a',72),'synthetic@example.test',repeat('f',64)) is distinct from false
     or public.adigunmachinelearning_verify_product_session(repeat('a',72),'synthetic@example.test',repeat('f',64)) is distinct from false then
    raise exception 'Authenticated role without provider JWT/OTP granted membership';
  end if;
  begin
    perform 1 from adigunmachinelearning_private.product_accounts;
    raise exception 'Authenticated directly read private membership';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
rollback;
