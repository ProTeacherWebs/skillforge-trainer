import { NextResponse } from "next/server";
import { getOrCreateUser } from "@/lib/auth";

export async function POST() {
  try {
    const user = await getOrCreateUser();
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Guest auth error:", err);
    return NextResponse.json(
      { message: "Не удалось создать гостевой профиль." },
      { status: 500 }
    );
  }
}
