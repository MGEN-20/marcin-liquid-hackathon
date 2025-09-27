import { NextRequest, NextResponse } from "next/server";
import { fetchTranscriptSchema } from "@/lib/validations";
import { apifyClient } from "@/lib/apify";
import { db } from "@/lib/db";
import type { APIResponse, Transcript } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = fetchTranscriptSchema.parse(body);

    console.log("Fetching transcript for video:", validatedData.videoUrl);

    // Check if transcript already exists
    const existingTranscript = await db.transcript.findUnique({
      where: { videoId: validatedData.videoId }
    });

    if (existingTranscript) {
      console.log("Transcript already exists for video:", validatedData.videoId);
      const response: APIResponse<{ transcript: Transcript }> = {
        success: true,
        data: { transcript: existingTranscript }
      };
      return NextResponse.json(response, { status: 200 });
    }

    // Verify the video exists in our database
    const video = await db.video.findUnique({
      where: { id: validatedData.videoId }
    });

    if (!video) {
      return NextResponse.json({
        success: false,
        error: "Video not found in database"
      } as APIResponse, { status: 404 });
    }

    console.log("Calling Apify to fetch transcript...");

    // Call Apify Actor B to get video transcript
    const transcriptText = await apifyClient.fetchVideoTranscript(validatedData.videoUrl);

    if (!transcriptText || transcriptText.trim().length === 0) {
      return NextResponse.json({
        success: false,
        error: "No transcript available for this video"
      } as APIResponse, { status: 404 });
    }

    console.log(`Retrieved transcript with ${transcriptText.length} characters`);

    // Store transcript in database
    const newTranscript = await db.transcript.create({
      data: {
        videoId: validatedData.videoId,
        text: transcriptText,
      },
    });

    console.log("Stored transcript for video:", video.title);

    const response: APIResponse<{
      transcript: Transcript;
      videoTitle: string;
      transcriptLength: number;
    }> = {
      success: true,
      data: {
        transcript: newTranscript,
        videoTitle: video.title,
        transcriptLength: transcriptText.length,
      }
    };

    return NextResponse.json(response, { status: 201 });

  } catch (error) {
    console.error("Transcript fetching error:", error);

    let errorMessage = "Failed to fetch video transcript";
    if (error instanceof Error) {
      errorMessage = error.message;
    }

    // Check for specific Apify errors
    if (errorMessage.includes("APIFY_ACTOR_B_ID is not configured")) {
      errorMessage = "Transcript service is not properly configured. Please contact support.";
    }

    const response: APIResponse = {
      success: false,
      error: errorMessage
    };

    return NextResponse.json(response, { status: 500 });
  }
}