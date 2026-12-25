"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  WORKSPACE_COOKIE,
  requireUser,
  ensureCurrentWorkspace,
  assertWorkspaceOwner,
  writeAudit,
} from "@/lib/workspace";
import { chunkText, isParseableFile } from "@/lib/parser";

// ============================================================
// 工作空间
// ============================================================

export async function createWorkspace(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "请填写工作空间名称" };
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("workspaces")
    .insert({
      user_id: user.id,
      name,
      description: String(formData.get("description") ?? "") || null,
      industry: String(formData.get("industry") ?? "") || null,
      company: String(formData.get("company") ?? "") || null,
      role: String(formData.get("role") ?? "") || null,
      background: String(formData.get("background") ?? "") || null,
    })
    .select("id")
    .single();
  if (error) return { error: "创建失败：" + error.message };

  await supabase.from("workspace_members").insert({
    workspace_id: data.id,
    user_id: user.id,
    role: "owner",
  });
  await writeAudit(supabase, user.id, "create_workspace", "workspace", data.id);

  const cookieStore = cookies();
  cookieStore.set(WORKSPACE_COOKIE, data.id, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

export async function updateWorkspace(workspaceId: string, formData: FormData) {
  try {
    await assertWorkspaceOwner(workspaceId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "请填写工作空间名称" };
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("workspaces")
    .update({
      name,
      description: String(formData.get("description") ?? "") || null,
      industry: String(formData.get("industry") ?? "") || null,
      company: String(formData.get("company") ?? "") || null,
      role: String(formData.get("role") ?? "") || null,
      background: String(formData.get("background") ?? "") || null,
    })
    .eq("id", workspaceId)
    .eq("user_id", user.id);
  if (error) return { error: "保存失败：" + error.message };
  await writeAudit(supabase, user.id, "update_workspace", "workspace", workspaceId);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleArchiveWorkspace(workspaceId: string, archived: boolean) {
  try {
    await assertWorkspaceOwner(workspaceId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("workspaces")
    .update({ archived })
    .eq("id", workspaceId)
    .eq("user_id", user.id);
  if (error) return { error: "操作失败：" + error.message };
  await writeAudit(supabase, user.id, archived ? "archive_workspace" : "unarchive_workspace", "workspace", workspaceId);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 删除工作空间：软删除，需二次确认后调用 */
export async function deleteWorkspace(workspaceId: string) {
  try {
    await assertWorkspaceOwner(workspaceId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("workspaces")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", workspaceId)
    .eq("user_id", user.id);
  if (error) return { error: "删除失败：" + error.message };

  await writeAudit(supabase, user.id, "delete_workspace", "workspace", workspaceId);
  // 删除后切到剩余的第一个空间
  const cookieStore = cookies();
  const { data: rest } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(1);
  if (rest && rest.length > 0) {
    cookieStore.set(WORKSPACE_COOKIE, rest[0].id, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  } else {
    cookieStore.delete(WORKSPACE_COOKIE);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function switchWorkspace(workspaceId: string) {
  try {
    await assertWorkspaceOwner(workspaceId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const cookieStore = cookies();
  cookieStore.set(WORKSPACE_COOKIE, workspaceId, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
  return { ok: true };
}

// ============================================================
// 个人知识库
// ============================================================

export async function saveKnowledge(id: string | null, formData: FormData) {
  const { supabase, user } = await requireUser();
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "");
  const tags = String(formData.get("tags") ?? "")
    .split(/[,，\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const categoryId = String(formData.get("category_id") ?? "") || null;
  const source = String(formData.get("source") ?? "") || null;
  const { workspaceId } = await ensureCurrentWorkspace();

  if (!title) return { error: "请填写标题" };

  if (id) {
    const { error } = await supabase
      .from("personal_knowledge")
      .update({ title, content, tags, category_id: categoryId, source })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { error: "保存失败：" + error.message };
    await writeAudit(supabase, user.id, "update_knowledge", "knowledge", id);
  } else {
    const { error } = await supabase.from("personal_knowledge").insert({
      user_id: user.id,
      workspace_id: workspaceId,
      category_id: categoryId,
      title,
      content,
      tags,
      source,
    });
    if (error) return { error: "创建失败：" + error.message };
    await writeAudit(supabase, user.id, "create_knowledge", "knowledge");
  }
  revalidatePath("/knowledge");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteKnowledge(id: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("personal_knowledge")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: "删除失败：" + error.message };
  await writeAudit(supabase, user.id, "delete_knowledge", "knowledge", id);
  revalidatePath("/knowledge");
  revalidatePath("/");
  return { ok: true };
}

export async function createCategory(name: string) {
  const clean = name.trim();
  if (!clean) return { error: "请填写分类名" };
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("knowledge_categories")
    .insert({ user_id: user.id, name: clean });
  if (error) return { error: "创建失败：" + error.message };
  revalidatePath("/knowledge");
  return { ok: true };
}

// ============================================================
// 文件
// ============================================================

export async function deleteFile(id: string) {
  const { supabase, user } = await requireUser();
  const { data: file } = await supabase
    .from("files")
    .select("storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!file) return { error: "文件不存在或无权操作" };

  await supabase.storage.from("files").remove([file.storage_path]);
  const { error } = await supabase
    .from("files")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: "删除失败：" + error.message };
  await writeAudit(supabase, user.id, "delete_file", "file", id);
  revalidatePath("/files");
  revalidatePath("/");
  return { ok: true };
}

// ============================================================
// 关键词搜索（覆盖知识与文件分块，pg_trgm 中文子串匹配）
// ============================================================

export async function searchKeyword(query: string) {
  const q = query.trim();
  if (!q) return { results: [], error: null as string | null };
  if (q.length > 100) return { results: [], error: "搜索词太长了，请缩短后重试" };

  const { supabase, user } = await requireUser();
  const escaped = q.replace(/[%_,]/g, (c) => "\\" + c);

  const [knowledgeRes, chunkRes] = await Promise.all([
    supabase
      .from("personal_knowledge")
      .select("id, title, content, updated_at")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .or(`title.ilike.%${escaped}%,content.ilike.%${escaped}%`)
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase
      .from("file_chunks")
      .select("id, content, location, files(name, id)")
      .eq("user_id", user.id)
      .ilike("content", `%${escaped}%`)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  if (knowledgeRes.error) return { results: [], error: "搜索失败：" + knowledgeRes.error.message };
  if (chunkRes.error) return { results: [], error: "搜索失败：" + chunkRes.error.message };

  const results = [
    ...(knowledgeRes.data ?? []).map((k) => ({
      type: "知识" as const,
      id: k.id,
      title: k.title,
      snippet: makeSnippet(k.content, q),
      source: "个人知识库",
      updated_at: k.updated_at,
    })),
    ...(chunkRes.data ?? []).map((c) => {
      const f = c.files as { name: string; id: string } | { name: string; id: string }[] | null;
      const name = Array.isArray(f) ? f[0]?.name : f?.name;
      return {
        type: "文件" as const,
        id: c.id,
        title: name ?? "未命名文件",
        snippet: makeSnippet(c.content, q),
        source: "文件 · " + (c.location ?? "正文"),
        updated_at: "",
      };
    }),
  ];
  return { results, error: null };
}

function makeSnippet(content: string, query: string): string {
  const idx = content.toLowerCase().indexOf(query.toLowerCase());
  if (idx < 0) return content.slice(0, 80) + (content.length > 80 ? "…" : "");
  const start = Math.max(0, idx - 30);
  return (start > 0 ? "…" : "") + content.slice(start, idx + query.length + 50) + "…";
}
