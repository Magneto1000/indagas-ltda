'use client';

import React, { useState } from 'react';

interface StarRatingAnonymousProps {
  targetId: string;
  targetType: 'post' | 'recommendation';
  initialRating?: number;
  onRate?: (stars: number) => Promise<void>;
}

export default function StarRatingAnonymous({
  targetId,
  targetType,
  initialRating = 0,
  onRate,
}: StarRatingAnonymousProps) {
  const [rating, setRating] = useState<number>(initialRating);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string>('');

  const handleVote = async (selectedStars: number) => {
    if (loading) return;
    setLoading(true);
    try {
      if (onRate) {
        await onRate(selectedStars);
      }
      setRating(selectedStars);
      setSuccessMsg('Voto anônimo registrado com sucesso!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      alert(err.message || 'Erro ao registrar voto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-yellow-50 border-2 border-black rounded-2xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] inline-block">
      <div className="text-xs font-extrabold uppercase tracking-wider text-black mb-2">
        Avaliação Anônima (1 a 5 estrelas)
      </div>
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={loading}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            onClick={() => handleVote(star)}
            className={`text-2xl md:text-3xl transition transform hover:scale-110 ${
              (hoverRating || rating) >= star ? 'text-yellow-500' : 'text-gray-300'
            }`}
            title={`${star} estrelas`}
          >
            ★
          </button>
        ))}
      </div>
      {successMsg && (
        <div className="text-[10px] md:text-xs font-extrabold text-green-700 mt-2 bg-green-100 border-2 border-black rounded-lg p-1 text-center">
          {successMsg}
        </div>
      )}
    </div>
  );
}
