import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { APIResponse, Video, Transcript } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; videoId: string }> }
) {
  try {
    const resolvedParams = await params;
    const { id: projectId, videoId } = resolvedParams;

    // Fetch video from database with transcripts
    const video = await db.video.findFirst({
      where: {
        id: videoId,
        projectId: projectId
      },
      include: {
        transcripts: true
      }
    });

    if (!video) {
      return NextResponse.json({
        success: false,
        error: "Video not found"
      } as APIResponse, { status: 404 });
    }

    const response: APIResponse<{
      video: Video;
      transcript?: Transcript;
    }> = {
      success: true,
      data: {
        video: video as Video,
        transcript: video.transcripts?.[0] as Transcript | undefined
      }
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error("Failed to fetch video:", error);

    const response: APIResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch video"
    };

    return NextResponse.json(response, { status: 500 });
  }
}