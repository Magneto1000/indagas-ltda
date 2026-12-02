export default function CookiesPage() {
  return (
    <main className="min-h-screen py-12 px-4 flex justify-center bg-gray-50">
      <div className="max-w-2xl w-full neo-box p-8 bg-white space-y-6">
        <div>
          <span className="text-[10px] md:text-xs font-extrabold uppercase tracking-wider bg-black text-white px-3 py-1 rounded-full">
            Transparência
          </span>
          <h1 className="text-3xl font-extrabold text-black tracking-tight mt-3">
            Política de Cookies
          </h1>
          <p className="text-xs text-gray-500 mt-1">Indagas Ltda.</p>
        </div>

        <div className="space-y-4 text-sm font-medium text-gray-800 leading-relaxed font-serif">
          <p>
            O <strong>Indagas Ltda.</strong> utiliza apenas cookies essenciais para autenticação de sessão (Firebase Auth) e preferências de navegação dos membros. Não utilizamos cookies de rastreamento publicitário de terceiros.
          </p>
        </div>
      </div>
    </main>
  );
}
