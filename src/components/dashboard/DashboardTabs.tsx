'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { createReport, moderateAction } from '@/app/actions/system';

interface DashboardTabsProps {
  currentUser: { uid: string; name: string; role: string };
  members: any[];
  reports: any[];
  onUpdateProfile: (data: any) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

export function DashboardTabs({
  currentUser,
  members,
  reports,
  onUpdateProfile,
  onDeleteAccount,
}: DashboardTabsProps) {
  const [tab, setTab] = useState<'members' | 'settings' | 'mod'>('members');
  const [allowMsg, setAllowMsg] = useState(true);
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');

  const handleReport = async (targetId: string, targetType: 'post' | 'comment' | 'podcast' | 'user') => {
    if (!reason.trim()) return alert('Digite o motivo da denúncia no campo acima.');
    await createReport({ targetId, targetType, reason, reportedBy: currentUser.uid });
    setReason('');
    alert('Denúncia enviada ao Moderador!');
  };

  return (
    <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-6">
      <div className="flex flex-wrap gap-3 border-b-2 border-black pb-4">
        <button
          onClick={() => setTab('members')}
          className={`px-4 py-2 font-extrabold uppercase text-xs rounded-xl border-2 border-black ${
            tab === 'members' ? 'bg-black text-white' : 'bg-gray-100 text-black'
          }`}
        >
          Membros ({members.length})
        </button>
        <button
          onClick={() => setTab('settings')}
          className={`px-4 py-2 font-extrabold uppercase text-xs rounded-xl border-2 border-black ${
            tab === 'settings' ? 'bg-black text-white' : 'bg-gray-100 text-black'
          }`}
        >
          Configurações
        </button>
        {currentUser.role === 'admin' && (
          <button
            onClick={() => setTab('mod')}
            className={`px-4 py-2 font-extrabold uppercase text-xs rounded-xl border-2 border-black ${
              tab === 'mod' ? 'bg-red-600 text-white' : 'bg-red-100 text-red-900'
            }`}
          >
            Moderador ({reports.length})
          </button>
        )}
      </div>

      {tab === 'members' && (
        <div className="space-y-4">
          <input
            type="text"
            placeholder="Motivo caso precise denunciar algum membro..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full p-2.5 border-2 border-black rounded-xl text-sm"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {members.map((m) => (
              <div key={m.uid} className="p-4 border-2 border-black rounded-xl bg-gray-50 flex justify-between items-center">
                <div>
                  <p className="font-extrabold text-black">
                    {m.name} {m.isTitoFamily && <span className="text-[10px] bg-yellow-300 px-2 py-0.5 border border-black rounded">FAMÍLIA TITO</span>}
                  </p>
                  <p className="text-xs text-gray-700 font-semibold">
                    📍 {m.address?.neighborhood}, {m.address?.city} - {m.address?.country}
                  </p>
                </div>
                {m.uid !== currentUser.uid && (
                  <button
                    onClick={() => handleReport(m.uid, 'user')}
                    className="px-3 py-1 bg-red-600 text-white text-xs font-extrabold rounded-lg border-2 border-black"
                  >
                    Denunciar
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-4 max-w-md">
          <label className="flex items-center gap-3 font-bold text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={allowMsg}
              onChange={(e) => {
                setAllowMsg(e.target.checked);
                onUpdateProfile({ allowDirectMessages: e.target.checked });
              }}
              className="w-5 h-5 border-2 border-black"
            />
            Permitir recebimento de mensagens no Indagas Chat
          </label>

          <div className="flex gap-2">
            <input
              type="tel"
              placeholder="Novo telefone (será criptografado)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="flex-1 p-2.5 border-2 border-black rounded-xl text-sm"
            />
            <button
              onClick={() => {
                if (phone) onUpdateProfile({ phone });
                setPhone('');
              }}
              className="px-4 py-2 bg-black text-white font-extrabold text-xs rounded-xl border-2 border-black"
            >
              Salvar
            </button>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/configuracoes/mfa"
              className="px-4 py-2 bg-blue-100 text-blue-900 font-extrabold text-xs rounded-xl border-2 border-black"
            >
              Configurar 2FA (Autenticador)
            </Link>
            <button
              onClick={() => {
                if (confirm('Tem certeza que deseja excluir definitivamente sua conta?')) onDeleteAccount();
              }}
              className="px-4 py-2 bg-red-600 text-white font-extrabold text-xs rounded-xl border-2 border-black"
            >
              Apagar Perfil
            </button>
          </div>
        </div>
      )}

      {tab === 'mod' && currentUser.role === 'admin' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm font-bold text-gray-600">Nenhuma denúncia pendente.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-4 border-2 border-black rounded-xl bg-red-50 flex justify-between items-center">
                <div>
                  <p className="text-xs font-extrabold uppercase">Alvo: {r.targetType} ({r.targetId})</p>
                  <p className="text-sm font-bold">{r.reason}</p>
                </div>
                <button
                  onClick={() => {
                    const actionMap: Record<string, 'delete_post' | 'delete_comment' | 'delete_podcast' | 'delete_user'> = {
                      post: 'delete_post',
                      comment: 'delete_comment',
                      podcast: 'delete_podcast',
                      user: 'delete_user',
                    };
                    moderateAction(actionMap[r.targetType] || 'delete_post', r.targetId, currentUser.uid);
                  }}
                  className="px-3 py-1.5 bg-black text-white text-xs font-extrabold rounded-lg border-2 border-black"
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