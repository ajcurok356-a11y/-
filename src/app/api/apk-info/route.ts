import { NextResponse } from "next/server";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VERSION = "1.0.0";

interface FileInfo {
  exists: boolean;
  fileName: string;
  downloadUrl: string;
  sizeBytes: number;
  sha256: string;
  version: string;
  packageName: string;
  minSdk: number;
  targetSdk: number;
  signed: boolean;
  updatedAt: string | null;
}

async function inspect(
  fileName: string,
  packageName: string
): Promise<FileInfo> {
  const base: FileInfo = {
    exists: false,
    fileName,
    downloadUrl: `/${fileName}`,
    sizeBytes: 0,
    sha256: "",
    version: VERSION,
    packageName,
    minSdk: 24,
    targetSdk: 34,
    signed: false,
    updatedAt: null,
  };

  try {
    const filePath = path.join(process.cwd(), "public", fileName);
    const info = await stat(filePath);
    const buffer = await readFile(filePath);
    return {
      ...base,
      exists: true,
      sizeBytes: info.size,
      sha256: createHash("sha256").update(buffer).digest("hex"),
      signed: true,
      updatedAt: info.mtime.toISOString(),
    };
  } catch {
    return base;
  }
}

export async function GET() {
  const [online, offline] = await Promise.all([
    inspect("TilOyun.apk", "kg.tiloyun.app"),
    inspect("TilOyun-Offline.apk", "kg.tiloyun.offline"),
  ]);

  return NextResponse.json(
    { ...online, offline },
    { headers: { "Cache-Control": "no-store" } }
  );
}
