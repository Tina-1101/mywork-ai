import { requireUser } from "@/lib/workspace";
import { createClient } from "@/lib/supabase/server";
import KnowledgeEditor from "@/components/KnowledgeEditor";

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: { q?: string; tag?: string };
}) {
  try {
    const { supabase, user } = await requireUser();
    const q = (searchParams.q ?? "").trim();
    const tag = (searchParams.tag ?? "").trim();

    let query = supabase
      .from("personal_knowledge")
      .select("id, title, content, tags, source, category_id, updated_at")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });
    if (q) {
      query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%`);
    }
    if (tag) {
      query = query.contains("tags", [tag]);
    }
    const { data: items, error } = await query;
    const { data: categories } = await supabase
      .from("knowledge_categories")
      .select("id, name")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("name");

    return (
      <div className="max-w-3xl">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-2xl font-bold">个人知识库</h1>
          <a
            href="/api/knowledge/export"
            className="text-sm text-blue-600 hover:underline"
          >
            导出全部（JSON）
          </a>
        </div>
        <p className="text-sm text-gray-500 mb-6">
          记录你的经验、话术、产品资料要点，随时可搜索、可被 AI 调用（V1.5 起）。
        </p>

        <KnowledgeEditor
          items={(items ?? []) as never}
          categories={(categories ?? []) as never}
          initialQuery={q}
          initialTag={tag}
          loadError={error ? error.message : ""}
        />
      </div>
    );
  } catch (e) {
    return <p className="text-gray-500">{(e as Error).message}</p>;
  }
}
