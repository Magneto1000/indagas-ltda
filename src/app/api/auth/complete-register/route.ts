import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { encrypt } from "@/lib/security/encryption";
import { sanitizeText } from "@/lib/security/sanitizer";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      uid,
      name,
      email,
      phone,
      birthDate,
      bio,
      isTitoFamily,
      neighborhood,
      city,
      country,
      photoUrl,
      socialLinks,
      role,
    } = body;

    if (!uid || !email || !name) {
      return NextResponse.json({ error: "Dados incompletos." }, { status: 400 });
    }

    // Criptografar telefone com AES-256-GCM
    const encryptedPhone = encrypt(phone || "");

    // Sanitizar textos
    const cleanName = sanitizeText(name);
    const cleanBio = sanitizeText(bio || "");
    const cleanNeighborhood = sanitizeText(neighborhood || "");
    const cleanCity = sanitizeText(city || "");
    const cleanCountry = sanitizeText(country || "Brasil");

    const userDocRef = adminDb.collection("users").doc(uid);
    await userDocRef.set({
      uid,
      name: cleanName,
      email,
      phone: encryptedPhone, // Criptografado estritamente
      birthDate,
      bio: cleanBio,
      isTitoFamily: Boolean(isTitoFamily),
      address: {
        neighborhood: cleanNeighborhood,
        city: cleanCity,
        country: cleanCountry,
      },
      photoUrl: photoUrl || "",
      socialLinks: {
        instagram: sanitizeText(socialLinks?.instagram || ""),
        linkedin: sanitizeText(socialLinks?.linkedin || ""),
      },
      role: role || "member",
      mfaEnabled: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, message: "Perfil criado com sucesso!" });
  } catch (error: any) {
    console.error("Erro em complete-register API:", error);
    return NextResponse.json({ error: error.message || "Erro interno no servidor." }, { status: 500 });
  }
}
