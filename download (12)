import { searchKeyword } from "@/app/actions";
import { requireUser } from "@/lib/workspace";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = (searchParams.q ?? "").trim();
  let results: Awaited<ReturnType<typeof searchKeyword>>["results"] = [];
  let error: string | null = null;
  let authError = "";

  try {
    await requireUser();
    if (q) {
      const res = await searchKeyword(q);
      results = res.results;
      error = res.error;
    }
  } catch (e) {
    authError = (e as Error).message;
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-1">搜索</h1>
      <p className="text-sm text-gray-500 mb-6">
        同时搜索个人知识库和已解析的文件内容，结果显示出处。
      </p>

      <form className="flex gap-2 mb-6">
        <input
          name="q"
          defaultValue={q}
          placeholder="输入关键词，例如：客户名、产品型号、技术参数…"
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-emerald-600 text-white px-5 py-2 text-sm">
          搜索
        </button>
      </form>

      {authError && <p className="text-sm text-red-600">{authError}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {q && !error && !authError && (
        <div className="space-y-3">
          <p className="text-xs text-gray-400">
            共找到 {results.length} 条与「{q}」相关的结果
          </p>
          {results.length === 0 ? (
            <p className="text-sm text-gray-400">没有匹配的内容。换个关键词试试？</p>
          ) : (
            results.map((r, i) => (
              <div
                key={`${r.type}-${r.id}-${i}`}
                className="rounded-xl bg-white border border-gray-200 p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5">
                    {r.type}
                  </span>
                  <span className="font-medium text-sm truncate">{r.title}</span>
                </div>
                <p className="text-sm text-gray-600 mt-2 break-all">{r.snippet}</p>
                <p className="text-xs text-gray-400 mt-2">出处：{r.source}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
