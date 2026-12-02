'use client';

import React, { useState } from 'react';

interface Comment {
  id: string;
  authorSnapshot: {
    name: string;
    avatarUrl: string;
  };
  text: string;
  createdAt: any;
}

interface CommentSectionProps {
  postId: string;
  comments: Comment[];
  currentUser: { uid: string; name: string; avatarUrl: string } | null;
  onAddComment: (text: string) => Promise<void>;
  onReportComment?: (commentId: string, reason: string) => Promise<void>;
}

export default function CommentSection({
  postId,
  comments,
  currentUser,
  onAddComment,
  onReportComment,
}: CommentSectionProps) {
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!newComment.trim()) return;

    setLoading(true);
    try {
      await onAddComment(newComment.trim());
      setNewComment('');
    } catch (err: any) {
      alert(err.message || 'Erro ao enviar comentário');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border-2 border-black rounded-2xl p-6 md:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] mt-8">
      <h3 className="font-extrabold text-black text-xl mb-6">Comentários ({comments.length})</h3>

      {currentUser ? (
        <form onSubmit={handleSubmit} className="mb-8">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Escreva um comentário..."
            rows={3}
            className="w-full p-4 border-2 border-black rounded-xl font-sans text-black mb-3 resize-none"
            maxLength={500}
          />
          <button
            type="submit"
            disabled={loading || !newComment.trim()}
            className="px-6 py-2.5 bg-black text-white text-xs font-extrabold uppercase rounded-xl border-2 border-black hover:translate-y-1 transition"
          >
            {loading ? 'Enviando...' : 'Comentar'}
          </button>
        </form>
      ) : (
        <div className="bg-yellow-50 border-2 border-black rounded-xl p-4 mb-8 text-center text-xs font-extrabold text-black uppercase">
          Faça login para comentar.
        </div>
      )}

      <div className="space-y-4">
        {comments.map((c) => (
          <div key={c.id} className="bg-gray-50 border-2 border-black rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <img src={c.authorSnapshot.avatarUrl} alt={c.authorSnapshot.name} className="w-8 h-8 rounded-full border-2 border-black object-cover" />
              <span className="font-extrabold text-black text-xs">{c.authorSnapshot.name}</span>
            </div>
            <p className="text-black text-sm pl-11">{c.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
