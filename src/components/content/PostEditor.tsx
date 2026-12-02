'use client';

import React, { useState } from 'react';

interface PostEditorProps {
  onSubmit: (data: any) => Promise<void>;
  onCancel?: () => void;
}

export default function PostEditor({ onSubmit, onCancel }: PostEditorProps) {
  const [type, setType] = useState<'article' | 'news' | 'short_video' | 'photo' | 'forum'>('article');
  const [category, setCategory] = useState<'esportes' | 'cultura_pop' | 'animes_filmes_series' | 'politica' | 'opiniao' | 'outros'>('cultura_pop');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isPdfPublication, setIsPdfPublication] = useState(false);
  const [isExclusive, setIsExclusive] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent, publishStatus: 'draft' | 'published') => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !coverImageUrl.trim()) {
      alert('Preencha Título, Conteúdo e Imagem de Capa.');
      return;
    }
    setLoading(true);
    try {
      await onSubmit({
        type: type,
        category: category,
        title: title.trim(),
        content: content.trim(),
        coverImageUrl: coverImageUrl.trim(),
        mediaUrl: mediaUrl.trim() || '',
        isPdfPublication: isPdfPublication,
        isExclusive: isExclusive,
        status: publishStatus,
      });
      alert(publishStatus === 'published' ? 'Publicado!' : 'Rascunho salvo!');
    } catch (err: any) {
      alert(err.message || 'Erro');
      <form onSubmit={(e) => handleSubmit(e, 'published')} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold uppercase mb-2">Tipo</label>
            <select value={type} onChange={(e) => setType(e.target.value as any)} className="w-full p-3 border-2 border-black rounded-xl bg-white font-sans">
              <option value="article">Artigo</option>
              <option value="news">Notícia</option>
              <option value="short_video">Vídeo Curto</option>
              <option value="photo">Foto</option>
              <option value="forum">Fórum</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase mb-2">Categoria</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as any)} className="w-full p-3 border-2 border-black rounded-xl bg-white font-sans">
              <option value="esportes">Esportes</option>
              <option value="cultura_pop">Cultura Pop</option>
              <option value="animes_filmes_series">Animes & Filmes</option>
              <option value="politica">Política</option>
              <option value="opiniao">Opinião</option>
              <option value="outros">Outros</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-extrabold uppercase mb-2">Título</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título..." className="w-full p-3 border-2 border-black rounded-xl" maxLength={150} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold uppercase mb-2">URL Imagem de Capa</label>
            <input type="url" value={coverImageUrl} onChange={(e) => setCoverImageUrl(e.target.value)} placeholder="https://..." className="w-full p-3 border-2 border-black rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase mb-2">URL Mídia / PDF</label>
            <input type="url" value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="https://..." className="w-full p-3 border-2 border-black rounded-xl" />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 bg-blue-50 border-2 border-black p-4 rounded-xl">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isPdfPublication} onChange={(e) => setIsPdfPublication(e.target.checked)} className="w-5 h-5 border-2 border-black rounded accent-black" />
            <span className="text-xs font-extrabold uppercase text-blue-900">PDF (.PDF)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isExclusive} onChange={(e) => setIsExclusive(e.target.checked)} className="w-5 h-5 border-2 border-black rounded accent-black" />
            <span className="text-xs font-extrabold uppercase text-blue-900">Exclusivo Membros</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-extrabold uppercase mb-2">Conteúdo</label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Escreva aqui..." rows={6} className="w-full p-4 border-2 border-black rounded-xl font-sans" />
        </div>

        <div className="flex justify-end gap-4 pt-2">
          {onCancel && (
            <button type="button" onClick={onCancel} className="px-6 py-3 bg-white text-black text-xs font-extrabold uppercase rounded-xl border-2 border-black">Cancelar</button>
          )}
          <button type="button" disabled={loading} onClick={(e) => handleSubmit(e, 'draft')} className="px-6 py-3 bg-yellow-300 text-black text-xs font-extrabold uppercase rounded-xl border-2 border-black">Rascunho</button>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-black text-white text-xs font-extrabold uppercase rounded-xl border-2 border-black">Publicar</button>
        </div>
      </form>
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border-2 border-black rounded-2xl p-6 md:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] max-w-3xl mx-auto">
      <h2 className="text-xl md:text-2xl font-extrabold text-black mb-6">Criar Nova Publicação</h2>
    </div>
  );
}
