'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';
import { createReport, moderateAction } from '@/app/actions/system';
import { IndagasChat } from '@/components/chat/IndagasChat';

interface DashboardTabsProps {
  initialTab?: 'members' | 'settings' | 'mod';
  currentUser: any;
  members: any[];
  reports: any[];
  onUpdateProfile: (data: any) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

async function uploadImageToCloudinary(file: File) {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error('Configure NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME e NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET no .env.local');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Erro ao enviar imagem para o Cloudinary');
  return data.secure_url as string;
}

export function DashboardTabs({
  initialTab = 'members',
  currentUser,
  members,
  reports,
  onUpdateProfile,
  onDeleteAccount,
}: DashboardTabsProps) {
  const [tab, setTab] = useState<'members' | 'settings' | 'mod'>(initialTab);
  const [reason, setReason] = useState('');

  const [name, setName] = useState(currentUser.name || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl || '');
  const [heroCoverUrl, setHeroCoverUrl] = useState('');
  const [bio, setBio] = useState(currentUser.bio || '');
  const [birthDate, setBirthDate] = useState(currentUser.birthDate || '');
  const [neighborhood, setNeighborhood] = useState(currentUser.address?.neighborhood || '');
  const [city, setCity] = useState(currentUser.address?.city || '');
  const [country, setCountry] = useState(currentUser.address?.country || 'Brasil');
  const [instagram, setInstagram] = useState(currentUser.socialLinks?.instagram || '');
  const [twitter, setTwitter] = useState(currentUser.socialLinks?.twitter || '');
  const [allowMsg, setAllowMsg] = useState(currentUser.allowDirectMessages ?? true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'general'))
      .then((s) => {
        if (s.exists() && s.data().heroCoverUrl) setHeroCoverUrl(s.data().heroCoverUrl);
      })
      .catch(() => {});
  }, []);

  const handleReport = async (targetId: string, targetType: 'post' | 'comment' | 'podcast' | 'user') => {
    if (!reason.trim()) return alert('Digite o motivo da denúncia no campo acima.');
    await createReport({ targetId, targetType, reason, reportedBy: currentUser.uid });
    setReason('');
    alert('Denúncia enviada ao Moderador!');
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImageToCloudinary(file);
      setAvatarUrl(url);
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: url });
      }
      await onUpdateProfile({ avatarUrl: url });
      alert('Foto de perfil atualizada!');
    } catch (err: any) {
      alert(err.message || 'Falha ao enviar foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleHeroCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadImageToCloudinary(file);
      setHeroCoverUrl(url);
      await setDoc(doc(db, 'settings', 'general'), { heroCoverUrl: url, updatedBy: currentUser.name }, { merge: true });
      alert('Foto de capa da página de visitantes atualizada!');
    } catch (err: any) {
      alert(err.message || 'Falha ao enviar foto de capa.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: name, photoURL: avatarUrl || undefined });
      }
      await onUpdateProfile({
        name,
        avatarUrl,
        bio,
        birthDate,
        allowDirectMessages: allowMsg,
        address: { neighborhood, city, country },
        socialLinks: { instagram, twitter },
      });
      alert('Configurações do perfil atualizadas com sucesso!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border-4 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-6">
      <div className="flex flex-wrap gap-3 border-b-2 border-black pb-4">
        <button
          onClick={() => setTab('members')}
          className={`px-4 py-2 font-black uppercase text-xs border-2 border-black ${
            tab === 'members' ? 'bg-black text-white' : 'bg-gray-100 text-black'
          }`}
        >
          Membros &amp; Indagas Chat ({members.length})
        </button>
        <button
          onClick={() => setTab('settings')}
          className={`px-4 py-2 font-black uppercase text-xs border-2 border-black ${
            tab === 'settings' ? 'bg-black text-white' : 'bg-gray-100 text-black'
          }`}
        >
          Configurações Completas do Perfil
        </button>
        {currentUser.role === 'admin' && (
          <button
            onClick={() => setTab('mod')}
            className={`px-4 py-2 font-black uppercase text-xs border-2 border-black ${
              tab === 'mod' ? 'bg-red-600 text-white' : 'bg-red-100 text-red-900'
            }`}
          >
            Moderador ({reports.length})
          </button>
        )}
      </div>

      {tab === 'members' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Motivo caso precise denunciar algum membro..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full p-2.5 border-2 border-black text-xs font-bold"
            />
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {members.map((m) => (
                <div key={m.uid} className="p-3 border-2 border-black bg-gray-50 flex justify-between items-center gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {m.avatarUrl ? (
                      <img src={m.avatarUrl} alt={m.name} className="w-10 h-10 rounded-full border-2 border-black object-cover shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-full border-2 border-black bg-yellow-300 flex items-center justify-center font-black text-xs shrink-0">
                        {m.name?.[0] || 'M'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-black text-xs truncate">
                        {m.name}{' '}
                        {m.isTitoFamily && (
                          <span className="text-[10px] bg-yellow-300 px-1.5 py-0.5 border border-black">FAMÍLIA TITO</span>
                        )}
                      </p>
                      <p className="text-[11px] font-bold text-gray-700 truncate">
                        📍 {m.address?.neighborhood || 'Bairro'}, {m.address?.city || 'Cidade'} - {m.address?.country || 'Brasil'}
                      </p>
                    </div>
                  </div>
                  {m.uid !== currentUser.uid && (
                    <button
                      onClick={() => handleReport(m.uid, 'user')}
                      className="px-2.5 py-1 bg-red-600 text-white text-[10px] font-black uppercase border-2 border-black shrink-0"
                    >
                      Denunciar
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <IndagasChat
            user={{
              uid: currentUser.uid,
              name: currentUser.name,
              avatarUrl: currentUser.avatarUrl || '',
              allowDirectMessages: currentUser.allowDirectMessages ?? true,
            }}
          />
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* FOTO DE PERFIL */}
          <div className="flex flex-wrap items-center gap-4 p-3 border-2 border-black bg-zinc-50">
            {avatarUrl ? (
              <img src={avatarUrl} alt={name} className="w-16 h-16 rounded-full border-2 border-black object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-full border-2 border-black bg-yellow-300 flex items-center justify-center font-black text-xl">
                {name?.[0] || 'U'}
              </div>
            )}
            <div className="space-y-1.5">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 bg-black text-white border-2 border-black font-black text-xs uppercase"
              >
                {uploadingPhoto ? 'Enviando Foto...' : '📷 Foto de Perfil'}
              </button>
              <p className="text-[10px] font-bold text-gray-600">Aparece nos seus artigos, casts e chat.</p>
            </div>
          </div>

          {/* FOTO DE CAPA DA PÁGINA DE VISITANTES */}
          <div className="flex flex-wrap items-center gap-4 p-3 border-2 border-black bg-yellow-50">
            {heroCoverUrl ? (
              <img src={heroCoverUrl} alt="Capa do Portal" className="w-24 h-16 border-2 border-black object-cover" />
            ) : (
              <div className="w-24 h-16 border-2 border-black bg-zinc-200 flex items-center justify-center font-black text-[10px] uppercase text-center p-1">
                Sem Capa
              </div>
            )}
            <div className="space-y-1.5">
              <input ref={coverInputRef} type="file" accept="image/*" onChange={handleHeroCoverFile} className="hidden" />
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="px-3 py-2 bg-yellow-300 hover:bg-yellow-400 text-black border-2 border-black font-black text-xs uppercase"
              >
                {uploadingCover ? 'Enviando Capa...' : '🖼️ Capa da Página Inicial'}
              </button>
              <p className="text-[10px] font-bold text-gray-700">Fica atrás de INDAGAS LTDA. na home.</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase mb-1">Nome Completo</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-bold" />
          </div>
          <div>
            <label className="block text-xs font-black uppercase mb-1">Data de Nascimento</label>
            <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-bold" />
          </div>
          <div>
            <label className="block text-xs font-black uppercase mb-1">Bairro</label>
            <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-bold" />
          </div>
          <div>
            <label className="block text-xs font-black uppercase mb-1">Cidade</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-bold" />
          </div>
          <div>
            <label className="block text-xs font-black uppercase mb-1">País</label>
            <input value={country} onChange={(e) => setCountry(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-bold" />
          </div>
          <div>
            <label className="block text-xs font-black uppercase mb-1">Instagram (@usuario)</label>
            <input value={instagram} onChange={(e) => setInstagram(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-bold" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-black uppercase mb-1">X / Twitter (@usuario)</label>
            <input value={twitter} onChange={(e) => setTwitter(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-bold" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-black uppercase mb-1">Minibiografia</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full p-2 border-2 border-black text-xs font-serif" />
          </div>

          <label className="md:col-span-2 flex items-center gap-2 font-black text-xs uppercase cursor-pointer">
            <input type="checkbox" checked={allowMsg} onChange={(e) => setAllowMsg(e.target.checked)} className="w-4 h-4 border-2 border-black" />
            Permitir recebimento de mensagens diretas no Indagas Chat
          </label>

          <div className="md:col-span-2 flex flex-wrap justify-between items-center gap-3 pt-2 border-t-2 border-black">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-yellow-300 border-2 border-black font-black text-xs uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
            >
              {saving ? 'Salvando...' : 'Salvar Todas as Alterações'}
            </button>
            <div className="flex gap-2">
              <Link href="/configuracoes/mfa" className="px-4 py-2 bg-blue-100 border-2 border-black font-black text-xs uppercase">
                Ativar 2FA (TOTP)
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Excluir sua conta definitivamente?')) onDeleteAccount();
                }}
                className="px-4 py-2 bg-red-600 text-white border-2 border-black font-black text-xs uppercase"
              >
                Excluir Conta
              </button>
            </div>
          </div>
        </form>
      )}

      {tab === 'mod' && currentUser.role === 'admin' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-xs font-bold text-gray-600">Nenhuma denúncia pendente.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-3 border-2 border-black bg-red-50 flex justify-between items-center">
                <div>
                  <p className="text-xs font-black uppercase">Alvo: {r.targetType} ({r.targetId})</p>
                  <p className="text-xs font-bold">{r.reason}</p>
                </div>
                <button
                  onClick={() => {
                    const map: Record<string, 'delete_post' | 'delete_comment' | 'delete_podcast' | 'delete_user'> = {
                      post: 'delete_post',
                      comment: 'delete_comment',
                      podcast: 'delete_podcast',
                      user: 'delete_user',
                    };
                    moderateAction(map[r.targetType] || 'delete_post', r.targetId, currentUser.uid);
                  }}
                  className="px-3 py-1.5 bg-black text-white text-xs font-black uppercase border-2 border-black"
                >
                  Excluir Alvo
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}