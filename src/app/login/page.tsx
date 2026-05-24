'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '登录失败');
      }

      router.push('/');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F0FDFA] p-4 font-sans selection:bg-[#CCFBF1]">
      <div className="w-full max-w-md bg-white/80 backdrop-blur-md rounded-2xl shadow-xl shadow-teal-900/5 border border-teal-100 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-teal-100 text-[#0D9488] text-3xl font-bold">
            🍋
          </div>
          <h1 className="text-2xl font-bold text-[#134E4A]">Lemon Prompt</h1>
          <p className="text-sm text-teal-700/80">提示词管理，清新又快捷</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#134E4A]" htmlFor="password">
              管理员密码
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入管理员密码"
              className="w-full px-4 py-3 rounded-xl border border-teal-200 outline-none text-[#134E4A] focus:border-[#0D9488] focus:ring-2 focus:ring-[#CCFBF1] transition-all bg-white"
              required
            />
          </div>

          {error && (
            <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-3 py-2 rounded-lg">
              ⚠️ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer py-3 px-4 bg-[#0D9488] hover:bg-[#14B8A6] disabled:bg-teal-200 text-white font-semibold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {loading ? '正在验证...' : '进入花园 🍋'}
          </button>
        </form>
      </div>
    </main>
  );
}
