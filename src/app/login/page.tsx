'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      if (!cred.user.emailVerified) {
        alert('Verifique seu e-mail antes de acessar o painel.');
        return;
      }
      router.push('/dashboard');
    } catch (err: any) {
      alert(err.message || 'Falha ao entrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 flex items-center justify-center p-4">
      <div className="studio-panel w-full max-w-sm rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#00d4ff]">Indagas Ltda.</span>
            <h1 className="text-xl font-bold text-white mt-0.5">Acessar Conta</h1>
          </div>
          <Link href="/" className="btn-studio-ghost text-xs px-2.5 py-1">
            ← Início
          </Link>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">E-mail</label>
            <input
              type="email"
              required
              placeholder="voce@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-studio"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Senha</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-studio"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-studio-primary w-full py-2.5 mt-1">
            {loading ? 'Entrando...' : 'Entrar no Portal'}
          </button>
        </form>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>Ainda não é membro?</span>
          <Link href="/cadastro" className="text-[#00d4ff] font-semibold hover:underline">
            Criar cadastro
          </Link>
        </div>
      </div>
    </div>
  );
}