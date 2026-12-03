'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { auth } from '@/lib/firebase/client';

export default function CadastroPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '', birthDate: '',
    photoUrl: '', bio: '', isTitoFamily: false, neighborhood: '',
    city: '', country: 'Brasil', instagram: '', linkedin: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
      await sendEmailVerification(cred.user);

      const res = await fetch('/api/auth/complete-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: cred.user.uid,
          name: form.name, email: form.email, phone: form.phone,
          birthDate: form.birthDate, bio: form.bio, isTitoFamily: form.isTitoFamily,
          neighborhood: form.neighborhood, city: form.city, country: form.country,
          photoUrl: form.photoUrl, socialLinks: { instagram: form.instagram, linkedin: form.linkedin },
          role: 'member',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao registrar');

      alert('Cadastro realizado! E-mail de verificação enviado.');
      router.push('/login');
    } catch (err: any) {
      setError(err.message || 'Erro ao cadastrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-xl w-full bg-white neo-box p-6 md:p-8 space-y-6">
        <div>
          <span className="text-[10px] font-extrabold uppercase bg-black text-white px-3 py-1.5 rounded-full">Indagas Ltda.</span>
          <h1 className="text-3xl font-extrabold text-black tracking-tight mt-3">Cadastro de Membro 🚀</h1>
        </div>
        {error && <div className="p-3 bg-red-100 border-2 border-black rounded-xl text-xs font-extrabold text-red-900">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-extrabold uppercase block mb-1">Nome Completo</label>
            <input type="text" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full p-3 border-2 border-black rounded-xl bg-gray-50 text-sm" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-extrabold uppercase block mb-1">E-mail</label>
              <input type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full p-3 border-2 border-black rounded-xl bg-gray-50 text-sm" />
            </div>
            <div>
              <label className="text-xs font-extrabold uppercase block mb-1">Senha</label>
              <input type="password" required minLength={6} value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full p-3 border-2 border-black rounded-xl bg-gray-50 text-sm" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 bg-black text-white font-extrabold rounded-xl neo-button text-sm uppercase">
            {loading ? 'Cadastrando...' : 'Concluir Cadastro ⚡'}
          </button>
        </form>
        <p className="text-xs text-center font-medium">Já tem conta? <Link href="/login" className="font-extrabold underline">Entrar</Link></p>
      </div>
    </main>
  );
}
