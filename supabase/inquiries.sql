-- 손님 문의 표 (나무결 공방)
create table if not exists public.inquiries (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name       text not null check (char_length(name) between 1 and 50),
  contact    text not null check (char_length(contact) between 3 and 100),
  item       text not null check (item in ('책상', '의자', '책장', '기타')),
  message    text check (char_length(message) <= 2000)
);

-- RLS 켜기: 정책이 허락한 것만 된다
alter table public.inquiries enable row level security;

-- 공개용 열쇠(anon)는 "쓰기"만, 그것도 네 칸만
revoke all on public.inquiries from anon, authenticated;
grant insert (name, contact, item, message) on public.inquiries to anon;

drop policy if exists "anyone can insert inquiry" on public.inquiries;
create policy "anyone can insert inquiry"
  on public.inquiries for insert
  to anon
  with check (true);

-- 읽기(select) 정책은 만들지 않는다 → 손님 연락처는 대시보드에서만 볼 수 있다
