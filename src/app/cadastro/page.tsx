'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { auth } from '@/lib/firebase/client';

async function uploadAvatar(file: File) {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error('Cloudinary não configurado no .env.local');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Erro ao enviar foto');
  return data.secure_url as string;
}

export default function CadastroPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('Brasil');
  const [isTitoFamily, setIsTitoFamily] = useState(false);
  const [instagram, setInstagram] = useState('');
  const [twitter, setTwitter] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
    if (!strongRegex.test(password)) {
      return alert('A senha precisa ter no mínimo 8 caracteres, com letra maiúscula, minúscula, número e símbolo.');
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name, photoURL: avatarUrl || undefined });
      await sendEmailVerification(cred.user);

      const res = await fetch('/api/auth/complete-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: cred.user.uid,
          email,
          name,
          phone,
          birthDate,
          avatarUrl,
          bio,
          isTitoFamily,
          address: { neighborhood, city, country },
          socialLinks: { instagram, twitter },
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao concluir cadastro no servidor.');
      }

      alert('Cadastro criado! Verifique seu e-mail para ativar a conta e depois faça login.');
      router.push('/login');
    } catch (err: any) {
      alert(err.message || 'Erro ao cadastrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-100 text-black py-8 px-4 flex justify-center">
      <div className="bg-white border-4 border-black rounded-2xl p-6 max-w-2xl w-full shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-5">
        <div className="flex justify-between items-center border-b-2 border-black pb-3">
          <h1 className="text-2xl font-black uppercase">CADASTRO DE MEMBRO</h1>
          <Link href="/" className="text-xs font-extrabold underline">Voltar</Link>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-black uppercase mb-1">Nome Completo *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">E-mail *</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">Senha Forte *</label>
            <input type="password" required placeholder="Min. 8 chars, Aa1@" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">Telefone (Criptografado) *</label>
            <input type="tel" required placeholder="(22) 99999-9999" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">Data de Nascimento *</label>
            <input type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-black uppercase mb-1">Foto de Perfil (Cloudinary)</label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setUploading(true);
                  try {
                    setAvatarUrl(await uploadAvatar(f));
                  } catch (err: any) {
                    alert(err.message);
                  } finally {
                    setUploading(false);
                  }
                }}
                className="text-xs font-bold"
              />
              {uploading && <span className="text-xs font-black">Enviando foto...</span>}
              {avatarUrl && <img src={avatarUrl} alt="Avatar" className="w-12 h-12 rounded-full border-2 border-black object-cover" />}
            </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">Bairro *</label>
            <input required value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">Cidade *</label>
            <input required value={city} onChange={(e) => setCity(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">País *</label>
            <input required value={country} onChange={(e) => setCountry(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">Instagram (@usuario)</label>
            <input value={instagram} onChange={(e) => setInstagram(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-black uppercase mb-1">X / Twitter (@usuario)</label>
            <input value={twitter} onChange={(e) => setTwitter(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-bold" />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-black uppercase mb-1">Minibiografia *</label>
            <textarea required rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full p-2.5 border-2 border-black text-xs font-serif" />
          </div>

          <label className="md:col-span-2 flex items-center gap-2 text-xs font-black uppercase cursor-pointer">
            <input type="checkbox" checked={isTitoFamily} onChange={(e) => setIsTitoFamily(e.target.checked)} className="w-4 h-4 border-2 border-black" />
            Sou membro da Família Tito
          </label>

          <button
            type="submit"
            disabled={loading || uploading}
            className="md:col-span-2 py-3 bg-yellow-300 hover:bg-yellow-400 border-2 border-black font-black text-sm uppercase shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
          >
            {loading ? 'Criando Conta...' : 'Concluir Cadastro'}
          </button>
        </form>
      </div>
    </div>
  );
}