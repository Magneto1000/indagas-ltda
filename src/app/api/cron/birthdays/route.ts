import { connection, NextResponse } from 'next/server';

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

    if (!projectId || !apiKey) {
      return NextResponse.json({ ok: true, message: 'Firebase env not configured for cron.' });
    }

    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users?key=${apiKey}`,
      { cache: 'no-store' }
    );

    if (!res.ok) {
      return NextResponse.json({ ok: true, birthdaysToday: [] });
    }

    const data = await res.json();
    const todayMMDD = new Date().toISOString().slice(5, 10);
    const docs = data.documents || [];

    const birthdaysToday = docs
      .map((d: any) => ({
        name: d.fields?.name?.stringValue || 'Membro',
        email: d.fields?.email?.stringValue || '',
        birthDate: d.fields?.birthDate?.stringValue || '',
      }))
      .filter((u: any) => u.birthDate && u.birthDate.slice(5, 10) === todayMMDD);

    return NextResponse.json({ ok: true, date: todayMMDD, birthdaysToday });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Erro interno' }, { status: 200 });
  }
}