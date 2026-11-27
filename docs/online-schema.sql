-- Chess.nova online play: Supabase schema.
-- Run this once in a new Supabase project's SQL editor, then put the project URL
-- and publishable key in src/chess/online-config.ts. See docs/documentation.md.

create table public.rooms (
  code text primary key check (code ~ '^[0-9]{6}$'),
  status text not null default 'waiting' check (status in ('waiting','playing','over')),
  variant text not null default 'standard',
  start_fen text,
  moves text[] not null default '{}',
  result text check (result in ('w','b','draw')),
  reason text,
  draw_offer text check (draw_offer in ('w','b')),
  white_name text,
  black_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Secret seat tokens. No policies on purpose: browsers can never read this table.
create table public.room_seats (
  code text primary key references public.rooms(code) on delete cascade,
  white_token uuid,
  black_token uuid
);

alter table public.rooms enable row level security;
alter table public.room_seats enable row level security;

-- Rooms are readable so clients can subscribe to moves. Writes only happen through the functions below.
create policy "rooms readable" on public.rooms for select to anon, authenticated using (true);

alter publication supabase_realtime add table public.rooms;

create function public.create_room(p_token uuid, p_color text default 'random', p_variant text default 'standard', p_start_fen text default null, p_name text default null)
returns json language plpgsql security definer set search_path = '' as $fn$
declare
  v_code text;
  v_color text := p_color;
  v_name text := left(coalesce(nullif(trim(p_name), ''), 'Player'), 24);
begin
  delete from public.rooms where created_at < now() - interval '1 day';
  if v_color not in ('w','b') then
    v_color := case when random() < 0.5 then 'w' else 'b' end;
  end if;
  for i in 1..20 loop
    v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    begin
      insert into public.rooms (code, variant, start_fen, white_name, black_name)
        values (v_code, coalesce(p_variant,'standard'), p_start_fen,
                case when v_color = 'w' then v_name end, case when v_color = 'b' then v_name end);
      exit;
    exception when unique_violation then
      v_code := null;
    end;
  end loop;
  if v_code is null then raise exception 'could not allocate room code'; end if;
  insert into public.room_seats (code, white_token, black_token)
    values (v_code, case when v_color = 'w' then p_token end, case when v_color = 'b' then p_token end);
  return json_build_object('code', v_code, 'color', v_color);
end
$fn$;

create function public.join_room(p_code text, p_token uuid, p_name text default null)
returns json language plpgsql security definer set search_path = '' as $fn$
declare
  s public.room_seats;
  v_name text := left(coalesce(nullif(trim(p_name), ''), 'Player'), 24);
begin
  select * into s from public.room_seats where code = p_code for update;
  if not found then raise exception 'room not found'; end if;
  if s.white_token = p_token then return json_build_object('code', p_code, 'color', 'w'); end if;
  if s.black_token = p_token then return json_build_object('code', p_code, 'color', 'b'); end if;
  if s.white_token is null then
    update public.room_seats set white_token = p_token where code = p_code;
    update public.rooms set white_name = v_name where code = p_code;
  elsif s.black_token is null then
    update public.room_seats set black_token = p_token where code = p_code;
    update public.rooms set black_name = v_name where code = p_code;
  else
    return json_build_object('code', p_code, 'color', 'spectator');
  end if;
  update public.rooms set status = 'playing', updated_at = now() where code = p_code;
  return json_build_object('code', p_code, 'color', case when s.white_token is null then 'w' else 'b' end);
end
$fn$;

create function public.make_move(p_code text, p_token uuid, p_uci text, p_ply int)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  s public.room_seats;
  r public.rooms;
  v_color text;
  v_white_to_move boolean;
begin
  select * into r from public.rooms where code = p_code for update;
  select * into s from public.room_seats where code = p_code;
  if r.code is null then raise exception 'room not found'; end if;
  if r.status <> 'playing' then raise exception 'game not in progress'; end if;
  v_color := case when s.white_token = p_token then 'w' when s.black_token = p_token then 'b' end;
  if v_color is null then raise exception 'not a player'; end if;
  if coalesce(array_length(r.moves,1),0) <> p_ply then raise exception 'out of sync'; end if;
  v_white_to_move := (p_ply % 2 = 0);
  if v_white_to_move <> (v_color = 'w') then raise exception 'not your turn'; end if;
  if p_uci !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then raise exception 'bad move'; end if;
  update public.rooms set moves = moves || p_uci, draw_offer = null, updated_at = now() where code = p_code;
end
$fn$;

-- Ends the game. Resignation: only the resigner can lose. Other reasons (checkmate, stalemate, ...) can be reported by either player.
create function public.end_game(p_code text, p_token uuid, p_result text, p_reason text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  s public.room_seats;
  r public.rooms;
  v_color text;
  v_other text;
begin
  select * into r from public.rooms where code = p_code for update;
  select * into s from public.room_seats where code = p_code;
  if r.code is null then raise exception 'room not found'; end if;
  v_color := case when s.white_token = p_token then 'w' when s.black_token = p_token then 'b' end;
  if v_color is null then raise exception 'not a player'; end if;
  if r.status = 'over' then return; end if;
  if p_result not in ('w','b','draw') then raise exception 'bad result'; end if;
  v_other := case when v_color = 'w' then 'b' else 'w' end;
  if p_reason = 'Resignation' and p_result <> v_other then
    raise exception 'can only resign for yourself';
  end if;
  update public.rooms set status = 'over', result = p_result, reason = left(p_reason, 40), updated_at = now() where code = p_code;
end
$fn$;

-- Offer a draw, or accept the opponent's pending offer (which ends the game).
create function public.draw_action(p_code text, p_token uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  s public.room_seats;
  r public.rooms;
  v_color text;
begin
  select * into r from public.rooms where code = p_code for update;
  select * into s from public.room_seats where code = p_code;
  if r.code is null then raise exception 'room not found'; end if;
  if r.status <> 'playing' then raise exception 'game not in progress'; end if;
  v_color := case when s.white_token = p_token then 'w' when s.black_token = p_token then 'b' end;
  if v_color is null then raise exception 'not a player'; end if;
  if p_accept then
    if r.draw_offer is null or r.draw_offer = v_color then raise exception 'no offer to accept'; end if;
    update public.rooms set status = 'over', result = 'draw', reason = 'Mutual Agreement', draw_offer = null, updated_at = now() where code = p_code;
  else
    update public.rooms set draw_offer = v_color, updated_at = now() where code = p_code;
  end if;
end
$fn$;

-- The browser calls these as the anon role (they are the only way to change data).
revoke all on function public.create_room(uuid,text,text,text,text), public.join_room(text,uuid,text), public.make_move(text,uuid,text,int), public.end_game(text,uuid,text,text), public.draw_action(text,uuid,boolean) from public;
grant execute on function public.create_room(uuid,text,text,text,text), public.join_room(text,uuid,text), public.make_move(text,uuid,text,int), public.end_game(text,uuid,text,text), public.draw_action(text,uuid,boolean) to anon, authenticated;
