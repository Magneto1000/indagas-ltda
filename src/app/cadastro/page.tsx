'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        name,
        email,
        birthDate,
        role: 'member',
        isTitoFamily: name.toLowerCase().includes('tito'),
        allowDirectMessages: true,
        address: { neighborhood, city, country: 'Brasil' },
        createdAt: new Date().toISOString(),
      });
      await sendEmailVerification(cred.user);
      alert('Cadastro realizado! Verifique seu e-mail para confirmar a conta.');
      router.push('/login');
    } catch (err: any) {
      alert(err.message || 'Erro ao cadastrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 flex items-center justify-center p-4">
      <div className="studio-panel w-full max-w-md rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#00d4ff]">Comunidade Indagas</span>
            <h1 className="text-xl font-bold text-white mt-0.5">Criar Conta</h1>
          </div>
          <Link href="/login" className="btn-studio-ghost text-xs px-2.5 py-1">
            ← Login
          </Link>
        </div>

        <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Nome completo</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">E-mail</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Nascimento</label>
            <input type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Bairro</label>
            <input required value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Ex.: Centro" className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Cidade</label>
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ex.: Macaé" className="input-studio" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Senha (mín. 6 caracteres)</label>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-studio" />
          </div>

          <button type="submit" disabled={loading} className="sm:col-span-2 btn-studio-primary w-full py-2.5 mt-1">
            {loading ? 'Criando conta...' : 'Concluir Cadastro'}
          </button>
        </form>
      </div>
    </div>
  );
}