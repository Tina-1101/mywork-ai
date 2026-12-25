-- ============================================================
-- MyWork AI V1.0 数据库初始化
-- 在 Supabase 控制台 → SQL Editor 中按顺序执行本文件
-- 包含：建表、索引、updated_at 触发器、RLS 行级权限
-- ============================================================

create extension if not exists pg_trgm;

-- ------------------------------------------------------------
-- 1. 工作空间
-- ------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 50),
  description text,
  industry text,
  company text,
  role text,
  background text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 工作空间成员（V1.0 只写自己，为未来协作预留）
create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner',
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- ------------------------------------------------------------
-- 2. 个人知识库
-- ------------------------------------------------------------
create table public.knowledge_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.personal_knowledge (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete set null,
  category_id uuid references public.knowledge_categories(id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  content text not null default '',
  tags text[] not null default '{}',
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- ------------------------------------------------------------
-- 3. 文件与检索
-- ------------------------------------------------------------
create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  mime_type text,
  size_bytes bigint not null default 0,
  storage_path text not null,
  -- pending: 待解析 / parsed: 已解析入库 / unsupported: 暂不支持解析 / failed: 解析失败
  parse_status text not null default 'pending',
  parse_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.file_versions (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files(id) on delete cascade,
  version_no int not null default 1,
  storage_path text not null,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

create table public.file_chunks (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  chunk_index int not null,
  content text not null,
  location text, -- 出处位置：页码 / 工作表 / 行号等
  -- embedding vector(1536) —— V1.5 接入 AI 后启用（需 pgvector 扩展）
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 4. 审计日志（只增不改）
-- ------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  target_type text,
  target_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 5. updated_at 自动更新触发器
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_workspaces_updated before update on public.workspaces
  for each row execute function public.set_updated_at();
create trigger trg_knowledge_categories_updated before update on public.knowledge_categories
  for each row execute function public.set_updated_at();
create trigger trg_personal_knowledge_updated before update on public.personal_knowledge
  for each row execute function public.set_updated_at();
create trigger trg_files_updated before update on public.files
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 6. 索引（含中文关键词检索用的 trgm 索引）
-- ------------------------------------------------------------
create index idx_workspaces_user on public.workspaces(user_id);
create index idx_pk_user on public.personal_knowledge(user_id);
create index idx_pk_content_trgm on public.personal_knowledge using gin (content gin_trgm_ops);
create index idx_pk_title_trgm on public.personal_knowledge using gin (title gin_trgm_ops);
create index idx_kc_user on public.knowledge_categories(user_id);
create index idx_files_workspace on public.files(workspace_id);
create index idx_files_user on public.files(user_id);
create index idx_fc_file on public.file_chunks(file_id);
create index idx_fc_user on public.file_chunks(user_id);
create index idx_fc_content_trgm on public.file_chunks using gin (content gin_trgm_ops);
create index idx_audit_user on public.audit_logs(user_id);

-- ============================================================
-- 7. RLS 行级权限：所有表强制启用
--    规则：每行数据都归属 user_id，越权访问在数据库层直接拒绝
-- ============================================================
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.knowledge_categories enable row level security;
alter table public.personal_knowledge enable row level security;
alter table public.files enable row level security;
alter table public.file_versions enable row level security;
alter table public.file_chunks enable row level security;
alter table public.audit_logs enable row level security;

-- 工作空间：只能操作自己的
create policy "workspaces_owner_all" on public.workspaces
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 成员表：只能看到自己所在空间的记录
create policy "workspace_members_read" on public.workspace_members
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );
create policy "workspace_members_insert" on public.workspace_members
  for insert with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

-- 知识分类 / 知识条目 / 文件 / 文件分块：只能操作自己的
create policy "knowledge_categories_owner_all" on public.knowledge_categories
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "personal_knowledge_owner_all" on public.personal_knowledge
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "files_owner_all" on public.files
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "file_versions_owner_all" on public.file_versions
  for all using (
    exists (select 1 from public.files f where f.id = file_id and f.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.files f where f.id = file_id and f.user_id = auth.uid())
  );

create policy "file_chunks_owner_all" on public.file_chunks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 审计日志：本人可写、只可读自己的
create policy "audit_logs_insert" on public.audit_logs
  for insert with check (user_id = auth.uid());
create policy "audit_logs_select" on public.audit_logs
  for select using (user_id = auth.uid());
