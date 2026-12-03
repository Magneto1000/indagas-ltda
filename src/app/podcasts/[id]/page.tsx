import { Suspense } from 'react';
import PodcastDetailClient from './PodcastDetailClient';

export default function PodcastDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center font-extrabold text-xs uppercase">Carregando sala...</div>}>
      <PodcastDetailClient params={params} />
    </Suspense>
  );
}


