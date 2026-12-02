'use server';

import { adminDb } from '@/lib/firebase/admin';
import { FieldValue, Transaction } from 'firebase-admin/firestore';
import { 
  postCreateSchema, 
  commentCreateSchema, 
  ratingVoteSchema, 
  recommendationCreateSchema, 
  eventCreateSchema,
  reportCreateSchema 
} from '@/lib/security/schemas';
import { sanitizeHtml, sanitizeText } from '@/lib/security/sanitizer';

interface Author {
  uid: string;
  name: string;
  avatarUrl: string;
}

export async function createPost(data: unknown, author: Author) {
  const validation = postCreateSchema.safeParse(data);
  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const { type, category, title, content, coverImageUrl, mediaUrl, isPdfPublication, isExclusive, status } = validation.data;

  const docRef = await adminDb.collection('posts').add({
    type, category, title: sanitizeText(title), content: sanitizeHtml(content),
    coverImageUrl, mediaUrl: mediaUrl || null, isPdfPublication: isPdfPublication || false,
    isExclusive: isExclusive || false, status: status || 'published',
    authorId: author.uid,
    authorSnapshot: { name: author.name, avatarUrl: author.avatarUrl || 'https://via.placeholder.com/150' },
    commentsCount: 0, averageRating: 0, ratingsCount: 0,
    createdAt: FieldValue.serverTimestamp(),
  });
  return { id: docRef.id, success: true };
}

export async function createComment(postId: string, text: string, author: Author) {
  const validation = commentCreateSchema.safeParse({ postId, text });
  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const postRef = adminDb.collection('posts').doc(postId);
  const commentRef = postRef.collection('comments').doc();

  await adminDb.runTransaction(async (transaction: Transaction) => {
    const postDoc = await transaction.get(postRef);
    if (!postDoc.exists) {
      throw new Error('Publicação não encontrada');
    }
    transaction.set(commentRef, {
      authorId: author.uid,
      authorSnapshot: { name: author.name, avatarUrl: author.avatarUrl || 'https://via.placeholder.com/150' },
      text: sanitizeText(text),
      createdAt: FieldValue.serverTimestamp(),
    });
    transaction.update(postRef, { commentsCount: FieldValue.increment(1) });
  });

  return { id: commentRef.id, success: true };
}

export async function voteAnonymousRating(targetId: string, targetType: 'post' | 'recommendation', stars: number, uid: string) {
  const validation = ratingVoteSchema.safeParse({ targetId, targetType, stars });
  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const collectionName = targetType === 'post' ? 'posts' : 'recommendations';
  const targetRef = adminDb.collection(collectionName).doc(targetId);
  const voteRef = targetRef.collection('votes').doc(uid);

  await adminDb.runTransaction(async (transaction: Transaction) => {
    const targetDoc = await transaction.get(targetRef);
    if (!targetDoc.exists) throw new Error('Item não encontrado');

    const voteDoc = await transaction.get(voteRef);
    const existingVote = voteDoc.exists ? (voteDoc.data()?.stars as number) : null;

    transaction.set(voteRef, { stars, updatedAt: FieldValue.serverTimestamp() }, { merge: true });

    const data = targetDoc.data();
    if (!data) return;
    let currentAvg = (data.averageRating as number) || 0;
    let currentCount = (data.ratingsCount as number) || 0;

    if (existingVote !== null && existingVote !== undefined) {
      currentAvg = (currentAvg * currentCount - existingVote + stars) / currentCount;
    } else {
      currentCount += 1;
      currentAvg = (currentAvg * (currentCount - 1) + stars) / currentCount;
    }

    transaction.update(targetRef, {
      averageRating: Number(currentAvg.toFixed(2)),
      ratingsCount: currentCount,
    });
  });

  return { success: true };
}

export async function createRecommendation(data: unknown, author: Author) {
  const validation = recommendationCreateSchema.safeParse(data);
  if (!validation.success) throw new Error(validation.error.issues[0].message);

  const { title, mediaType, coverImageUrl, synopsis } = validation.data;
  const docRef = await adminDb.collection('recommendations').add({
    title: sanitizeText(title), mediaType, coverImageUrl, synopsis: sanitizeText(synopsis),
    authorId: author.uid, authorSnapshot: { name: author.name, avatarUrl: author.avatarUrl || 'https://via.placeholder.com/150' },
    averageRating: 0, ratingsCount: 0, createdAt: FieldValue.serverTimestamp(),
  });
  return { id: docRef.id, success: true };
}

export async function createEvent(data: unknown, author: Author) {
  const validation = eventCreateSchema.safeParse(data);
  if (!validation.success) throw new Error(validation.error.issues[0].message);

  const { name, eventDate, eventTime, location, description } = validation.data;
  const docRef = await adminDb.collection('events').add({
    name: sanitizeText(name), eventDate, eventTime, location: sanitizeText(location), description: sanitizeText(description),
    authorId: author.uid, authorSnapshot: { name: author.name, avatarUrl: author.avatarUrl || 'https://via.placeholder.com/150' },
    createdAt: FieldValue.serverTimestamp(),
  });
  return { id: docRef.id, success: true };
}

export async function createReport(data: unknown, uid: string) {
  const validation = reportCreateSchema.safeParse(data);
  if (!validation.success) throw new Error(validation.error.issues[0].message);

  const { targetType, targetId, reason } = validation.data;
  await adminDb.collection('reports').add({
    targetType, targetId, reason: sanitizeText(reason), reportedBy: uid, status: 'pending', createdAt: FieldValue.serverTimestamp(),
  });
  return { success: true };
}
