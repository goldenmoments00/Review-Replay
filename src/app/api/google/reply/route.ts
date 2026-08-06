import { NextResponse } from "next/server";

export async function PUT(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { accountId, locationId, reviewId, replyText } = await req.json();

    if (!accountId || !locationId || !reviewId || !replyText) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const reviewName = `accounts/${accountId}/locations/${locationId}/reviews/${reviewId}`;

    const response = await fetch(`https://mybusiness.googleapis.com/v4/${reviewName}/reply`, {
      method: "PUT",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        comment: replyText,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || "Failed to publish reply" }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Reply API error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
