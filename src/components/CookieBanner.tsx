"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function CookieBanner() {
  const [accepted, setAccepted] = useState(true);

  useEffect(() => {
    const consent = localStorage.getItem("indagas_cookie_consent");
    if (!consent) {
      setAccepted(false);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("indagas_cookie_consent", "true");
    setAccepted(true);
  };

  if (accepted) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-gray-50/95 backdrop-blur-sm border-t-2 border-black">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white neo-box-sm">
        <div className="text-xs font-medium text-black">
          🍪 O <strong>Indagas Ltda.</strong> utiliza cookies essenciais para garantir sua autenticação segura e a melhor experiência na comunidade. Leia nossa{" "}
          <Link href="/cookies" className="underline font-extrabold text-black">
            Política de Cookies
          </Link>{" "}
          e{" "}
          <Link href="/privacidade" className="underline font-extrabold text-black">
            Privacidade
          </Link>
          .
        </div>
        <button
          onClick={handleAccept}
          className="px-5 py-2 bg-black text-white text-xs font-extrabold neo-button whitespace-nowrap"
        >
          Aceitar & Continuar ⚡
        </button>
      </div>
    </div>
  );
}
