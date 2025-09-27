import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { APIResponse } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const projectId = resolvedParams.id;

    // Fetch unique channels for this project with video counts
    const videos = await db.video.findMany({
      where: {
        projectId: projectId
      },
      select: {
        channelUrl: true,
        channelName: true,
        createdAt: true,
      }
    });

    // Group by channel and count videos
    const channelMap = new Map();

    videos.forEach(video => {
      const key = video.channelUrl;
      if (!channelMap.has(key)) {
        channelMap.set(key, {
          id: `channel-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          projectId,
          url: video.channelUrl,
          name: video.channelName,
          createdAt: video.createdAt,
          videoCount: 0
        });
      }
      channelMap.get(key).videoCount++;
    });

    const channels = Array.from(channelMap.values());

    const response: APIResponse<typeof channels> = {
      success: true,
      data: channels
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error("Failed to fetch project channels:", error);

    const response: APIResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch channels"
    };

    return NextResponse.json(response, { status: 500 });
  }
}