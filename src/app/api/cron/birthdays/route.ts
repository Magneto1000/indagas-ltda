import { connection, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function GET(request: Request) {
  await connection();
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'https://indagas-ltda.vercel.app';

    if (!projectId || !apiKey) {
      return NextResponse.json({ ok: true, message: 'Firebase env not configured.' });
    }

    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users?key=${apiKey}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return NextResponse.json({ ok: true, birthdaysToday: [] });

    const data = await res.json();
    const todayMMDD = new Date().toISOString().slice(5, 10);

    const allUsers = (data.documents || []).map((d: any) => ({
      name: d.fields?.name?.stringValue || 'Membro',
      email: d.fields?.email?.stringValue || '',
      birthDate: d.fields?.birthDate?.stringValue || '',
    }));

    const birthdaysToday = allUsers.filter(
      (u: any) => u.birthDate && u.birthDate.slice(5, 10) === todayMMDD
    );

    if (smtpUser && smtpPass && birthdaysToday.length > 0) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: smtpUser, pass: smtpPass },
      });

      for (const bday of birthdaysToday) {
        if (bday.email) {
          await transporter.sendMail({
            from: `"Indagas Ltda." <${smtpUser}>`,
            to: bday.email,
            subject: `🎂 Feliz Aniversário, ${bday.name}! — Indagas Ltda.`,
            html: `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
              <h2 style="color:#f59e0b;">🎉 Parabéns, ${bday.name}!</h2>
              <p>Toda a equipe e comunidade da <strong>Indagas Ltda.</strong> deseja um dia incrível e cheio de conquistas!</p>
              <a href="${siteUrl}/dashboard" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#f59e0b;color:#0b0d10;font-weight:bold;text-decoration:none;border-radius:6px;">Acessar Portal</a>
            </div>`,
          });
        }

        const others = allUsers
          .map((u: any) => u.email)
          .filter((e: string) => e && e !== bday.email);

        if (others.length > 0) {
          await transporter.sendMail({
            from: `"Indagas Ltda." <${smtpUser}>`,
            bcc: others,
            subject: `🎉 Hoje é aniversário de ${bday.name} na Indagas Ltda.!`,
            html: `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
              <h2 style="color:#f59e0b;">🎂 Aniversariante do Dia!</h2>
              <p>Hoje <strong>${bday.name}</strong> está fazendo aniversário. Entre no Indagas Chat para deixar os parabéns!</p>
              <a href="${siteUrl}/dashboard" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#f59e0b;color:#0b0d10;font-weight:bold;text-decoration:none;border-radius:6px;">Abrir Indagas Chat</a>
            </div>`,
          });
        }
      }
    }

    return NextResponse.json({ ok: true, date: todayMMDD, birthdaysToday });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Erro interno' }, { status: 200 });
  }
}