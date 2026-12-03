'use server';

import { adminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { supportSchema, reportCreateSchema } from '@/lib/security/schemas';
import { sanitizeText } from '@/lib/security/sanitizer';
import { Resend } from 'resend';

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;
const supportEmail = process.env.ADMIN_SUPPORT_EMAIL || 'suporte@indagas.com.br';

export async function sendSupportTicket(data: unknown) {
  const validation = supportSchema.safeParse(data);
  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const { fullName, description } = validation.data;
  const cleanName = sanitizeText(fullName);
  const cleanDesc = sanitizeText(description);

  await adminDb.collection('support_tickets').add({
    fullName: cleanName,
    description: cleanDesc,
    createdAt: FieldValue.serverTimestamp(),
    status: 'pending',
  });

  if (resend) {
    try {
      await resend.emails.send({
        from: 'Indagas Suporte <onboarding@resend.dev>',
        to: supportEmail,
        subject: `[SUPORTE TÉCNICO] Novo chamado de ${cleanName}`,
        html: `<h2>Novo Chamado de Suporte Técnico</h2><p><strong>Nome:</strong> ${cleanName}</p><p><strong>Descrição:</strong> ${cleanDesc}</p>`,
      });
    } catch (err) {
      console.error('Erro ao enviar e-mail de suporte via Resend:', err);
    }
  }

  return { success: true };
}

export async function moderateAction(actionType: 'delete_post' | 'delete_comment' | 'delete_podcast' | 'delete_user' | 'resolve_report', targetId: string, adminUid: string) {
  // Verificar se o adminUid é admin
  const adminDoc = await adminDb.collection('users').doc(adminUid).get();
  if (!adminDoc.exists || adminDoc.data()?.role !== 'admin') {
    throw new Error('Acesso negado. Apenas moderadores admin podem executar esta ação.');
  }

  if (actionType === 'delete_post') {
    await adminDb.collection('posts').doc(targetId).delete();
  } else if (actionType === 'delete_podcast') {
    await adminDb.collection('podcasts').doc(targetId).delete();
  } else if (actionType === 'delete_user') {
    await adminDb.collection('users').doc(targetId).delete();
  } else if (actionType === 'resolve_report') {
    await adminDb.collection('reports').doc(targetId).update({ status: 'resolved' });
  }

  return { success: true };
}

export async function createReport(data: {
  targetId: string;
  targetType: 'post' | 'comment' | 'podcast' | 'user';
  reason: string;
  reportedBy: string;
}) {
  const { adminDb } = await import('@/lib/firebase/admin');
  await adminDb.collection('reports').add({
    ...data,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  return { success: true };
}