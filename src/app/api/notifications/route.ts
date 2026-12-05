import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const resendKey = process.env.RESEND_API_KEY;
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://indagas-ltda.vercel.app';
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'Indagas Ltda. <onboarding@resend.dev>';

    if (!resendKey) {
      return NextResponse.json({ ok: false, reason: 'RESEND_API_KEY não configurada.' });
    }

    const { type, title, authorName, authorEmail, description, linkPath } = await request.json();

    // 1. Chamado de Suporte Técnico -> envia direto para o administrador
    if (type === 'support') {
      const adminEmail =
        process.env.SUPPORT_EMAIL ||
        process.env.ADMIN_EMAIL ||
        'magneto1000@gmail.com';

      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          subject: `🛠️ Suporte Técnico Indagas: ${authorName || 'Visitante'}`,
          html: `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
            <h2 style="color:#f59e0b;">🛠️ Novo Chamado de Suporte Técnico</h2>
            <p><strong>Solicitante:</strong> ${authorName || 'Não informado'}</p>
            <p><strong>Descrição do problema/dúvida:</strong></p>
            <div style="background:#151921;padding:12px;border-radius:8px;border:1px solid #242934;white-space:pre-wrap;">${description || ''}</div>
          </div>`,
        }),
      });

      return NextResponse.json({ ok: true, sentTo: adminEmail });
    }

    // 2. Notificações para todos os membros cadastrados (Indagas Cast ou Artigos/Notícias)
    if (!projectId || !apiKey) {
      return NextResponse.json({ ok: false, reason: 'Variáveis do Firebase não configuradas.' });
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
        : `📰 Nova publicação na Indagas Ltda.: ${title}`;

    const html =
      type === 'podcast'
        ? `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
            <h2 style="color:#f59e0b;">🎙️ Um novo Indagas Cast está no ar!</h2>
            <p><strong>${authorName}</strong> iniciou o episódio <strong>"${title}"</strong>.</p>
            <p>A sala fica aberta por <strong>24 horas</strong> para você gravar sua participação em vídeo (até 1 minuto).</p>
            <a href="${siteUrl}${linkPath}" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#f59e0b;color:#0b0d10;font-weight:bold;text-decoration:none;border-radius:6px;">Entrar na Sala Agora</a>
          </div>`
        : `<div style="font-family:sans-serif;padding:20px;background:#0b0d10;color:#f3f4f6;border-radius:12px;">
            <h2 style="color:#f59e0b;">📰 Novo conteúdo publicado</h2>
            <p><strong>${authorName}</strong> acabou de publicar: <strong>"${title}"</strong>.</p>
            <a href="${siteUrl}${linkPath}" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#f59e0b;color:#0b0d10;font-weight:bold;text-decoration:none;border-radius:6px;">Ler Publicação</a>
          </div>`;

    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: recipients,
        subject,
        html,
      }),
    });

    return NextResponse.json({ ok: true, sent: recipients.length });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message }, { status: 200 });
  }
}