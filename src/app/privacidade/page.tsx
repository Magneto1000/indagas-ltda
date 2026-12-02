export default function PrivacidadePage() {
  return (
    <main className="min-h-screen py-12 px-4 flex justify-center bg-gray-50">
      <div className="max-w-2xl w-full neo-box p-8 bg-white space-y-6">
        <div>
          <span className="text-[10px] md:text-xs font-extrabold uppercase tracking-wider bg-black text-white px-3 py-1 rounded-full">
            LGPD • Conformidade
          </span>
          <h1 className="text-3xl font-extrabold text-black tracking-tight mt-3">
            Política de Privacidade
          </h1>
          <p className="text-xs text-gray-500 mt-1">Indagas Ltda. — Última atualização: Fevereiro de 2026</p>
        </div>

        <div className="space-y-4 text-sm font-medium text-gray-800 leading-relaxed font-serif">
          <p>
            Bem-vindo à Política de Privacidade do <strong>Indagas Ltda.</strong>. A nossa plataforma é destinada exclusivamente a um grupo fechado de amigos e familiares da Família Tito, sendo tratada com o mais rigoroso padrão de sigilo e segurança.
          </p>
          <h3 className="font-sans font-extrabold text-black text-base mt-4">1. Dados Coletados e Criptografia</h3>
          <p>
            Coletamos apenas informações essenciais para identificação e convívio na plataforma (Nome, E-mail, Telefone, Data de Nascimento e Bairro). O telefone dos membros é estritamente protegido por criptografia simétrica avançada (AES-256-GCM) em nosso banco de dados.
          </p>
          <h3 className="font-sans font-extrabold text-black text-base mt-4">2. Privacidade Estrita para Visitantes</h3>
          <p>
            Em conformidade com nossas regras de segurança, dados sensíveis (e-mail, telefone criptografado e endereço completo) <strong>nunca</strong> são expostos publicamente ou acessíveis a visitantes não autenticados (`uid === null`).
          </p>
          <h3 className="font-sans font-extrabold text-black text-base mt-4">3. Exclusão Definitiva de Conta</h3>
          <p>
            Você tem o direito soberano de solicitar a exclusão definitiva de sua conta e de todos os seus dados a qualquer momento nas configurações de perfil, cumprindo integralmente as diretrizes da LGPD.
          </p>
        </div>
      </div>
    </main>
  );
}
