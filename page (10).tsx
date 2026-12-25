import Link from "next/link";
import { requireUser, ensureCurrentWorkspace } from "@/lib/workspace";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  try {
    const { supabase, user } = await requireUser();
    const { workspaceId, workspaces } = await ensureCurrentWorkspace();
    const current = workspaces.find((w) => w.id === workspaceId);

    const [filesRes, knowledgeRes, recentFiles, recentKnowledge] = await Promise.all([
      supabase
        .from("files")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId ?? "")
        .is("deleted_at", null),
      supabase
        .from("personal_knowledge")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("deleted_at", null),
      supabase
        .from("files")
        .select("id, name, created_at, parse_status")
        .eq("workspace_id", workspaceId ?? "")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("personal_knowledge")
        .select("id, title, updated_at")
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
        .limit(5),
    ]);

    return (
      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold mb-1">
          {current ? current.name : "欢迎使用 MyWork AI"}
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          {current?.description || "你的个人 AI 工作平台"}
        </p>

        {workspaces.length === 0 ? (
          <div className="rounded-xl bg-white border border-gray-200 p-6 text-center">
            <p className="text-gray-600 mb-3">
              还没有工作空间。先创建一个，比如「华东客户」或「个人学习」。
            </p>
            <p className="text-xs text-gray-400">
              在左侧「当前工作空间」处点击 ＋ 新建空间 即可开始。
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <StatCard
                label="空间内文件"
                value={filesRes.count ?? 0}
                href="/files"
              />
              <StatCard
                label="知识条目"
                value={knowledgeRes.count ?? 0}
                href="/knowledge"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-white border border-gray-200 p-5">
                <h2 className="font-medium mb-3">最近文件</h2>
                {(recentFiles.data ?? []).length === 0 ? (
                  <p className="text-sm text-gray-400">还没有文件，去文件中心上传吧。</p>
                ) : (
                  <ul className="space-y-2">
                    {(recentFiles.data ?? []).map((f) => (
                      <li key={f.id} className="text-sm flex justify-between gap-2">
                        <span className="truncate">{f.name}</span>
                        <ParseBadge status={f.parse_status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-xl bg-white border border-gray-200 p-5">
                <h2 className="font-medium mb-3">最近知识</h2>
                {(recentKnowledge.data ?? []).length === 0 ? (
                  <p className="text-sm text-gray-400">还没有知识条目，去个人知识库写一条吧。</p>
                ) : (
                  <ul className="space-y-2">
                    {(recentKnowledge.data ?? []).map((k) => (
                      <li key={k.id} className="text-sm truncate">
                        {k.title}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <Link
              href="/search"
              className="mt-6 inline-block rounded-lg bg-emerald-600 text-white px-5 py-2.5 text-sm hover:bg-emerald-700"
            >
              🔍 全局搜索
            </Link>
          </>
        )}
      </div>
    );
  } catch {
    return <p className="text-gray-500">请先登录。</p>;
  }
}

function StatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="rounded-xl bg-white border border-gray-200 p-5 hover:border-emerald-300"
    >
      <div className="text-3xl font-bold text-emerald-700">{value}</div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
    </Link>
  );
}

function ParseBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    parsed: ["已解析", "text-emerald-700 bg-emerald-50"],
    pending: ["待解析", "text-amber-700 bg-amber-50"],
    unsupported: ["暂不解析", "text-gray-500 bg-gray-100"],
    failed: ["解析失败", "text-red-600 bg-red-50"],
  };
  const [text, cls] = map[status] ?? map.pending;
  return <span className={`text-xs px-2 py-0.5 rounded ${cls}`}>{text}</span>;
}
