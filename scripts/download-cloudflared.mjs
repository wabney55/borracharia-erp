import { spawnSync } from "node:child_process";
import { copyFile, mkdir, rm, stat } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectDir = resolve(scriptDir, "..");
const installDir = resolve(projectDir, ".local-data", "cloudflared");
const executablePath = resolve(installDir, "cloudflared.exe");
const temporaryPath = `${executablePath}.download`;
const updateRequested = process.argv.includes("--atualizar");

await mkdir(installDir, { recursive: true });

if (!updateRequested) {
  const existing = spawnSync(executablePath, ["--version"], { encoding: "utf8" });
  if (existing.status === 0) {
    process.stdout.write(`cloudflared ja esta pronto: ${existing.stdout.trim()}\n`);
    process.stdout.write("Para buscar a versao mais recente, execute preparar-cloudflared.cmd --atualizar.\n");
    process.exit(0);
  }
}

try {
  process.stdout.write("Baixando o executavel oficial do Cloudflare para Windows x64...\n");
  const response = await fetch(
    "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe",
    { redirect: "follow" },
  );
  if (!response.ok || !response.body) {
    throw new Error(`O download respondeu com HTTP ${response.status}.`);
  }

  await pipeline(Readable.fromWeb(response.body), createWriteStream(temporaryPath));
  const downloaded = await stat(temporaryPath);
  if (downloaded.size < 10_000_000) {
    throw new Error("O arquivo recebido parece incompleto; o executavel nao foi instalado.");
  }

  const verifier = resolve(scriptDir, "verify-cloudflared-signature.ps1");
  const verification = spawnSync(
    "powershell.exe",
    ["-NoLogo", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", verifier, temporaryPath],
    { encoding: "utf8" },
  );
  if (verification.status !== 0) {
    throw new Error(verification.stderr.trim() || "A assinatura digital da Cloudflare nao foi validada.");
  }

  await copyFile(temporaryPath, executablePath);
  await rm(temporaryPath, { force: true });

  const installed = spawnSync(executablePath, ["--version"], { encoding: "utf8" });
  if (installed.status !== 0) {
    throw new Error("O executavel baixado nao iniciou corretamente.");
  }

  process.stdout.write(`Instalado e verificado: ${installed.stdout.trim()}\n`);
  process.stdout.write(`Local: ${executablePath}\n`);
} catch (error) {
  await rm(temporaryPath, { force: true });
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
