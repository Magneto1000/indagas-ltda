'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

async function uploadAvatar(file: File) {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error('Cloudinary não configurado no ambiente.');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Falha no envio da foto.');
  return data.secure_url as string;
}

export default function RegisterPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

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

  // Regras de senha forte
  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const isStrongPassword = hasMinLen && hasUpper && hasNumber && hasSpecial;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadAvatar(file);
      setAvatarUrl(url);
    } catch (err: any) {
      alert(err.message || 'Não foi possível enviar a foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword) {
      return alert('A senha precisa cumprir todos os requisitos de segurança listados abaixo do campo.');
    }
    if (!acceptedTerms) {
      return alert('Aceite os Termos de Uso e a Política de Privacidade.');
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
      alert('Conta criada! Enviamos um link de confirmação para o seu e-mail.');
      router.push('/login');
    } catch (err: any) {
      alert(err.message || 'Erro ao criar conta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 flex items-center justify-center p-4 py-8">
      <div className="editorial-sheet w-full max-w-lg rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#242934] pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Indagas Ltda.</span>
            <h1 className="text-xl font-serif font-bold text-white mt-0.5">Cadastro de Membro</h1>
          </div>
          <Link href="/login" className="btn-editorial-secondary">
            ← Voltar ao Login
          </Link>
        </div>

        <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* FOTO DE PERFIL DO DISPOSITIVO */}
          <div className="sm:col-span-2 flex items-center gap-3.5 p-3 rounded-lg bg-[#0e1116] border border-[#242934]">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Foto de perfil" className="w-14 h-14 rounded-full border border-amber-400 object-cover shrink-0" />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#181c24] border border-[#2d3442] flex items-center justify-center text-sm font-bold text-gray-400 shrink-0">
                {name?.[0]?.toUpperCase() || 'FOTO'}
              </div>
            )}
            <div className="space-y-1">
              <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileRef.current?.click()}
                className="btn-editorial-secondary"
              >
                {uploadingPhoto ? 'Carregando foto...' : avatarUrl ? '✓ Alterar Foto' : 'Carregar Foto do Dispositivo'}
              </button>
              <p className="text-[11px] text-gray-400">JPG, PNG ou WebP. Exibida no seu perfil e publicações.</p>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-gray-400 mb-1">Nome completo *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome e sobrenome" className="input-editorial" />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">E-mail *</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@email.com" className="input-editorial" />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">Data de Nascimento *</label>
            <input type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="input-editorial" />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">Bairro *</label>
            <input required value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Ex.: Centro" className="input-editorial" />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">Cidade *</label>
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ex.: Conceição de Macabu" className="input-editorial" />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">País *</label>
            <input required value={country} onChange={(e) => setCountry(e.target.value)} className="input-editorial" />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-gray-400 mb-1">Instagram</label>
            <input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@usuario" className="input-editorial" />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-gray-400 mb-1">X / Twitter</label>
            <input value={twitter} onChange={(e) => setTwitter(e.target.value)} placeholder="@usuario" className="input-editorial" />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-gray-400 mb-1">Minibiografia</label>
            <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Breve apresentação..." className="input-editorial" />
          </div>

          {/* CAMPO SENHA + INSTRUÇÕES DE SENHA FORTE */}
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-[11px] font-medium text-gray-400">Senha de Acesso *</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Crie uma senha forte"
              className="input-editorial"
            />
            <div className="p-2.5 rounded-lg bg-[#0e1116] border border-[#242934] grid grid-cols-2 gap-1.5 text-[11px]">
              <span className={hasMinLen ? 'text-emerald-400' : 'text-gray-400'}>
                {hasMinLen ? '✓' : '•'} Mínimo de 8 caracteres
              </span>
              <span className={hasUpper ? 'text-emerald-400' : 'text-gray-400'}>
                {hasUpper ? '✓' : '•'} 1 letra maiúscula (A-Z)
              </span>
              <span className={hasNumber ? 'text-emerald-400' : 'text-gray-400'}>
                {hasNumber ? '✓' : '•'} 1 número (0-9)
              </span>
              <span className={hasSpecial ? 'text-emerald-400' : 'text-gray-400'}>
                {hasSpecial ? '✓' : '•'} 1 símbolo (!@#$%*)
              </span>
            </div>
          </div>

          <label className="sm:col-span-2 flex items-center gap-2 text-xs text-gray-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={allowDirectMessages}
              onChange={(e) => setAllowDirectMessages(e.target.checked)}
              className="accent-amber-500"
            />
            Permitir mensagens no Indagas Chat
          </label>

          <label className="sm:col-span-2 flex items-start gap-2 text-xs text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="accent-amber-500 mt-0.5"
            />
            <span>
              Concordo com os{' '}
              <Link href="/termos" target="_blank" className="text-amber-400 underline">
                Termos de Uso
              </Link>{' '}
              e a{' '}
              <Link href="/privacidade" target="_blank" className="text-amber-400 underline">
                Política de Privacidade
              </Link>
              . *
            </span>
          </label>

          <button type="submit" disabled={loading || uploadingPhoto} className="sm:col-span-2 btn-editorial-primary w-full py-2.5 mt-1">
            {loading ? 'Criando conta...' : 'Finalizar Cadastro'}
          </button>
        </form>
      </div>
    </div>
  );
}