import { NextResponse } from "next/server";
import { getBootstrapPayload } from "@/lib/bootstrap-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = await getBootstrapPayload();
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Bootstrap error:", error);
    return NextResponse.json(
      { error: "Не удалось загрузить данные платформы" },
      { status: 500 }
    );
  }
}
