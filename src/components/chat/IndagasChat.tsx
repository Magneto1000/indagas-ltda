'use client';

import React, { useEffect, useRef, useState } from 'react';
import { addDoc, collection, onSnapshot } from 'firebase/firestore';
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
    const unsub = onSnapshot(
      collection(db, 'chat_messages'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a: any, b: any) => (a.createdAt || '').localeCompare(b.createdAt || ''));
        setMessages(list.slice(-80));
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      },
      (err) => {
        console.error('Erro no listener do chat:', err);
      }
    );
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
    <div className="rounded-xl border border-[#242934] bg-[#0e1116] p-3.5 flex flex-col h-96 justify-between">
      <div className="flex items-center justify-between border-b border-[#242934] pb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-400">💬 Indagas Chat</span>
        <span className="text-[10px] text-emerald-400">● Online</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 my-2.5 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-gray-500 text-center mt-10">Nenhuma mensagem ainda. Envie a primeira!</p>
        ) : (
          messages.map((m) => {
            const isMine = m.senderId === user.uid;
            return (
              <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] text-gray-400 mb-0.5 px-1">{m.senderName}</span>
                <div
                  className={`max-w-[82%] px-3 py-2 rounded-lg text-xs leading-relaxed ${
                    isMine
                      ? 'bg-amber-500 text-black font-semibold'
                      : 'bg-[#181c24] text-gray-100 border border-[#2d3442]'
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

      <form onSubmit={handleSend} className="flex gap-2 pt-2 border-t border-[#242934]">
        <input
          type="text"
          placeholder="Escreva uma mensagem..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="input-editorial flex-1"
        />
        <button type="submit" disabled={sending} className="btn-editorial-primary shrink-0">
          Enviar
        </button>
      </form>
    </div>
  );
}