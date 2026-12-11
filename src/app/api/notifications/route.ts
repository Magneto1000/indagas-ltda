import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

export async function POST(request: Request) {
  try {
    const transporter = createTransporter();
    const smtpUser = process.env.SMTP_USER;
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'https://indagas-ltda.vercel.app';

    if (!transporter || !smtpUser) {
      return NextResponse.json({
        ok: false,
        reason: 'SMTP_USER ou SMTP_PASS não configurados.',
      });
    }

    const { type, title, authorName, authorEmail, description, linkPath } =
      await request.json();

    // 1. Chamado de Suporte Técnico -> envia direto para o administrador
    if (type === 'support') {
      const adminEmail =
        process.env.SUPPORT_EMAIL ||
        process.env.ADMIN_SUPPORT_EMAIL ||
        smtpUser;

      await transporter.sendMail({
        from: `"Indagas Ltda." <${smtpUser}>`,
        to: adminEmail,
        subject: `🛠️ Suporte Técnico Indagas: ${authorName || 'Visitante'}`,
        html: `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
          <h2 style="color:#f59e0b;">🛠️ Novo Chamado de Suporte Técnico</h2>
          <p><strong>Solicitante:</strong> ${authorName || 'Não informado'}</p>
          <p><strong>Descrição do problema/dúvida:</strong></p>
          <div style="background:#151921;padding:12px;border-radius:8px;border:1px solid #242934;white-space:pre-wrap;">${description || ''}</div>
        </div>`,
      });

      return NextResponse.json({ ok: true, sentTo: adminEmail });
    }

    // 2. Notificações para todos os membros cadastrados (Artigos, Notícias, Indagas Cast ou Vídeo)
    if (!projectId || !apiKey) {
      return NextResponse.json({
        ok: false,
        reason: 'Variáveis do Firebase não configuradas.',
      });
    }

    const usersRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users?key=${apiKey}`,
      { cache: 'no-store' }
    );
    if (!usersRes.ok) return NextResponse.json({ ok: false });

    const usersData = await usersRes.json();
    const recipients: string[] = (usersData.documents || [])
      .map((d: any) => d.fields?.email?.stringValue)
      .filter((email: string | undefined) => email && email !== authorEmail);

    if (recipients.length === 0) {
      return NextResponse.json({ ok: true, sent: 0 });
    }

    const subject =
      type === 'podcast'
        ? `🎙️ Indagas Cast NO AR (24h): ${title}`
        : type === 'podcast_clip'
        ? `🎥 Nova participação em vídeo no Indagas Cast: ${title}`
        : `📰 Nova publicação na Indagas Ltda.: ${title}`;

    const html =
      type === 'podcast'
        ? `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
            <h2 style="color:#f59e0b;">🎙️ Um novo Indagas Cast está no ar!</h2>
            <p><strong>${authorName}</strong> iniciou o episódio <strong>"${title}"</strong>.</p>
            <p>A sala fica aberta por <strong>24 horas</strong> para você gravar sua participação em vídeo (até 1 minuto).</p>
            <a href="${siteUrl}${linkPath}" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#f59e0b;color:#0b0d10;font-weight:bold;text-decoration:none;border-radius:6px;">Entrar na Sala Agora</a>
          </div>`
        : type === 'podcast_clip'
        ? `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
            <h2 style="color:#f59e0b;">🎥 Novo vídeo gravado no episódio!</h2>
            <p><strong>${authorName}</strong> acabou de gravar uma participação no episódio <strong>"${title}"</strong>.</p>
            <p>Assista ao que foi dito ou grave também a sua resposta enquanto a sala estiver aberta.</p>
            <a href="${siteUrl}${linkPath}" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#f59e0b;color:#0b0d10;font-weight:bold;text-decoration:none;border-radius:6px;">Ver Episódio</a>
          </div>`
        : `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
            <h2 style="color:#f59e0b;">📰 Novo conteúdo publicado</h2>
            <p><strong>${authorName}</strong> acabou de publicar: <strong>"${title}"</strong>.</p>
            <a href="${siteUrl}${linkPath}" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#f59e0b;color:#0b0d10;font-weight:bold;text-decoration:none;border-radius:6px;">Ler Publicação</a>
          </div>`;

    await transporter.sendMail({
      from: `"Indagas Ltda." <${smtpUser}>`,
      bcc: recipients,
      subject,
      html,
    });

    return NextResponse.json({ ok: true, sent: recipients.length });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message }, { status: 200 });
  }
}