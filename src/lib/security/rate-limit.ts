// Armazenamento em memória simples para Rate Limiting por IP / Identificador
// Em produção de alta escala, usar Redis. Para o escopo do Indagas Ltda, Map em memória é eficiente.

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Limpeza periódica de registros expirados para evitar memory leak
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 60 * 1000);

interface RateLimitOptions {
  limit?: number; // Número máximo de requisições
  windowMs?: number; // Janela de tempo em milissegundos
}

export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = {}
): { success: boolean; remaining: number; resetInSeconds: number } {
  const limit = options.limit || 10; // Padrão: 10 requisições
  const windowMs = options.windowMs || 60 * 1000; // Padrão: 1 minuto

  const now = Date.now();
  let record = rateLimitStore.get(identifier);

  if (!record || now > record.resetTime) {
    record = {
      count: 1,
      resetTime: now + windowMs,
    };
    rateLimitStore.set(identifier, record);
    return {
      success: true,
      remaining: limit - 1,
      resetInSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (record.count >= limit) {
    const resetInSeconds = Math.ceil((record.resetTime - now) / 1000);
    return {
      success: false,
      remaining: 0,
      resetInSeconds: resetInSeconds > 0 ? resetInSeconds : 1,
    };
  }

  record.count += 1;
  rateLimitStore.set(identifier, record);

  return {
    success: true,
    remaining: limit - record.count,
    resetInSeconds: Math.ceil((record.resetTime - now) / 1000),
  };
}
