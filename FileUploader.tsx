"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteFile } from "@/app/actions";
import type { FileItem } from "@/lib/types";

const MAX_SIZE = 50 * 1024 * 1024; // 50MB，与 Supabase 免费版一致

export default function FileUploader({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    setError("");
    setDone("");
    setUploading(true);

    let okCount = 0;
    const failures: string[] = [];

    for (const file of Array.from(list)) {
      if (file.size > MAX_SIZE) {
        failures.push(`${file.name}（超过 50MB）`);
        continue;
      }
      setProgress(`正在上传 ${file.name}…`);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("workspaceId", workspaceId);
      try {
        const res = await fetch("/api/files/upload", { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok || json.error) {
          failures.push(`${file.name}（${json.error ?? "上传失败"}）`);
        } else {
          okCount++;
        }
      } catch {
        failures.push(`${file.name}（网络错误）`);
      }
    }

    setUploading(false);
    setProgress("");
    if (failures.length > 0) {
      setError("以下文件上传失败：" + failures.join("、"));
    } else {
      setDone(`成功上传 ${okCount} 个文件。`);
    }
    e.target.value = "";
    router.refresh();
  }

  return (
    <div className="rounded-xl bg-white border border-gray-200 p-5">
      <label className="block">
        <span className="block text-sm font-medium mb-2">上传文件（可多选）</span>
        <input
          type="file"
          multiple
          onChange={handleFiles}
          disabled={uploading}
          className="block w-full text-sm text-gray-500 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:px-4 file:py-2 file:text-sm file:cursor-pointer disabled:opacity-50"
        />
      </label>
      {uploading && <p className="text-sm text-gray-500 mt-2">{progress}</p>}
      {done && <p className="text-sm text-emerald-700 mt-2">{done}</p>}
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
      <p className="text-xs text-gray-400 mt-2">单个文件不超过 50MB。</p>
    </div>
  );
}

export function FileList({ files }: { files: FileItem[] }) {
  const router = useRouter();
  const [error, setError] = useState("");

  if (files.length === 0) {
    return <p className="text-sm text-gray-400">没有找到文件。</p>;
  }

  function formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1024 / 1024).toFixed(1) + " MB";
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {files.map((f) => (
        <div
          key={f.id}
          className="flex items-center gap-3 rounded-xl bg-white border border-gray-200 p-4"
        >
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{f.name}</div>
            <div className="text-xs text-gray-400 mt-0.5">
              {formatSize(f.size_bytes)} · {new Date(f.created_at).toLocaleString("zh-CN")}
              {f.parse_status === "failed" && f.parse_error
                ? " · " + f.parse_error
                : ""}
            </div>
          </div>
          <ParseBadge status={f.parse_status} />
          <a
            href={`/api/files/download?id=${f.id}`}
            className="text-sm text-blue-600 hover:underline shrink-0"
          >
            下载
          </a>
          <button
            onClick={() => {
              if (!confirm(`确定删除「${f.name}」吗？`)) return;
              deleteFile(f.id).then((res) => {
                if (res?.error) setError(res.error);
                router.refresh();
              });
            }}
            className="text-sm text-red-500 hover:underline shrink-0"
          >
            删除
          </button>
        </div>
      ))}
    </div>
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
  return <span className={`text-xs px-2 py-0.5 rounded shrink-0 ${cls}`}>{text}</span>;
}
