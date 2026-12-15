create schema cfp_review;
revoke all on schema cfp_review from public, anon, authenticated;
create table cfp_review.saved_questions (
  question_id text primary key,
  device_ts bigint not null,
  question text,
  keywords jsonb not null,
  matches jsonb not null,
  deleted boolean not null,
  received_at timestamptz not null default clock_timestamp()
);
alter table cfp_review.saved_questions enable row level security;
revoke all on cfp_review.saved_questions from public, anon, authenticated;

-- A write-only, owner-enrolled device can deliver its saved-question changes.
-- The public fingerprint cannot mint a write credential. There is no client read endpoint.
create function public.cfp_submit_review(writer text, items jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare entry jsonb;
begin
  if writer is null or octet_length(writer) <> 64 or
     encode(sha256(convert_to(writer, 'UTF8')), 'hex') <> '4e75e0bba81239fd4a316c29dbfe1b75e4fa02d098335a3ba8d069e1fbbdec17' then
    raise insufficient_privilege using message = 'Device is not enrolled';
  end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) not between 1 and 20 then
    raise exception 'Invalid question batch' using errcode = '22023';
  end if;
  for entry in select value from jsonb_array_elements(items) loop
    if (jsonb_typeof(entry) = 'object' and jsonb_typeof(entry->'id') = 'string'
        and length(entry->>'id') between 1 and 160
        and jsonb_typeof(entry->'ts') = 'number' and (entry->>'ts') ~ '^[0-9]{1,15}$'
        and jsonb_typeof(entry->'deleted') = 'boolean') is not true then
      raise exception 'Invalid question metadata' using errcode = '22023';
    end if;
    if not (entry->>'deleted')::boolean and
       (jsonb_typeof(entry->'text') = 'string' and length(entry->>'text') > 0
        and jsonb_typeof(entry->'terms') = 'array' and jsonb_typeof(entry->'top') = 'array') is not true then
      raise exception 'Invalid question content' using errcode = '22023';
    end if;
    insert into cfp_review.saved_questions as saved
      (question_id, device_ts, question, keywords, matches, deleted)
    values (entry->>'id', (entry->>'ts')::bigint,
      case when not (entry->>'deleted')::boolean then entry->>'text' end,
      case when (entry->>'deleted')::boolean then '[]'::jsonb else entry->'terms' end,
      case when (entry->>'deleted')::boolean then '[]'::jsonb else entry->'top' end,
      (entry->>'deleted')::boolean)
    on conflict (question_id) do update set device_ts=excluded.device_ts, question=excluded.question,
      keywords=excluded.keywords, matches=excluded.matches, deleted=excluded.deleted, received_at=clock_timestamp()
    where excluded.device_ts > saved.device_ts or
      (excluded.device_ts = saved.device_ts and excluded.deleted and not saved.deleted);
  end loop;
end;
$$;
revoke all on function public.cfp_submit_review(text,jsonb) from public, authenticated;
grant execute on function public.cfp_submit_review(text,jsonb) to anon;
notify pgrst, 'reload schema';
