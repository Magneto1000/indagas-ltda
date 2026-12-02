'use server';

import { adminDb } from '@/lib/firebase/admin';
import { podcastCreateSchema, podcastClipSchema } from '@/lib/security/schemas';
import { FieldValue, Timestamp, Transaction } from 'firebase-admin/firestore';

export async function createPodcastEpisode(data: { title: string; category: string; authorId: string }) {
  const parsed = podcastCreateSchema.safeParse({ title: data.title, category: data.category });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const docRef = await adminDb.collection('podcasts').add({
      title: parsed.data.title,
      category: parsed.data.category,
      status: 'waiting',
      startedAt: null,
      expiresAt: null,
      participantIds: [],
      participantsSnapshot: [],
      clipsCount: 0,
      previewVideoUrl: '',
      createdAt: FieldValue.serverTimestamp(),
    });

    return { success: true, podcastId: docRef.id };
  } catch (error: any) {
    return { success: false, error: error.message || 'Erro ao criar episódio' };
  }
}

export async function uploadPodcastClip(data: {
  podcastId: string;
  uid: string;
  authorName: string;
  authorAvatar: string;
  videoUrl: string;
  durationSeconds: number;
}) {
  const parsed = podcastClipSchema.safeParse({
    videoUrl: data.videoUrl,
    durationSeconds: data.durationSeconds,
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const podcastRef = adminDb.collection('podcasts').doc(data.podcastId);

  try {
    const result = await adminDb.runTransaction(async (transaction: Transaction) => {
      const podcastDoc = await transaction.get(podcastRef);
      if (!podcastDoc.exists) {
        throw new Error('Episódio não encontrado.');
      }

      const podcastData = podcastDoc.data()!;
      let status = podcastData.status;
      let startedAt = podcastData.startedAt;
      let expiresAt = podcastData.expiresAt;
      let previewVideoUrl = podcastData.previewVideoUrl;
      const clipsCount = (podcastData.clipsCount || 0) + 1;
      let participantIds: string[] = podcastData.participantIds || [];
      let participantsSnapshot = podcastData.participantsSnapshot || [];

      const now = Timestamp.now();

      if (status === 'recording' && expiresAt && now.toMillis() >= expiresAt.toMillis()) {
        status = 'published';
        transaction.update(podcastRef, { status: 'published' });
        throw new Error('Este episódio já encerrou o período de gravação de 24h e está publicado.');
      }

      if (status === 'published') {
        throw new Error('Este episódio já está publicado e não aceita novos clipes.');
      }

      if (clipsCount > 18) {
        throw new Error('Limite máximo de 18 clipes atingido para este episódio.');
      }

      const clipsQuery = await transaction.get(
        podcastRef.collection('clips').where('authorId', '==', data.uid)
      );
      if (clipsQuery.size >= 3) {
        throw new Error('Você já enviou o limite máximo de 3 clipes neste episódio.');
      }

      const isAlreadyParticipant = participantIds.includes(data.uid);
      if (!isAlreadyParticipant) {
        if (participantIds.length >= 6) {
          throw new Error('Limite máximo de 6 participantes únicos atingido.');
        }
        participantIds.push(data.uid);
        participantsSnapshot.push({
          uid: data.uid,
          name: data.authorName,
          avatarUrl: data.authorAvatar || '',
        });
      }

      if (status === 'waiting') {
        status = 'recording';
        startedAt = now;
        expiresAt = new Timestamp(now.seconds + 86400, now.nanoseconds);

        const uploadUrl = parsed.data.videoUrl;
        if (uploadUrl.includes('cloudinary.com')) {
          previewVideoUrl = uploadUrl.replace('/upload/', '/upload/so_0,eo_4,du_4/');
        } else {
          previewVideoUrl = uploadUrl;
        }
      }

      if (!previewVideoUrl && clipsCount === 1) {
        const uploadUrl = parsed.data.videoUrl;
        previewVideoUrl = uploadUrl.includes('cloudinary.com')
          ? uploadUrl.replace('/upload/', '/upload/so_0,eo_4,du_4/')
          : uploadUrl;
      }

      const newStatus = clipsCount >= 18 ? 'published' : status;

      const clipRef = podcastRef.collection('clips').doc();
      transaction.set(clipRef, {
        authorId: data.uid,
        authorName: data.authorName,
        authorAvatar: data.authorAvatar || '',
        videoUrl: parsed.data.videoUrl,
        durationSeconds: parsed.data.durationSeconds,
        turnOrder: clipsCount,
        createdAt: now,
      });

      transaction.update(podcastRef, {
        status: newStatus,
        startedAt,
        expiresAt,
        clipsCount,
        participantIds,
        participantsSnapshot,
        previewVideoUrl,
      });

      return { success: true, clipsCount, newStatus };
    });

    return result;
  } catch (error: any) {
    return { success: false, error: error.message || 'Erro ao enviar clipe' };
  }
}

