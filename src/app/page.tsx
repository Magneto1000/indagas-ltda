import Link from "next/link";
import CookieBanner from "@/components/CookieBanner";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-50">
      <div className="max-w-2xl w-full neo-box p-8 md:p-12 text-center bg-white space-y-6">
        <div>
          <span className="text-[10px] md:text-xs font-extrabold uppercase tracking-wider bg-black text-white px-3 py-1.5 rounded-full">
            Indagas Ltda. • Grupo Fechado
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-black tracking-tight mt-4">
            Bem-vindo ao Indagas Ltda.
          </h1>
          <p className="text-base text-gray-700 mt-2 font-medium">
            A plataforma digital exclusiva para amigos e familiares da Família Tito. Resenhas, artigos, previsões de futebol e debates em um ambiente seguro.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-3.5 bg-black text-white font-extrabold neo-button text-sm"
          >
            Entrar na Plataforma ⚡
          </Link>
          <Link
            href="/cadastro"
            className="w-full sm:w-auto px-8 py-3.5 bg-white text-black font-extrabold neo-button text-sm"
          >
            Cadastrar-se 🚀
          </Link>
        </div>

        <div className="pt-8 border-t-2 border-black flex flex-wrap items-center justify-center gap-6 text-xs font-extrabold">
          <Link href="/privacidade" className="hover:underline">
            Privacidade (LGPD)
          </Link>
          <Link href="/termos" className="hover:underline">
            Termos de Uso
          </Link>
          <Link href="/cookies" className="hover:underline">
            Cookies
          </Link>
        </div>
      </div>
      <CookieBanner />
    </main>
  );
}

