'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { updateProfile } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';
import { createReport, moderateAction } from '@/app/actions/system';
import { IndagasChat } from '@/components/chat/IndagasChat';

interface DashboardTabsProps {
  initialTab?: 'members' | 'settings' | 'admin';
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
  const [tab, setTab] = useState<'members' | 'settings' | 'admin'>(initialTab);
  const [reason, setReason] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Perfil & Capa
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

  // Listas globais para o Painel Admin
  const [allPosts, setAllPosts] = useState<any[]>([]);
  const [allPodcasts, setAllPodcasts] = useState<any[]>([]);
  const [allRecs, setAllRecs] = useState<any[]>([]);
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [allMembers, setAllMembers] = useState<any[]>(members);
  const [adminFilter, setAdminFilter] = useState<'posts' | 'podcasts' | 'recs' | 'events' | 'users' | 'reports'>('posts');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'general'))
      .then((s) => {
        if (s.exists() && s.data().heroCoverUrl) setHeroCoverUrl(s.data().heroCoverUrl);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (currentUser.role !== 'admin') return;
    getDocs(collection(db, 'posts')).then((s) => setAllPosts(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
    getDocs(collection(db, 'podcasts')).then((s) => setAllPodcasts(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
    getDocs(collection(db, 'recommendations')).then((s) => setAllRecs(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
    getDocs(collection(db, 'events')).then((s) => setAllEvents(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, [currentUser.role]);

  const handleAdminDelete = async (
    colName: 'posts' | 'podcasts' | 'recommendations' | 'events' | 'users',
    docId: string,
    label: string
  ) => {
    if (!confirm(`Excluir definitivamente "${label}"? Esta ação não pode ser desfeita.`)) return;
    await deleteDoc(doc(db, colName, docId));
    if (colName === 'posts') setAllPosts((prev) => prev.filter((x) => x.id !== docId));
    if (colName === 'podcasts') setAllPodcasts((prev) => prev.filter((x) => x.id !== docId));
    if (colName === 'recommendations') setAllRecs((prev) => prev.filter((x) => x.id !== docId));
    if (colName === 'events') setAllEvents((prev) => prev.filter((x) => x.id !== docId));
    if (colName === 'users') setAllMembers((prev) => prev.filter((x) => x.uid !== docId));
  };

  const handleReport = async (targetId: string, targetType: 'post' | 'comment' | 'podcast' | 'user') => {
    if (!reason.trim()) return alert('Digite o motivo da denúncia no campo acima.');
    await createReport({ targetId, targetType, reason, reportedBy: currentUser.uid });
    setReason('');
    alert('Denúncia enviada ao Admin!');
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImageToCloudinary(file);
      setAvatarUrl(url);
      if (auth.currentUser) await updateProfile(auth.currentUser, { photoURL: url });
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
      alert('Foto de capa da página inicial atualizada!');
    } catch (err: any) {
      alert(err.message || 'Falha ao enviar capa.');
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
      alert('Configurações atualizadas com sucesso!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="studio-panel rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        <button
          onClick={() => setTab('members')}
          className={tab === 'members' ? 'btn-studio-primary' : 'btn-studio-ghost'}
        >
          Membros &amp; Chat ({members.length})
        </button>
        <button
          onClick={() => setTab('settings')}
          className={tab === 'settings' ? 'btn-studio-primary' : 'btn-studio-ghost'}
        >
          Configurações &amp; Capa
        </button>
        {currentUser.role === 'admin' && (
          <button
            onClick={() => setTab('admin')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
              tab === 'admin'
                ? 'bg-violet-600 text-white border-violet-400 shadow-[0_0_15px_rgba(139,92,246,0.4)]'
                : 'bg-violet-500/15 text-violet-300 border-violet-400/30 hover:bg-violet-500/25'
            }`}
          >
            🛡️ Administração Geral
          </button>
        )}
      </div>

      {/* ABA MEMBROS & CHAT */}
      {tab === 'members' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Motivo caso precise denunciar algum membro..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-studio"
            />
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {members.map((m) => (
                <div key={m.uid} className="p-3 rounded-xl border border-white/10 bg-white/5 flex justify-between items-center gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {m.avatarUrl ? (
                      <img src={m.avatarUrl} alt={m.name} className="w-9 h-9 rounded-full border border-white/20 object-cover shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center font-bold text-xs shrink-0">
                        {m.name?.[0] || 'M'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-white truncate">
                        {m.name}{' '}
                        {m.isTitoFamily && (
                          <span className="text-[10px] bg-[#00d4ff]/15 text-[#00d4ff] px-1.5 py-0.5 rounded border border-[#00d4ff]/30">
                            Família Tito
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        📍 {m.address?.neighborhood || 'Bairro'}, {m.address?.city || 'Cidade'}
                      </p>
                    </div>
                  </div>
                  {m.uid !== currentUser.uid && (
                    <button onClick={() => handleReport(m.uid, 'user')} className="btn-studio-danger shrink-0">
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

      {/* ABA CONFIGURAÇÕES */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-white/10 bg-white/5">
            {avatarUrl ? (
              <img src={avatarUrl} alt={name} className="w-14 h-14 rounded-full border border-[#00d4ff]/50 object-cover shrink-0" />
            ) : (
              <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center font-bold text-lg shrink-0">
                {name?.[0] || 'U'}
              </div>
            )}
            <div className="space-y-1">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />
              <button type="button" disabled={uploadingPhoto} onClick={() => fileInputRef.current?.click()} className="btn-studio-primary">
                {uploadingPhoto ? 'Enviando...' : '📷 Foto de Perfil'}
              </button>
              <p className="text-[11px] text-slate-400">Visível nos posts, casts e chat.</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-white/10 bg-white/5">
            {heroCoverUrl ? (
              <img src={heroCoverUrl} alt="Capa do Portal" className="w-20 h-14 rounded-lg border border-white/20 object-cover shrink-0" />
            ) : (
              <div className="w-20 h-14 rounded-lg bg-slate-800 flex items-center justify-center text-[10px] text-slate-400 shrink-0">
                Sem Capa
              </div>
            )}
            <div className="space-y-1">
              <input ref={coverInputRef} type="file" accept="image/*" onChange={handleHeroCoverFile} className="hidden" />
              <button type="button" disabled={uploadingCover} onClick={() => coverInputRef.current?.click()} className="btn-studio-ghost">
                {uploadingCover ? 'Enviando...' : '🖼️ Capa da Página Inicial'}
              </button>
              <p className="text-[11px] text-slate-400">Fundo principal da vitrine.</p>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Nome Completo</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Data de Nascimento</label>
            <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Bairro</label>
            <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Cidade</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Instagram</label>
            <input value={instagram} onChange={(e) => setInstagram(e.target.value)} className="input-studio" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">X / Twitter</label>
            <input value={twitter} onChange={(e) => setTwitter(e.target.value)} className="input-studio" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Minibiografia</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="input-studio" />
          </div>

          <label className="md:col-span-2 flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input type="checkbox" checked={allowMsg} onChange={(e) => setAllowMsg(e.target.checked)} className="accent-[#00d4ff]" />
            Permitir recebimento de mensagens diretas no Indagas Chat
          </label>

          <div className="md:col-span-2 flex flex-wrap justify-between items-center gap-3 pt-3 border-t border-white/10">
            <button type="submit" disabled={saving} className="btn-studio-primary">
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
            <div className="flex gap-2">
              <Link href="/configuracoes/mfa" className="btn-studio-ghost">
                Ativar 2FA
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Excluir sua conta definitivamente?')) onDeleteAccount();
                }}
                className="btn-studio-danger"
              >
                Excluir Conta
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ABA ADMIN GERAL: CONTROLE E EXCLUSÃO DE QUALQUER CONTEÚDO DE QUALQUER USUÁRIO */}
      {tab === 'admin' && currentUser.role === 'admin' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'posts', label: `Artigos & Notícias (${allPosts.length})` },
              { id: 'podcasts', label: `Indagas Casts (${allPodcasts.length})` },
              { id: 'recs', label: `Sugestões (${allRecs.length})` },
              { id: 'events', label: `Eventos (${allEvents.length})` },
              { id: 'users', label: `Usuários (${allMembers.length})` },
              { id: 'reports', label: `Denúncias (${reports.length})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setAdminFilter(f.id as any)}
                className={adminFilter === f.id ? 'btn-studio-primary text-[11px] py-1 px-2.5' : 'btn-studio-ghost text-[11px] py-1 px-2.5'}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
            {adminFilter === 'posts' &&
              allPosts.map((p) => (
                <div key={p.id} className="p-3 rounded-xl border border-white/10 bg-white/5 flex justify-between items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{p.title}</p>
                    <p className="text-[11px] text-slate-400">
                      Autor: {p.authorName || 'Desconhecido'} • {p.type === 'news' ? 'Notícia' : 'Artigo'}
                    </p>
                  </div>
                  <button onClick={() => handleAdminDelete('posts', p.id, p.title)} className="btn-studio-danger shrink-0">
                    Excluir
                  </button>
                </div>
              ))}

            {adminFilter === 'podcasts' &&
              allPodcasts.map((pod) => (
                <div key={pod.id} className="p-3 rounded-xl border border-white/10 bg-white/5 flex justify-between items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{pod.title}</p>
                    <p className="text-[11px] text-slate-400">Status: {pod.status}</p>
                  </div>
                  <button onClick={() => handleAdminDelete('podcasts', pod.id, pod.title)} className="btn-studio-danger shrink-0">
                    Excluir
                  </button>
                </div>
              ))}

            {adminFilter === 'recs' &&
              allRecs.map((r) => (
                <div key={r.id} className="p-3 rounded-xl border border-white/10 bg-white/5 flex justify-between items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{r.title}</p>
                    <p className="text-[11px] text-slate-400">Indicado por: {r.recommendedBy || 'Membro'}</p>
                  </div>
                  <button onClick={() => handleAdminDelete('recommendations', r.id, r.title)} className="btn-studio-danger shrink-0">
                    Excluir
                  </button>
                </div>
              ))}

            {adminFilter === 'events' &&
              allEvents.map((ev) => (
                <div key={ev.id} className="p-3 rounded-xl border border-white/10 bg-white/5 flex justify-between items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{ev.title}</p>
                    <p className="text-[11px] text-slate-400">Criador: {ev.authorName || 'Membro'}</p>
                  </div>
                  <button onClick={() => handleAdminDelete('events', ev.id, ev.title)} className="btn-studio-danger shrink-0">
                    Excluir
                  </button>
                </div>
              ))}

            {adminFilter === 'users' &&
              allMembers.map((u) => (
                <div key={u.uid} className="p-3 rounded-xl border border-white/10 bg-white/5 flex justify-between items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {u.name} <span className="text-[10px] text-violet-300">({u.role || 'member'})</span>
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                  </div>
                  {u.uid !== currentUser.uid && (
                    <button onClick={() => handleAdminDelete('users', u.uid, u.name)} className="btn-studio-danger shrink-0">
                      Remover Usuário
                    </button>
                  )}
                </div>
              ))}

            {adminFilter === 'reports' &&
              (reports.length === 0 ? (
                <p className="text-xs text-slate-400">Nenhuma denúncia registrada.</p>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 flex justify-between items-center gap-3">
                    <div>
                      <p className="text-xs font-semibold text-red-200 uppercase">Alvo: {r.targetType}</p>
                      <p className="text-xs text-slate-200">{r.reason}</p>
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
                      className="btn-studio-danger shrink-0"
                    >
                      Executar Exclusão
                    </button>
                  </div>
                ))
              ))}
          </div>
        </div>
      )}
    </div>
  );
}