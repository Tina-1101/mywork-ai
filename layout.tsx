import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { createClient } from "@/lib/supabase/server";
import { ensureCurrentWorkspace } from "@/lib/workspace";

export const metadata: Metadata = {
  title: "MyWork AI",
  description: "我的个人 AI 工作平台",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  let sidebar = null;
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { workspaceId, workspaces } = await ensureCurrentWorkspace();
      sidebar = (
        <Sidebar
          workspaces={workspaces as never}
          currentId={workspaceId}
          userEmail={user.email ?? ""}
        />
      );
    }
  } catch {
    // 未登录或环境变量未配置时，只渲染页面主体
  }

  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        {sidebar}
        <main className={sidebar ? "md:ml-60 p-4 md:p-8" : "p-4 md:p-8"}>
          {children}
        </main>
      </body>
    </html>
  );
}
