import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export const WORKSPACE_COOKIE = "mw_current_workspace";

/** 获取当前登录用户，未登录抛出中文错误 */
export async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("请先登录");
  }
  return { supabase, user };
}

/** 读取当前选中的工作空间 ID（Cookie），没有则返回 null */
export async function getCurrentWorkspaceId(): Promise<string | null> {
  const cookieStore = cookies();
  return cookieStore.get(WORKSPACE_COOKIE)?.value ?? null;
}

/** 确保当前工作空间有效：无效时自动切到第一个可用空间 */
export async function ensureCurrentWorkspace(): Promise<{
  workspaceId: string | null;
  workspaces: { id: string; name: string; archived: boolean; description: string | null }[];
}> {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("workspaces")
    .select("id, name, archived, description")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  if (error) throw new Error("读取工作空间失败：" + error.message);

  const workspaces = data ?? [];
  const currentId = await getCurrentWorkspaceId();
  const valid = workspaces.some((w) => w.id === currentId);
  return { workspaceId: valid ? currentId! : workspaces[0]?.id ?? null, workspaces };
}

/** 校验工作空间归属当前用户，防止越权 */
export async function assertWorkspaceOwner(workspaceId: string) {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", workspaceId)
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error || !data) {
    throw new Error("工作空间不存在或无权访问");
  }
}

/** 记录审计日志（失败不影响主流程） */
export async function writeAudit(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  action: string,
  targetType?: string,
  targetId?: string,
  detail?: Record<string, unknown>
) {
  try {
    await supabase.from("audit_logs").insert({
      user_id: userId,
      action,
      target_type: targetType ?? null,
      target_id: targetId ?? null,
      detail: detail ?? null,
    });
  } catch {
    // 审计失败不阻塞业务
  }
}
