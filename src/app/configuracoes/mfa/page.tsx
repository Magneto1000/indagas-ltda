"use client";

import { useState } from "react";
import Link from "next/link";

export default function MfaSetupPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [code, setCode] = useState("");
  const [success, setSuccess] = useState(false);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length === 6) {
      setSuccess(true);
    }
  };

  return (
    <main className="min-h-screen py-10 px-4 flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full neo-box p-6 md:p-8 bg-white">
        <div className="text-center mb-6">
          <span className="text-[10px] md:text-xs font-extrabold uppercase tracking-wider bg-black text-white px-3 py-1 rounded-full">
            Indagas Ltda. • Segurança Avançada
          </span>
          <h1 className="text-2xl font-extrabold text-black tracking-tight mt-3">
            Autenticação de 2 Fatores (MFA)
          </h1>
          <p className="text-sm text-gray-700 mt-1 font-medium">
            Proteja sua conta com TOTP (Google Authenticator, Authy, etc.).
          </p>
        </div>

        {success ? (
          <div className="p-6 bg-blue-50 border-2 border-black rounded-2xl text-blue-900 text-center">
            <h3 className="font-extrabold text-lg mb-2">🛡️ MFA Ativado com Sucesso!</h3>
            <p className="text-sm font-medium mb-4">
              Sua conta agora possui camada dupla de proteção.
            </p>
            <Link
              href="/dashboard"
              className="inline-block px-6 py-2.5 bg-black text-white font-extrabold neo-button text-sm"
            >
              Ir para o Dashboard
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 border-2 border-black rounded-xl">
              <h3 className="font-extrabold text-sm mb-2 text-black">Passo 1: Escaneie o QR Code</h3>
              <p className="text-xs text-gray-700 mb-3">
                Abra seu aplicativo autenticador e escaneie o código abaixo para vincular sua conta ao Indagas Ltda.
              </p>
              <div className="bg-white p-4 border-2 border-black rounded-xl text-center font-mono text-xs font-bold tracking-widest text-black">
                [ MOCK_TOTP_QR_CODE_SECRET: INDAGAS_TITO_MFA ]
              </div>
            </div>

            <form onSubmit={handleVerify} className="space-y-3">
              <label className="block text-[10px] md:text-xs font-extrabold uppercase tracking-wider text-black">
                Passo 2: Digite o Código de 6 Dígitos
              </label>
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full neo-input text-center font-mono text-lg tracking-widest"
              />
              <button
                type="submit"
                disabled={code.length !== 6}
                className="w-full py-3 bg-black text-white font-extrabold neo-button text-sm disabled:opacity-50"
              >
                Ativar MFA 🔒
              </button>
            </form>

            <div className="text-center pt-2">
              <Link href="/dashboard" className="text-xs font-extrabold underline text-black">
                Pular por enquanto / Ir para o Dashboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
