import { requireUser, ensureCurrentWorkspace } from "@/lib/workspace";
import { createClient } from "@/lib/supabase/server";
import FileUploader, { FileList } from "@/components/FileUploader";

export default async function FilesPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  try {
    const { supabase, user } = await requireUser();
    const { workspaceId } = await ensureCurrentWorkspace();

    if (!workspaceId) {
      return <p className="text-gray-500">请先在左侧创建并选择一个工作空间。</p>;
    }

    const q = (searchParams.q ?? "").trim();
    let query = supabase
      .from("files")
      .select("id, name, mime_type, size_bytes, parse_status, parse_error, created_at")
      .eq("workspace_id", workspaceId)
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (q) query = query.ilike("name", `%${q}%`);
    const { data: files, error } = await query;

    return (
      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold mb-1">文件中心</h1>
        <p className="text-sm text-gray-500 mb-6">
          支持 TXT / Markdown / CSV / JSON 自动解析入库；PDF / Word / Excel
          可上传保存，解析功能在后续版本开放。
        </p>

        <FileUploader workspaceId={workspaceId} />

        <div className="mt-6">
          <form className="flex gap-2 mb-4">
            <input
              name="q"
              defaultValue={q}
              placeholder="按文件名搜索…"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <button className="rounded-lg bg-gray-800 text-white px-4 py-2 text-sm">
              搜索
            </button>
          </form>
          {error ? (
            <p className="text-red-600 text-sm">读取文件失败：{error.message}</p>
          ) : (
            <FileList files={(files ?? []) as never} />
          )}
        </div>
      </div>
    );
  } catch (e) {
    return <p className="text-gray-500">{(e as Error).message}</p>;
  }
}
