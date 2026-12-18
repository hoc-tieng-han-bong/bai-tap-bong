-- Chạy trong Supabase > SQL Editor. Đổi "entries_bong" thành tên bảng trong config.js (ví dụ entries_lan).
create table if not exists public.entries_bong (
  key text primary key,
  data jsonb,
  updated_at timestamptz default now()
);
alter table public.entries_bong enable row level security;
-- Ai có link trang cũng đọc và ghi được (giống trang hiện tại). Không lưu thông tin nhạy cảm ở đây.
create policy "doc_ghi_cong_khai_select" on public.entries_bong for select to anon using (true);
create policy "doc_ghi_cong_khai_insert" on public.entries_bong for insert to anon with check (true);
create policy "doc_ghi_cong_khai_update" on public.entries_bong for update to anon using (true) with check (true);
