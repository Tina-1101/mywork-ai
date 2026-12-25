"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  switchWorkspace,
  createWorkspace,
  updateWorkspace,
  toggleArchiveWorkspace,
  deleteWorkspace,
} from "@/app/actions";
import type { Workspace } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "首页", icon: "🏠" },
  { href: "/files", label: "文件中心", icon: "📁" },
  { href: "/knowledge", label: "个人知识库", icon: "📒" },
  { href: "/search", label: "搜索", icon: "🔍" },
  { href: "/settings", label: "设置", icon: "⚙️" },
];

export default function Sidebar({
  workspaces,
  currentId,
  userEmail,
}: {
  workspaces: Workspace[];
  currentId: string | null;
  userEmail: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [showManage, setShowManage] = useState(false);
  const [editing, setEditing] = useState<Workspace | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const current = workspaces.find((w) => w.id === currentId) ?? null;

  function handleSwitch(id: string) {
    startTransition(async () => {
      const res = await switchWorkspace(id);
      if (res?.error) setError(res.error);
      router.refresh();
    });
  }

  function handleLogout() {
    const supabase = createClient();
    supabase.auth.signOut().then(() => router.push("/login"));
  }

  return (
    <aside className="fixed top-0 left-0 z-20 w-full md:w-60 h-auto md:h-screen bg-white border-b md:border-r border-gray-200 md:overflow-y-auto">
      <div className="p-4">
        <div className="text-lg font-bold text-emerald-700">MyWork AI</div>
        <div className="text-xs text-gray-400 truncate">{userEmail}</div>
      </div>

      {/* 当前空间 */}
      <div className="px-4 pb-3">
        <div className="text-xs text-gray-400 mb-1">当前工作空间</div>
        <select
          className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm"
          value={currentId ?? ""}
          onChange={(e) => handleSwitch(e.target.value)}
        >
          {workspaces.filter((w) => !w.archived).length === 0 && (
            <option value="">（还没有空间）</option>
          )}
          {workspaces
            .filter((w) => !w.archived)
            .map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
        </select>
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => setShowNew(true)}
            className="flex-1 text-xs rounded-lg bg-emerald-600 text-white py-1.5 hover:bg-emerald-700"
          >
            ＋ 新建空间
          </button>
          <button
            onClick={() => setShowManage(!showManage)}
            className="flex-1 text-xs rounded-lg border border-gray-300 py-1.5 hover:bg-gray-50"
          >
            管理
          </button>
        </div>
        {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
      </div>

      {/* 空间管理面板 */}
      {showManage && (
        <div className="px-4 pb-3 space-y-2">
          {workspaces.map((w) => (
            <div key={w.id} className="rounded-lg border border-gray-200 p-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium truncate">
                  {w.name}
                  {w.archived && <span className="ml-1 text-gray-400">（已归档）</span>}
                </span>
                <button
                  className="text-blue-600 hover:underline"
                  onClick={() => {
                    setEditing(w);
                    setShowNew(true);
                  }}
                >
                  编辑
                </button>
              </div>
              <div className="flex gap-2 mt-1">
                <button
                  className="text-gray-500 hover:underline"
                  onClick={() =>
                    startTransition(async () => {
                      await toggleArchiveWorkspace(w.id, !w.archived);
                      router.refresh();
                    })
                  }
                >
                  {w.archived ? "取消归档" : "归档"}
                </button>
                <button
                  className="text-red-500 hover:underline"
                  onClick={() => {
                    if (!confirm(`确定删除工作空间「${w.name}」吗？此操作不可恢复。`)) return;
                    if (!confirm("再次确认：空间内的关联数据将不可见，确定删除？")) return;
                    startTransition(async () => {
                      const res = await deleteWorkspace(w.id);
                      if (res?.error) setError(res.error);
                      router.refresh();
                    });
                  }}
                >
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 导航 */}
      <nav className="px-2 pb-4">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm my-0.5 ${
              pathname === item.href
                ? "bg-emerald-50 text-emerald-700 font-medium"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
        <button
          onClick={handleLogout}
          className="w-full text-left flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-50 mt-2"
        >
          <span>🚪</span>退出登录
        </button>
      </nav>

      {/* 新建/编辑空间弹窗 */}
      {showNew && (
        <WorkspaceForm
          workspace={editing}
          onClose={() => {
            setShowNew(false);
            setEditing(null);
          }}
        />
      )}
      {pending && <div className="fixed inset-0 bg-black/10 z-30" />}
    </aside>
  );
}

function WorkspaceForm({
  workspace,
  onClose,
}: {
  workspace: Workspace | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = workspace
      ? await updateWorkspace(workspace.id, fd)
      : await createWorkspace(fd);
    setSaving(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl bg-white p-6 space-y-3"
      >
        <h2 className="text-lg font-bold">
          {workspace ? "编辑工作空间" : "新建工作空间"}
        </h2>
        <p className="text-xs text-gray-500">
          工作空间之间数据完全隔离，适合按客户、项目或用途划分。
        </p>
        {[
          { name: "name", label: "名称 *", value: workspace?.name },
          { name: "company", label: "公司", value: workspace?.company },
          { name: "industry", label: "行业", value: workspace?.industry },
          { name: "role", label: "我的职责", value: workspace?.role },
        ].map((f) => (
          <label key={f.name} className="block text-sm">
            <span className="text-gray-600">{f.label}</span>
            <input
              name={f.name}
              defaultValue={f.value ?? ""}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
        ))}
        <label className="block text-sm">
          <span className="text-gray-600">背景说明</span>
          <textarea
            name="description"
            defaultValue={workspace?.description ?? ""}
            rows={3}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-gray-300 py-2 text-sm"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-emerald-600 text-white py-2 text-sm disabled:opacity-50"
          >
            {saving ? "保存中…" : "保存"}
          </button>
        </div>
      </form>
    </div>
  );
}
