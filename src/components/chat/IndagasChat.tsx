'use client';

import React, { useEffect, useRef, useState } from 'react';
import { addDoc, collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';

interface IndagasChatProps {
  user: {
    uid: string;
    name: string;
    avatarUrl?: string;
    allowDirectMessages?: boolean;
  };
}

export function IndagasChat({ user }: IndagasChatProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(collection(db, 'chat_messages'), orderBy('createdAt', 'asc'), limit(80));
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    });
    return () => unsub();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await addDoc(collection(db, 'chat_messages'), {
        senderId: user.uid,
        senderName: user.name || 'Membro',
        senderAvatar: user.avatarUrl || '',
        text: text.trim(),
        createdAt: new Date().toISOString(),
      });
      setText('');
    } catch (err: any) {
      alert(err.message || 'Erro ao enviar mensagem.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#080b14] p-3.5 flex flex-col h-96 justify-between">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#00d4ff]">💬 Indagas Chat Geral</span>
        <span className="text-[10px] text-slate-400">Tempo real</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 my-2.5 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 text-center mt-10">Nenhuma mensagem ainda. Diga olá!</p>
        ) : (
          messages.map((m) => {
            const isMine = m.senderId === user.uid;
            return (
              <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] text-slate-400 mb-0.5 px-1">{m.senderName}</span>
                <div
                  className={`max-w-[82%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                    isMine
                      ? 'bg-[#00d4ff] text-slate-950 font-medium'
                      : 'bg-white/10 text-slate-100 border border-white/10'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2 pt-2 border-t border-white/10">
        <input
          type="text"
          placeholder="Digite sua mensagem..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="input-studio flex-1"
        />
        <button type="submit" disabled={sending} className="btn-studio-primary shrink-0">
          Enviar
        </button>
      </form>
    </div>
  );
}