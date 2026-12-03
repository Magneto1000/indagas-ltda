'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/client';
import { doc, getDoc } from 'firebase/firestore';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Definir persistência (Local vs Session)
      const persistence = rememberMe ? browserLocalPersistence : browserSessionPersistence;
      await setPersistence(auth, persistence);

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Verificar se e-mail foi verificado (exceto se for bypass em ambiente de teste, mas a regra do spec exige)
      if (!user.emailVerified) {
        setError('Seu e-mail ainda não foi verificado. Por favor, verifique sua caixa de entrada.');
        setLoading(false);
        return;
      }

      // Verificar se o documento do usuário existe no Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        setError('Perfil de usuário não encontrado no sistema. Complete seu cadastro.');
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'E-mail ou senha incorretos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white neo-box p-6 md:p-8 space-y-6">
        <div>
          <span className="text-[10px] md:text-xs font-extrabold uppercase bg-black text-white px-3 py-1.5 rounded-full">
            Indagas Ltda. • Acesso
          </span>
          <h1 className="text-3xl font-extrabold text-black tracking-tight mt-3">
            Entrar na Plataforma ⚡
          </h1>
          <p className="text-xs text-gray-700 font-medium mt-1">
            Digite suas credenciais para acessar a área de membros.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-100 border-2 border-black rounded-xl text-xs font-extrabold text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-extrabold uppercase text-black block mb-1">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border-2 border-black rounded-xl font-medium text-sm bg-gray-50 focus:bg-white"
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label className="text-xs font-extrabold uppercase text-black block mb-1">Senha</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border-2 border-black rounded-xl font-medium text-sm bg-gray-50 focus:bg-white"
              placeholder="••••••••"
            />
          </div>

          <div className="flex items-center gap-3 p-3 bg-gray-100 border-2 border-black rounded-xl">
            <input
              type="checkbox"
              id="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-5 h-5 border-2 border-black rounded"
            />
            <label htmlFor="rememberMe" className="text-xs font-extrabold text-black cursor-pointer">
              Manter-me conectado (Sessão persistente)
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-black text-white font-extrabold rounded-xl neo-button text-sm uppercase tracking-wider mt-2 disabled:opacity-50"
          >
            {loading ? 'Entrando...' : 'Entrar Agora 🚀'}
          </button>
        </form>

        <div className="text-center pt-2 border-t-2 border-black space-y-2">
          <p className="text-xs font-medium text-gray-700">
            Não tem uma conta?{' '}
            <Link href="/cadastro" className="font-extrabold text-black underline">
              Cadastre-se aqui
            </Link>
          </p>
          <p className="text-xs font-medium text-gray-700">
            <Link href="/" className="font-extrabold text-black hover:underline">
              ← Voltar à página inicial
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
