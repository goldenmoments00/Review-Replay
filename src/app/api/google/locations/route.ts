import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const accountId = searchParams.get("accountId");

    if (!accountId) {
      return NextResponse.json({ error: "Missing accountId parameter" }, { status: 400 });
    }

    // If it's a mock account, return mock locations immediately without hitting Google API
    if (accountId.startsWith("mock-")) {
      return NextResponse.json({
        locations: [
          {
            name: `locations/loc-${accountId}-1`,
            title: `Mock Location 1 (${accountId})`,
            storeCode: "MOCK-01"
          },
          {
            name: `locations/loc-${accountId}-2`,
            title: `Mock Location 2 (${accountId})`,
            storeCode: "MOCK-02"
          }
        ]
      });
    }

    const response = await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations?readMask=name,title,storeCode`, {
      headers: {
        Authorization: authHeader,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || "Failed to fetch locations" }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Locations API error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
