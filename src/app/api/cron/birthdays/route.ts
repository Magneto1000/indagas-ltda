import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { Resend } from 'resend';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET || 'indagas_secret_cron';
    if (authHeader !== `Bearer ${cronSecret}` && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const targetMMDD = `${mm}-${dd}`;

    const usersSnapshot = await adminDb.collection('users').get();
    const birthdayUsers: Array<{ name: string; email: string }> = [];
    const allEmails: string[] = [];

    usersSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.email) allEmails.push(data.email);
      if (data.birthDate && typeof data.birthDate === 'string' && data.birthDate.endsWith(targetMMDD)) {
        birthdayUsers.push({ name: data.name, email: data.email });
      }
    });

    if (birthdayUsers.length === 0 || allEmails.length === 0) {
      return NextResponse.json({ success: true, message: 'Nenhum aniversariante hoje.' });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
      const resend = new Resend(resendApiKey);
      const names = birthdayUsers.map(u => u.name).join(', ');
      await resend.emails.send({
        from: 'Indagas Aniversários <onboarding@resend.dev>',
        to: allEmails,
        subject: `🎉 Aniversariante(s) do Dia na Indagas Ltda: ${names}!`,
        html: `<h2>Parabéns aos Aniversariantes de Hoje!</h2><p>Hoje é dia de celebrar a vida de: <strong>${names}</strong>!</p><p>Entre na plataforma para deixar sua mensagem de parabéns!</p>`,
      });
    }

    return NextResponse.json({ success: true, count: birthdayUsers.length });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Erro no cron de aniversariantes:', err);
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}


