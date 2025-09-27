import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { APIResponse, Video } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const projectId = resolvedParams.id;

    // Fetch all videos for this project from database
    const videos = await db.video.findMany({
      where: {
        projectId: projectId
      },
      orderBy: {
        date: 'desc'
      }
    });

    const response: APIResponse<Video[]> = {
      success: true,
      data: videos
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error("Failed to fetch project videos:", error);

    const response: APIResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch videos"
    };

    return NextResponse.json(response, { status: 500 });
  }
}