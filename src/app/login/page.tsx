'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { auth } from '@/lib/firebase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        alert('Verifique seu e-mail antes de acessar o painel.');
        return;
      }
      router.push('/dashboard');
    } catch (err: any) {
      alert(err.message || 'Credenciais inválidas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 flex items-center justify-center p-4">
      <div className="editorial-sheet w-full max-w-sm rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#242934] pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Indagas Ltda.</span>
            <h1 className="text-xl font-serif font-bold text-white mt-0.5">Entrar no Portal</h1>
          </div>
          <Link href="/" className="btn-editorial-secondary">
            ← Vitrine
          </Link>
        </div>

        <form onSubmit={handleLogin} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">E-mail</label>
            <input
              type="email"
              required
              placeholder="nome@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-editorial"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">Senha</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-editorial"
            />
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-amber-500"
              />
              Manter conectado
            </label>
          </div>

          <button type="submit" disabled={loading} className="btn-editorial-primary w-full py-2.5">
            {loading ? 'Autenticando...' : 'Entrar'}
          </button>
        </form>

        <div className="pt-3 border-t border-[#242934] flex items-center justify-between text-xs text-gray-400">
          <span>Não possui conta?</span>
          <Link href="/cadastro" className="text-amber-400 font-semibold hover:underline">
            Criar cadastro
          </Link>
        </div>
      </div>
    </div>
  );
}