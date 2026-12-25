"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveKnowledge, deleteKnowledge, createCategory } from "@/app/actions";
import type { KnowledgeItem, KnowledgeCategory } from "@/lib/types";

export default function KnowledgeEditor({
  items,
  categories,
  initialQuery,
  initialTag,
  loadError,
}: {
  items: KnowledgeItem[];
  categories: KnowledgeCategory[];
  initialQuery: string;
  initialTag: string;
  loadError: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<KnowledgeItem | "new" | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [newCat, setNewCat] = useState("");

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const id = editing && editing !== "new" ? editing.id : null;
    const res = await saveKnowledge(id, fd);
    setSaving(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    setEditing(null);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <form className="flex flex-1 gap-2 min-w-48">
          <input
            name="q"
            defaultValue={initialQuery}
            placeholder="搜索标题或内容…"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-gray-800 text-white px-4 py-2 text-sm">
            搜索
          </button>
        </form>
        <button
          onClick={() => setEditing("new")}
          className="rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm hover:bg-emerald-700"
        >
          ＋ 新建条目
        </button>
      </div>

      {/* 分类管理 */}
      <div className="flex flex-wrap items-center gap-2 mb-4 text-sm">
        <span className="text-gray-400 text-xs">分类：</span>
        {categories.map((c) => (
          <a
            key={c.id}
            href={`/knowledge?tag=&q=${encodeURIComponent(initialQuery)}`}
            className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600"
          >
            {c.name}
          </a>
        ))}
        <span className="flex items-center gap-1">
          <input
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="新分类名"
            className="rounded-lg border border-gray-300 px-2 py-1 text-xs w-24"
          />
          <button
            onClick={async () => {
              const res = await createCategory(newCat);
              if (res?.error) setError(res.error);
              else setNewCat("");
              router.refresh();
            }}
            className="text-xs text-emerald-700 hover:underline"
          >
            添加
          </button>
        </span>
      </div>

      {loadError && <p className="text-sm text-red-600 mb-4">读取失败：{loadError}</p>}

      {/* 列表 */}
      <div className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-gray-400">
            {initialQuery || initialTag ? "没有匹配的条目。" : "还没有条目，点右上角「新建条目」开始记录。"}
          </p>
        ) : (
          items.map((k) => (
            <div key={k.id} className="rounded-xl bg-white border border-gray-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium truncate">{k.title}</div>
                  <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                    {k.content.slice(0, 120) || "（无内容）"}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {k.tags.map((t) => (
                      <a
                        key={t}
                        href={`/knowledge?tag=${encodeURIComponent(t)}`}
                        className="text-xs rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5"
                      >
                        #{t}
                      </a>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0 text-sm">
                  <button
                    className="text-blue-600 hover:underline"
                    onClick={() => setEditing(k)}
                  >
                    编辑
                  </button>
                  <button
                    className="text-red-500 hover:underline"
                    onClick={() => {
                      if (!confirm(`确定删除「${k.title}」吗？`)) return;
                      deleteKnowledge(k.id).then((res) => {
                        if (res?.error) setError(res.error);
                        router.refresh();
                      });
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 编辑弹窗 */}
      {editing && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-xl bg-white p-6 space-y-3 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-lg font-bold">
              {editing === "new" ? "新建知识条目" : "编辑知识条目"}
            </h2>
            <label className="block text-sm">
              <span className="text-gray-600">标题 *</span>
              <input
                name="title"
                required
                defaultValue={editing === "new" ? "" : editing.title}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-gray-600">内容</span>
              <textarea
                name="content"
                rows={8}
                defaultValue={editing === "new" ? "" : editing.content}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-gray-600">标签（逗号或空格分隔）</span>
              <input
                name="tags"
                defaultValue={editing === "new" ? "" : editing.tags.join(",")}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-gray-600">分类</span>
              <select
                name="category_id"
                defaultValue={editing === "new" ? "" : editing.category_id ?? ""}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                <option value="">（无）</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-gray-600">来源</span>
              <input
                name="source"
                defaultValue={editing === "new" ? "" : editing.source ?? ""}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(null)}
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
      )}
    </div>
  );
}
