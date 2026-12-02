import { NextResponse } from "next/server";
import { createSecureContext } from "node:tls";
import { prisma } from "@/lib/prisma";
import { encryptFiscalCertificate } from "@/lib/fiscal-certificate";
import { getCurrentUser, recordAudit, userCanManage, userCanSeeAllBranches } from "@/lib/session";

export const runtime = "nodejs";

function canManageFiscalSettings(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>) {
  return userCanManage(user) && userCanSeeAllBranches(user);
}

function noStoreJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: "Sessão expirada." }, 401);
  if (!canManageFiscalSettings(user)) return noStoreJson({ error: "Somente a gestão geral autorizada pode consultar o certificado fiscal." }, 403);

  const certificate = await prisma.fiscalCertificate.findUnique({
    where: { companyId: user.companyId },
    select: { certificateName: true, updatedAt: true },
  });
  return noStoreJson({ certificate: certificate ? { name: certificate.certificateName, updatedAt: certificate.updatedAt } : null });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: "Sessão expirada." }, 401);
  if (!canManageFiscalSettings(user)) return noStoreJson({ error: "Somente a gestão geral autorizada pode enviar o certificado fiscal." }, 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return noStoreJson({ error: "Não foi possível ler o arquivo enviado." }, 400);
  }

  const file = form.get("certificate");
  const password = form.get("password");
  if (!(file instanceof File) || typeof password !== "string" || !password || password.length > 256) {
    return noStoreJson({ error: "Selecione o arquivo A1 e informe a senha do certificado." }, 400);
  }

  const safeName = file.name.replace(/[\\/\0]/g, "_").slice(-120);
  if (!/\.(pfx|p12)$/i.test(safeName)) return noStoreJson({ error: "O certificado precisa estar no formato .pfx ou .p12 (A1)." }, 400);
  if (file.size < 1 || file.size > 1_000_000) return noStoreJson({ error: "O arquivo do certificado deve ter até 1 MB." }, 400);

  const certificate = Buffer.from(await file.arrayBuffer());
  try {
    createSecureContext({ pfx: certificate, passphrase: password });
  } catch {
    return noStoreJson({ error: "Não foi possível validar o arquivo e a senha. Confira se o certificado A1 está correto." }, 400);
  }

  let encrypted: ReturnType<typeof encryptFiscalCertificate>;
  try {
    encrypted = encryptFiscalCertificate(certificate);
  } catch {
    return noStoreJson({ error: "A chave de proteção fiscal do servidor ainda não está configurada." }, 503);
  }

  await prisma.fiscalCertificate.upsert({
    where: { companyId: user.companyId },
    create: {
      companyId: user.companyId,
      certificateCiphertext: encrypted.ciphertext,
      certificateIv: encrypted.iv,
      certificateTag: encrypted.tag,
      certificateName: safeName,
    },
    update: {
      certificateCiphertext: encrypted.ciphertext,
      certificateIv: encrypted.iv,
      certificateTag: encrypted.tag,
      certificateName: safeName,
    },
  });

  await recordAudit({ companyId: user.companyId, userId: user.id, action: "UPLOAD", entity: "FiscalCertificate", entityId: user.companyId });
  return noStoreJson({ message: "Certificado A1 armazenado com proteção." });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return noStoreJson({ error: "Sessão expirada." }, 401);
  if (!canManageFiscalSettings(user)) return noStoreJson({ error: "Somente a gestão geral autorizada pode remover o certificado fiscal." }, 403);

  await prisma.fiscalCertificate.deleteMany({ where: { companyId: user.companyId } });
  await recordAudit({ companyId: user.companyId, userId: user.id, action: "DELETE", entity: "FiscalCertificate", entityId: user.companyId });
  return noStoreJson({ message: "Certificado removido." });
}
