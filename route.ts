import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const { data: file } = await supabase
    .from("files")
    .select("name, storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!file) {
    return NextResponse.json({ error: "文件不存在或无权下载" }, { status: 404 });
  }
  const { data, error } = await supabase.storage.from("files").download(file.storage_path);
  if (error || !data) {
    return NextResponse.json({ error: "读取文件失败" }, { status: 500 });
  }
  return new NextResponse(data, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    },
  });
}
