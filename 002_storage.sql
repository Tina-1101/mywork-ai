-- ============================================================
-- MyWork AI V1.0 文件存储初始化
-- 在 Supabase 控制台 → SQL Editor 中，于 001_init.sql 之后执行
-- ============================================================

-- 创建私有存储桶 files（单文件上限 50MB，与免费版一致）
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 52428800)
on conflict (id) do nothing;

-- 存储权限：用户只能读写自己上传的文件
create policy "files_storage_owner_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'files' and owner = auth.uid())
  with check (bucket_id = 'files' and owner = auth.uid());
