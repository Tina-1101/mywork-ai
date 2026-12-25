"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    const supabase = createClient();

    if (mode === "register") {
      const { error } = await supabase.auth.signUp({ email, password });
      setLoading(false);
      if (error) {
        setError("注册失败：" + error.message);
        return;
      }
      setNotice("注册成功！如果开启了邮箱验证，请先去邮箱点击确认链接，再回来登录。");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) {
        setError("登录失败：" + error.message);
        return;
      }
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-emerald-700">MyWork AI</h1>
          <p className="text-sm text-gray-500 mt-1">我的个人 AI 工作平台</p>
        </div>
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-gray-200 p-6 space-y-4 shadow-sm"
        >
          <h2 className="text-lg font-semibold">
            {mode === "login" ? "登录" : "注册账号"}
          </h2>
          <label className="block text-sm">
            <span className="text-gray-600">邮箱</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              placeholder="you@example.com"
            />
          </label>
          <label className="block text-sm">
            <span className="text-gray-600">密码</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              placeholder="至少 6 位"
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {notice && <p className="text-sm text-emerald-700">{notice}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 text-white py-2.5 text-sm font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? "请稍候…" : mode === "login" ? "登录" : "注册"}
          </button>
          <p className="text-sm text-center text-gray-500">
            {mode === "login" ? (
              <>
                还没有账号？{" "}
                <Link href="/register" className="text-emerald-700 hover:underline">
                  去注册
                </Link>
              </>
            ) : (
              <>
                已有账号？{" "}
                <Link href="/login" className="text-emerald-700 hover:underline">
                  去登录
                </Link>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
