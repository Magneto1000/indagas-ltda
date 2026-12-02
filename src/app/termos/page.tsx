export default function TermosPage() {
  return (
    <main className="min-h-screen py-12 px-4 flex justify-center bg-gray-50">
      <div className="max-w-2xl w-full neo-box p-8 bg-white space-y-6">
        <div>
          <span className="text-[10px] md:text-xs font-extrabold uppercase tracking-wider bg-black text-white px-3 py-1 rounded-full">
            Regras da Comunidade
          </span>
          <h1 className="text-3xl font-extrabold text-black tracking-tight mt-3">
            Termos de Uso
          </h1>
          <p className="text-xs text-gray-500 mt-1">Indagas Ltda. — Versão 1.0</p>
        </div>

        <div className="space-y-4 text-sm font-medium text-gray-800 leading-relaxed font-serif">
          <p>
            O <strong>Indagas Ltda.</strong> é um espaço privado e exclusivo de integração, debates, notícias e resenhas para a Família Tito e amigos próximos.
          </p>
          <h3 className="font-sans font-extrabold text-black text-base mt-4">1. Acesso Restrito</h3>
          <p>
            O cadastro exige verificação de e-mail e confirmação explícita de pertencimento ou convite pela Família Tito. Contas falsas ou acessos não autorizados serão banidos imediatamente.
          </p>
          <h3 className="font-sans font-extrabold text-black text-base mt-4">2. Conduta e Respeito</h3>
          <p>
            O ambiente preza pelo respeito mútuo, cordialidade e bom humor. Qualquer forma de discurso de ódio, assédio ou vazamento de conteúdos internos para fora da comunidade resultará em exclusão sumária.
          </p>
        </div>
      </div>
    </main>
  );
}
