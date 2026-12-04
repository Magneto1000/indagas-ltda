'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, arrayUnion, collection, doc, getDoc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

export default function EventsPage() {
  const [user, setUser] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        setUser(snap.exists() ? { uid: u.uid, ...snap.data() } : { uid: u.uid, name: u.displayName || 'Membro' });
      }
    });

    const unsubEvents = onSnapshot(query(collection(db, 'events'), orderBy('date', 'asc')), (s) =>
      setEvents(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    return () => {
      unsubAuth();
      unsubEvents();
    };
  }, []);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Faça login para agendar um evento.');
    if (!title.trim() || !date) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'events'), {
        title: title.trim(),
        date,
        location: location.trim() || 'Online / A definir',
        description: description.trim(),
        authorId: user.uid,
        authorName: user.name || 'Membro',
        attendees: [user.name || 'Membro'],
        createdAt: new Date().toISOString(),
      });
      setTitle('');
      setDate('');
      setLocation('');
      setDescription('');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPresence = async (eventId: string) => {
    if (!user) return alert('Faça login para confirmar presença.');
    await updateDoc(doc(db, 'events', eventId), {
      attendees: arrayUnion(user.name || 'Membro'),
    });
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="studio-panel rounded-2xl p-5">
          <Link href="/dashboard" className="text-xs text-[#00d4ff] hover:underline">
            ← Voltar ao Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-white mt-1">Eventos &amp; Encontros 📅</h1>
          <p className="text-xs text-slate-400">Agenda de reuniões, lives, churrascos e encontros da família e amigos.</p>
        </div>

        {user && (
          <form onSubmit={handleCreateEvent} className="studio-panel rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Nome do evento..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-studio"
            />
            <input
              required
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-studio"
            />
            <input
              placeholder="Local ou link da sala..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-studio"
            />
            <input
              placeholder="Detalhes do evento..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-studio sm:col-span-2"
            />
            <button type="submit" disabled={saving} className="btn-studio-primary">
              {saving ? 'Agendando...' : '+ Criar Evento'}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.length === 0 ? (
            <div className="studio-panel rounded-2xl p-6 text-xs text-slate-400 md:col-span-2">
              Nenhum evento agendado ainda.
            </div>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="studio-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#00d4ff]/15 text-[#00d4ff] border border-[#00d4ff]/30">
                      {new Date(ev.date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">📍 {ev.location}</span>
                  </div>
                  <h2 className="text-base font-bold text-white">{ev.title}</h2>
                  {ev.description && <p className="text-xs text-slate-300">{ev.description}</p>}
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 truncate">
                    Confirmados ({ev.attendees?.length || 0}): {(ev.attendees || []).join(', ')}
                  </span>
                  <button onClick={() => handleConfirmPresence(ev.id)} className="btn-studio-ghost text-xs shrink-0">
                    ✓ Vou ir
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}