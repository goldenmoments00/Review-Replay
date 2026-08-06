import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const accountId = searchParams.get("accountId");
    const locationId = searchParams.get("locationId");

    if (!accountId || !locationId) {
      return NextResponse.json({ error: "Missing accountId or locationId" }, { status: 400 });
    }

    // Usually name format is accounts/X/locations/Y
    const parentName = `accounts/${accountId}/locations/${locationId}`;

    const response = await fetch(`https://mybusiness.googleapis.com/v4/${parentName}/reviews`, {
      headers: {
        Authorization: authHeader,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || "Failed to fetch reviews" }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Reviews API error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
