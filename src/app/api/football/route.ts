import { connection, NextResponse } from 'next/server';

export async function GET() {
  await connection();
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;

  const now = new Date();
  const past = new Date(now);
  past.setDate(now.getDate() - 3);
  const future = new Date(now);
  future.setDate(now.getDate() + 4);

  const dateFrom = past.toISOString().slice(0, 10);
  const dateTo = future.toISOString().slice(0, 10);

  if (!apiKey) {
    return NextResponse.json({
      matches: [
        { id: 1, homeTeam: { shortName: 'FLAMENGO' }, awayTeam: { shortName: 'PALMEIRAS' }, score: { fullTime: { home: 2, away: 1 } }, status: 'FINISHED', utcDate: past.toISOString(), broadcastChannel: 'Premiere / Globo' },
        { id: 2, homeTeam: { shortName: 'BOTAFOGO' }, awayTeam: { shortName: 'SÃO PAULO' }, score: { fullTime: { home: 1, away: 1 } }, status: 'FINISHED', utcDate: past.toISOString(), broadcastChannel: 'SporTV' },
        { id: 3, homeTeam: { shortName: 'REAL MADRID' }, awayTeam: { shortName: 'BARCELONA' }, score: { fullTime: { home: 3, away: 2 } }, status: 'FINISHED', utcDate: past.toISOString(), broadcastChannel: 'ESPN / Disney+' },
        { id: 4, homeTeam: { shortName: 'MAN CITY' }, awayTeam: { shortName: 'ARSENAL' }, score: { fullTime: { home: 0, away: 0 } }, status: 'TIMED', utcDate: future.toISOString(), broadcastChannel: 'ESPN' },
        { id: 5, homeTeam: { shortName: 'INTER MILÃO' }, awayTeam: { shortName: 'JUVENTUS' }, score: { fullTime: { home: 0, away: 0 } }, status: 'TIMED', utcDate: future.toISOString(), broadcastChannel: 'Disney+' },
        { id: 6, homeTeam: { shortName: 'CORINTHIANS' }, awayTeam: { shortName: 'GRÊMIO' }, score: { fullTime: { home: 0, away: 0 } }, status: 'TIMED', utcDate: future.toISOString(), broadcastChannel: 'Premiere' },
        { id: 7, homeTeam: { shortName: 'PSG' }, awayTeam: { shortName: 'BAYERN' }, score: { fullTime: { home: 0, away: 0 } }, status: 'TIMED', utcDate: future.toISOString(), broadcastChannel: 'Max / TNT' },
        { id: 8, homeTeam: { shortName: 'BRASIL' }, awayTeam: { shortName: 'ARGENTINA' }, score: { fullTime: { home: 0, away: 0 } }, status: 'TIMED', utcDate: future.toISOString(), broadcastChannel: 'Globo / SporTV' },
      ],
    });
  }

  try {
    const res = await fetch(
      `https://api.football-data.org/v4/matches?dateFrom=${dateFrom}&dateTo=${dateTo}`,
      {
        headers: { 'X-Auth-Token': apiKey },
        cache: 'no-store',
      }
    );

    if (!res.ok) {
      return NextResponse.json({ matches: [] });
    }

    const data = await res.json();
    const rawMatches = Array.isArray(data.matches) ? data.matches : [];

    // Ordena cronologicamente (jogos que já passaram -> ao vivo -> próximos jogos da semana)
    const sorted = rawMatches
      .sort((a: any, b: any) => new Date(a.utcDate).getTime() - new Date(b.utcDate).getTime())
      .map((m: any) => ({
        ...m,
        broadcastChannel: m.competition?.name || 'Transmissão Oficial',
      }));

    return NextResponse.json({ matches: sorted });
  } catch {
    return NextResponse.json({ matches: [] });
  }
}