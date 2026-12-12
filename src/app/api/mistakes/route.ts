import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { mistakeItems } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ mistakes: [] });
    }
    const db = getDb();
    const rows = await db
      .select()
      .from(mistakeItems)
      .where(eq(mistakeItems.userId, user.id))
      .orderBy(desc(mistakeItems.createdAt))
      .limit(100);

    return NextResponse.json({ mistakes: rows });
  } catch (err) {
    console.error("Mistakes GET error:", err);
    return NextResponse.json({ mistakes: [] });
  }
}
