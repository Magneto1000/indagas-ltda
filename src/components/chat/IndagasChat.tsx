'use client';

import { useEffect, useState } from 'react';
import { ref, onValue, set, remove, onDisconnect, push } from 'firebase/database';
import { rtdb } from '@/lib/firebase/client';
import DOMPurify from 'isomorphic-dompurify';

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  createdAt: number;
}

interface ChatUser {
  uid: string;
  name: string;
  avatarUrl: string;
}

export function IndagasChat({ user }: { user: { uid: string; name: string; avatarUrl?: string; allowDirectMessages?: boolean } }) {
  const [onlineUsers, setOnlineUsers] = useState<ChatUser[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');

  useEffect(() => {
    if (!user || user.allowDirectMessages === false) return;
    const myPresenceRef = ref(rtdb, `presence/chat/${user.uid}`);
    const presenceRoomRef = ref(rtdb, 'presence/chat');
    set(myPresenceRef, { name: user.name, avatarUrl: user.avatarUrl || '', onlineAt: Date.now() });
    onDisconnect(myPresenceRef).remove();
    const unsubPresence = onValue(presenceRoomRef, (snapshot) => {
      const val = snapshot.val();
      setOnlineUsers(val ? Object.keys(val).map((uid) => ({ uid, ...val[uid] })) : []);
    });
    const messagesRef = ref(rtdb, 'chat_messages');
    const unsubMessages = onValue(messagesRef, (snapshot) => {
      const val = snapshot.val();
      if (val) {
        const msgList: ChatMessage[] = Object.keys(val).map((id) => ({ id, ...val[id] }));
        msgList.sort((a, b) => a.createdAt - b.createdAt);
        setMessages(msgList.slice(-50));
      } else {
        setMessages([]);
      }
    });
    return () => {
      remove(myPresenceRef);
      unsubPresence();
      unsubMessages();
    };
  }, [user]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !user) return;
    const cleanText = DOMPurify.sanitize(inputText.trim());
    push(ref(rtdb, 'chat_messages'), {
      senderId: user.uid,
      senderName: user.name,
      senderAvatar: user.avatarUrl || '',
      text: cleanText,
      createdAt: Date.now(),
    });
    setInputText('');
  };

  if (user.allowDirectMessages === false) {
    return (
      <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-center">
        <h3 className="text-lg font-extrabold text-black mb-2">Chat Desativado</h3>
        <p className="text-sm font-bold text-gray-700">Você desativou a participação no chat nas suas configurações.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] h-fit">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-black mb-4 flex items-center gap-2">
          <span className="w-3 h-3 bg-green-500 rounded-full inline-block border border-black animate-pulse"></span>
          Online ({onlineUsers.length})
        </h3>
        <div className="space-y-3 max-h-[300px] overflow-y-auto">
          {onlineUsers.map((u) => (
            <div key={u.uid} className="flex items-center gap-3 p-2 bg-gray-50 border-2 border-black rounded-xl">
              <img src={u.avatarUrl || 'https://via.placeholder.com/150'} alt={u.name} className="w-8 h-8 rounded-full border border-black object-cover" />
              <span className="text-xs font-extrabold text-black truncate">{u.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-3 bg-white border-2 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col h-[500px]">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-black mb-4 border-b-2 border-black pb-2">
          Indagas Chat Comunitário
        </h3>
        <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4">
          {messages.length === 0 ? (
            <p className="text-xs font-bold text-gray-500 text-center py-10">Nenhuma mensagem ainda.</p>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderId === user.uid;
              return (
                <div key={msg.id} className={`flex items-start gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                  <img src={msg.senderAvatar || 'https://via.placeholder.com/150'} alt={msg.senderName} className="w-8 h-8 rounded-full border-2 border-black object-cover" />
                  <div className={`max-w-[70%] p-3 border-2 border-black rounded-2xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${isMe ? 'bg-blue-50 text-blue-900' : 'bg-gray-50 text-black'}`}>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider mb-1 text-gray-600">{msg.senderName}</div>
                    <p className="text-xs font-bold leading-relaxed" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(msg.text) }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
        <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t-2 border-black">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Digite sua mensagem..."
            className="flex-1 px-4 py-2 bg-gray-50 border-2 border-black rounded-xl text-xs font-bold text-black focus:outline-none"
          />
          <button type="submit" className="px-6 py-2 bg-black text-white text-xs font-extrabold uppercase tracking-wider rounded-xl border-2 border-black hover:translate-y-1 transition">
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
}
