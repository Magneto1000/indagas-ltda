'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { addDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

export default function EventosPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    getDocs(query(collection(db, 'events'), orderBy('date', 'asc')))
      .then((s) => setEvents(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => {});
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = auth.currentUser;
    if (!u) return alert('Faça login para cadastrar eventos.');
    if (!title || !date || !location) return alert('Preencha nome, data e local.');
    const payload = {
      title,
      date,
      time,
      location,
      description,
      createdBy: u.displayName || 'Membro',
      createdAt: new Date().toISOString(),
    };
    const ref = await addDoc(collection(db, 'events'), payload);
    setEvents([...events, { id: ref.id, ...payload }]);
    setTitle('');
    setDate('');
    setTime('');
    setLocation('');
    setDescription('');
  };

  return (
    <div className="min-h-screen bg-zinc-100 text-black p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex justify-between items-center border-b-4 border-black pb-4">
          <h1 className="text-3xl font-black uppercase">AGENDA DE EVENTOS</h1>
          <Link href="/dashboard" className="px-4 py-2 bg-white border-2 border-black font-black text-xs uppercase">Painel</Link>
        </div>

        <form onSubmit={handleAdd} className="bg-white border-2 border-black p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] grid grid-cols-1 md:grid-cols-3 gap-3">
          <input placeholder="Nome do evento *" value={title} onChange={(e) => setTitle(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <input placeholder="Local / Endereço *" value={location} onChange={(e) => setLocation(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <input placeholder="Descrição do encontro" value={description} onChange={(e) => setDescription(e.target.value)} className="md:col-span-2 p-2 border-2 border-black text-xs font-bold" />
          <button type="submit" className="md:col-span-3 py-2.5 bg-yellow-300 border-2 border-black font-black text-xs uppercase">Cadastrar Evento</button>
        </form>

        <div className="space-y-4">
          {events.length === 0 ? (
            <p className="text-sm font-bold">Nenhum evento agendado ainda.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="bg-white border-2 border-black rounded-xl p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col sm:flex-row justify-between gap-3">
                <div>
                  <span className="text-xs font-black uppercase bg-yellow-300 px-2 py-0.5 border border-black">
                    📅 {ev.date} {ev.time ? `às ${ev.time}` : ''}
                  </span>
                  <h2 className="text-xl font-black mt-2">{ev.title}</h2>
                  <p className="text-xs font-bold text-gray-700">📍 {ev.location}</p>
                  {ev.description && <p className="text-xs font-serif mt-1">{ev.description}</p>}
                </div>
                <div className="text-xs font-bold self-end">Organizado por {ev.createdBy}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}