import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { businessName = "", reviewerName, reviewText, rating, reviewStyle } = await req.json();
    const apiKey = process.env.NVIDIA_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ error: "NVIDIA API key is missing on the server" }, { status: 500 });
    }

    if (!reviewText || !rating || !reviewStyle) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
    }

    const isAalore = businessName.toLowerCase().includes("aalore");
    const isGoldenMoment = businessName.toLowerCase().includes("goldenmoment") || !isAalore; // Default to GoldenMoment if unknown

    let brandRules = "";
    if (isGoldenMoment) {
      brandRules = `
Write as a premium wedding photography brand.

Tone: Warm, Emotional, Premium, Professional, Personal, Grateful

SEO Keywords (use naturally): Wedding Photographer, Wedding Photography, Candid Photography, Cinematic Wedding Films, Wedding Videography, Photography Team, Professional Photography

Specific Instructions:
- Thank them for trusting GoldenMoment to capture their memories.
- If they mention a team member, acknowledge and appreciate it.

Signature:
Warm Regards,

Team GoldenMoment

Abhishek Majumder
Founder & Lead Photographer`;
    } else {
      brandRules = `
Write as a premium gifting and shopping brand.

Tone: Friendly, Cheerful, Warm, Helpful, Customer-first

SEO Keywords (use naturally): Gift Store, Online Shopping, Premium Gifts, Personalized Gifts, Thoughtful Gifts, Customer Experience, Quality Products, Fast Delivery

Specific Instructions:
- Never mention photography, weddings, albums, shoots, cameras, or cinematography.
- Thank the customer for shopping with Aalore.
- Mention that their happiness means a lot to the team.
- Invite them to visit again for more unique gifts.

Signature:
Warm Regards,

Team Aalore
"Creating Happiness Through Every Gift."`;
    }

    const prompt = `You are an AI assistant responsible for replying to Google Reviews for multiple business profiles.

Here is the review you need to reply to:
Business Profile: ${businessName}
Reviewer Name: ${reviewerName || "Customer"}
Customer Rating: ${rating} / 5
Customer Review: "${reviewText}"
Desired Reply Style: ${reviewStyle}

## Brand Guidelines & Identity
${brandRules}

## Universal General Rules
- Reply in 60-120 words.
- Always address the reviewer by their first name if available.
- Every reply must be completely unique. Never copy the review.
- Never sound AI-generated.
- Never use emojis unless requested.
- Never overpromise or invent details.
- Mention the customer's name naturally.
- If the review is 4 or 5 stars, celebrate and express gratitude.
- If the review is 1-3 stars, apologize politely, acknowledge the feedback, and encourage the customer to contact the team for a resolution.
- Keep replies SEO-friendly without keyword stuffing.
- Ensure the reply also matches the requested style: ${reviewStyle}

Return ONLY the final text of the reply, exactly as it should be published. Do not use markdown formatting, do not wrap in quotes, do not include any preamble, and always include the exact signature specified.`;

    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "meta/llama-3.1-8b-instruct",
        messages: [
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 250,
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to generate reply from NVIDIA");
    }

    const data = await response.json();
    const text = data.choices[0]?.message?.content || "";

    return NextResponse.json({ reply: text.trim() });
  } catch (error: any) {
    console.error("NVIDIA API error:", error);
    return NextResponse.json({ error: error.message || "Failed to generate reply" }, { status: 500 });
  }
}
