import { NextResponse } from "next/server";

export async function POST() {
  try {
    // In a production environment, you'd validate the user's authentication here
    // For now, we'll generate a temporary access token using Hume's API

    const response = await fetch("https://api.hume.ai/oauth2-cc/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: process.env.HUME_API_KEY || "",
        client_secret: process.env.HUME_SECRET_KEY || "",
      }),
    });

    if (!response.ok) {
      throw new Error(`Token request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    return NextResponse.json({
      success: true,
      accessToken: data.access_token,
      expiresIn: data.expires_in,
    });

  } catch (error) {
    console.error("Hume token generation error:", error);

    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to generate access token"
    }, { status: 500 });
  }
}