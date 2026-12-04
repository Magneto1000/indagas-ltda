'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

async function uploadAvatarToCloudinary(file: File) {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) {
    throw new Error('Configure NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME e NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.');
  }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Erro ao enviar foto.');
  return data.secure_url as string;
}

export default function RegisterPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('Brasil');

  const [instagram, setInstagram] = useState('');
  const [twitter, setTwitter] = useState('');
  const [bio, setBio] = useState('');

  const [allowDirectMessages, setAllowDirectMessages] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadAvatarToCloudinary(file);
      setAvatarUrl(url);
    } catch (err: any) {
      alert(err.message || 'Falha ao enviar foto de perfil.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      return alert('Aceite os Termos de Uso e a Política de Privacidade para continuar.');
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, {
        displayName: name.trim(),
        photoURL: avatarUrl || undefined,
      });

      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        name: name.trim(),
        email: email.trim(),
        birthDate,
        avatarUrl: avatarUrl || '',
        bio: bio.trim(),
        role: 'member',
        isTitoFamily: name.toLowerCase().includes('tito'),
        allowDirectMessages,
        acceptedTermsAt: new Date().toISOString(),
        address: {
          neighborhood: neighborhood.trim(),
          city: city.trim(),
          country: country.trim() || 'Brasil',
        },
        socialLinks: {
          instagram: instagram.trim(),
          twitter: twitter.trim(),
        },
        createdAt: new Date().toISOString(),
      });

      await sendEmailVerification(cred.user);
      alert('Cadastro realizado! Verifique seu e-mail para ativar sua conta antes de entrar.');
      router.push('/login');
    } catch (err: any) {
      alert(err.message || 'Erro ao cadastrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 flex items-center justify-center p-4 py-8">
      <div className="studio-panel w-full max-w-lg rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#00d4ff]">Comunidade Indagas</span>
            <h1 className="text-xl font-bold text-white mt-0.5">Criar Conta</h1>
          </div>
          <Link href="/login" className="btn-studio-ghost text-xs px-2.5 py-1">
            ← Login
          </Link>
        </div>

        <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* UPLOAD DA FOTO DE PERFIL */}
          <div className="sm:col-span-2 flex items-center gap-3.5 p-3 rounded-xl border border-white/10 bg-white/5">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Preview do Avatar"
                className="w-14 h-14 rounded-full border border-[#00d4ff]/60 object-cover shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center font-bold text-lg text-slate-300 shrink-0">
                {name?.[0]?.toUpperCase() || '📷'}
              </div>
            )}
            <div className="space-y-1">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="btn-studio-ghost text-xs"
              >
                {uploadingPhoto ? 'Enviando foto...' : avatarUrl ? '✓ Trocar Foto de Perfil' : '📷 Escolher Foto de Perfil'}
              </button>
              <p className="text-[11px] text-slate-400">Opcional. Aparece nos seus artigos, casts e chat.</p>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Nome completo *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome completo"
              className="input-studio"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">E-mail *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              className="input-studio"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Data de Nascimento *</label>
            <input
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="input-studio"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Bairro *</label>
            <input
              required
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Ex.: Centro"
              className="input-studio"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Cidade *</label>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex.: Conceição de Macabu"
              className="input-studio"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">País *</label>
            <input
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Brasil"
              className="input-studio"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Instagram (opcional)</label>
            <input
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@seuusuario"
              className="input-studio"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">X / Twitter (opcional)</label>
            <input
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              placeholder="@seuusuario"
              className="input-studio"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Minibiografia (opcional)</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Conte um pouco sobre você..."
              className="input-studio"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Senha (mín. 6 caracteres) *</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-studio"
            />
          </div>

          <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={allowDirectMessages}
              onChange={(e) => setAllowDirectMessages(e.target.checked)}
              className="accent-[#00d4ff]"
            />
            Permitir mensagens diretas no Indagas Chat
          </label>

          <label className="sm:col-span-2 flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="accent-[#00d4ff] mt-0.5"
            />
            <span>
              Li e concordo com os{' '}
              <Link href="/termos" target="_blank" className="text-[#00d4ff] underline">
                Termos de Uso
              </Link>{' '}
              e a{' '}
              <Link href="/privacidade" target="_blank" className="text-[#00d4ff] underline">
                Política de Privacidade
              </Link>
              . *
            </span>
          </label>

          <button
            type="submit"
            disabled={loading || uploadingPhoto}
            className="sm:col-span-2 btn-studio-primary w-full py-2.5 mt-1"
          >
            {loading ? 'Criando conta...' : 'Concluir Cadastro'}
          </button>
        </form>
      </div>
    </div>
  );
}