import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const response = await fetch("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
      headers: {
        Authorization: authHeader,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      // Mock Data Fallback for Quota Exceeded (429) or forbidden (403)
      if (response.status === 429 || response.status === 403) {
        console.warn("GBP API Quota Exceeded/Forbidden. Serving mock accounts.");
        return NextResponse.json({
          accounts: [
            {
              name: "accounts/mock-123",
              accountName: "Golden Moment (Mock Data)",
              type: "PERSONAL",
            },
            {
              name: "accounts/mock-456",
              accountName: "Test Business (Mock Data)",
              type: "LOCATION_GROUP",
            }
          ]
        });
      }

      return NextResponse.json({ error: data.error?.message || "Failed to fetch accounts" }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Accounts API error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
