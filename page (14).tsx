import { requireUser } from "@/lib/workspace";

export default async function SettingsPage() {
  let email = "";
  let error = "";
  try {
    const { user } = await requireUser();
    email = user.email ?? "";
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">设置</h1>
      {error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-white border border-gray-200 p-5">
            <h2 className="font-medium mb-2">账号</h2>
            <p className="text-sm text-gray-600">{email}</p>
          </div>
          <div className="rounded-xl bg-white border border-gray-200 p-5">
            <h2 className="font-medium mb-2">数据导出</h2>
            <p className="text-sm text-gray-600 mb-3">
              将个人知识库全部条目导出为 JSON 文件备份。
            </p>
            <a
              href="/api/knowledge/export"
              className="inline-block rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm hover:bg-emerald-700"
            >
              导出知识库
            </a>
          </div>
          <div className="rounded-xl bg-gray-100 p-5 text-sm text-gray-500">
            AI 模型配置将在 V1.5 版本开放，届时可在此绑定自己的 API Key。
          </div>
        </div>
      )}
    </div>
  );
}
