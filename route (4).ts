import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { assertWorkspaceOwner, writeAudit } from "@/lib/workspace";
import { chunkText, isParseableFile } from "@/lib/parser";

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const workspaceId = String(formData.get("workspaceId") ?? "");
    if (!file) {
      return NextResponse.json({ error: "没有收到文件" }, { status: 400 });
    }
    if (!workspaceId) {
      return NextResponse.json({ error: "缺少工作空间" }, { status: 400 });
    }
    await assertWorkspaceOwner(workspaceId);

    const buf = Buffer.from(await file.arrayBuffer());
    const path = `${user.id}/${workspaceId}/${Date.now()}-${file.name}`;

    const { error: upErr } = await supabase.storage
      .from("files")
      .upload(path, buf, { contentType: file.type || "application/octet-stream" });
    if (upErr) {
      return NextResponse.json({ error: "存储失败：" + upErr.message }, { status: 500 });
    }

    const parseable = isParseableFile(file.name, file.type);
    let parseStatus = "unsupported";
    let parseError: string | null = null;

    if (parseable) {
      try {
        const text = buf.toString("utf-8");
        const chunks = chunkText(text);
        if (chunks.length === 0) {
          parseStatus = "failed";
          parseError = "文件内容为空";
        } else {
          const { data: fileRow, error: dbErr } = await supabase
            .from("files")
            .insert({
              user_id: user.id,
              workspace_id: workspaceId,
              name: file.name,
              mime_type: file.type || "application/octet-stream",
              size_bytes: file.size,
              storage_path: path,
              parse_status: "parsed",
            })
            .select("id")
            .single();
          if (dbErr) throw dbErr;

          const rows = chunks.map((content, i) => ({
            file_id: fileRow.id,
            workspace_id: workspaceId,
            user_id: user.id,
            chunk_index: i,
            content,
            location: `第 ${i + 1} 段`,
          }));
          const { error: chunkErr } = await supabase.from("file_chunks").insert(rows);
          if (chunkErr) throw chunkErr;
          parseStatus = "parsed";
          await writeAudit(supabase, user.id, "upload_file", "file", fileRow.id, {
            name: file.name,
            chunks: chunks.length,
          });
          return NextResponse.json({ ok: true, id: fileRow.id });
        }
      } catch (e) {
        parseStatus = "failed";
        parseError = (e as Error).message;
      }
    }

    // 不可解析或解析失败：仅保存文件本体
    const { data: fileRow, error: dbErr } = await supabase
      .from("files")
      .insert({
        user_id: user.id,
        workspace_id: workspaceId,
        name: file.name,
        mime_type: file.type || "application/octet-stream",
        size_bytes: file.size,
        storage_path: path,
        parse_status: parseStatus,
        parse_error: parseError,
      })
      .select("id")
      .single();
    if (dbErr) {
      return NextResponse.json({ error: "保存记录失败：" + dbErr.message }, { status: 500 });
    }
    await writeAudit(supabase, user.id, "upload_file", "file", fileRow.id, {
      name: file.name,
      parse_status: parseStatus,
    });
    return NextResponse.json({ ok: true, id: fileRow.id });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
