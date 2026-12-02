import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey() {
  const encoded = process.env.FISCAL_CERTIFICATE_ENCRYPTION_KEY;
  if (!encoded || !/^[A-Za-z0-9+/]{43}=$/.test(encoded)) throw new Error("FISCAL_CERTIFICATE_ENCRYPTION_KEY não configurada corretamente.");

  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("FISCAL_CERTIFICATE_ENCRYPTION_KEY deve conter uma chave Base64 de 32 bytes.");
  return key;
}

export function encryptFiscalCertificate(plaintext: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return { ciphertext, iv, tag: cipher.getAuthTag() };
}

export function decryptFiscalCertificate(input: { ciphertext: Uint8Array; iv: Uint8Array; tag: Uint8Array }) {
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(input.iv));
  decipher.setAuthTag(Buffer.from(input.tag));
  return Buffer.concat([decipher.update(Buffer.from(input.ciphertext)), decipher.final()]);
}
