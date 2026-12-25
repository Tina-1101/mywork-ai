# MyWork AI

个人 AI 工作平台 V1.0。技术栈：Next.js 14（App Router）+ TypeScript + Tailwind CSS + Supabase（Auth / Postgres / Storage）。

## 目录结构

```
mywork-ai/
├── package.json                  # 依赖与脚本
├── next.config.mjs               # Next.js 配置（含上传大小限制）
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.mjs
├── .env.example                  # 环境变量模板
├── supabase/
│   └── migrations/
│       ├── 001_init.sql          # 建表、索引、RLS 权限（先执行）
│       └── 002_storage.sql       # 文件存储桶与权限（后执行）
└── src/
    ├── middleware.ts             # 登录态拦截
    ├── app/
    │   ├── layout.tsx            # 全局布局（侧边栏）
    │   ├── page.tsx              # 首页概览
    │   ├── login/ register/      # 登录注册
    │   ├── files/                # 文件中心
    │   ├── knowledge/            # 个人知识库
    │   ├── search/               # 全局关键词搜索
    │   ├── settings/             # 设置与导出
    │   ├── actions.ts            # 服务端操作（空间/知识/文件/搜索）
    │   └── api/
    │       ├── files/upload/     # 文件上传（含解析分块）
    │       ├── files/download/   # 文件下载
    │       └── knowledge/export/ # 知识库导出 JSON
    ├── components/
    │   ├── Sidebar.tsx           # 侧边导航与工作空间管理
    │   ├── AuthForm.tsx          # 登录注册表单
    │   ├── FileUploader.tsx      # 上传与文件列表
    │   └── KnowledgeEditor.tsx   # 知识条目编辑器
    └── lib/
        ├── supabase/             # Supabase 客户端（浏览器/服务端）
        ├── workspace.ts          # 工作空间工具（鉴权、隔离校验、审计）
        ├── parser.ts             # 文本解析与分块
        └── types.ts              # 类型定义
```

## 功能清单（V1.0）

- 邮箱注册 / 登录 / 退出（Supabase Auth）
- 多工作空间：新建、编辑、切换、归档、删除（二次确认），空间之间数据完全隔离（RLS 强制）
- 文件中心：单文件与批量上传到 Supabase Storage、按名搜索、下载、删除
- 文件解析：TXT / Markdown / CSV / JSON 自动分块入库，可被搜索；PDF / Word / Excel 保存本体并标记待解析
- 个人知识库：条目增删改查、分类、标签、搜索、导出 JSON
- 全局搜索：同时覆盖知识与文件分块，显示出处
- 审计日志：重要操作留痕

## 本地运行

1. 安装依赖：`npm install`
2. 复制 `.env.example` 为 `.env.local`，填入 Supabase 项目地址和 anon key
3. 在 Supabase 控制台 SQL Editor 依次执行 `supabase/migrations/001_init.sql` 和 `002_storage.sql`
4. 启动：`npm run dev`，浏览器打开 http://localhost:3000

## 部署

见《MyWork AI 上线部署指南》。
