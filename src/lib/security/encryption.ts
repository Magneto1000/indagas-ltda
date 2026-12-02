import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_HEX = process.env.ENCRYPTION_SECRET_KEY || "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"; // 32 bytes hex = 64 hex chars

function getSecretKey(): Buffer {
  // Se estiver em hex com 64 caracteres
  if (KEY_HEX.length === 64) {
    return Buffer.from(KEY_HEX, "hex");
  }
  // Fallback gerando hash sha256 para garantir exatos 32 bytes
  return crypto.createHash("sha256").update(KEY_HEX).digest();
}

export function encrypt(text: string): string {
  if (!text) return "";
  try {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, getSecretKey(), iv);
    
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");
    
    const authTag = cipher.getAuthTag().toString("hex");
    
    // Retorna iv:authTag:encrypted
    return `${iv.toString("hex")}:${authTag}:${encrypted}`;
  } catch (error) {
    console.error("Erro na criptografia:", error);
    throw new Error("Falha ao criptografar dado sensível.");
  }
}

export function decrypt(encryptedText: string): string {
  if (!encryptedText) return "";
  try {
    const parts = encryptedText.split(":");
    if (parts.length !== 3) {
      return "[Dado inválido/não criptografado]";
    }
    
    const iv = Buffer.from(parts[0], "hex");
    const authTag = Buffer.from(parts[1], "hex");
    const encrypted = parts[2];
    
    const decipher = crypto.createDecipheriv(ALGORITHM, getSecretKey(), iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");
    
    return decrypted;
  } catch (error) {
    console.error("Erro na descriptografia:", error);
    return "[Erro ao descriptografar]";
  }
}
