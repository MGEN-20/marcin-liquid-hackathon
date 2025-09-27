import { NextRequest, NextResponse } from "next/server";
import { fetchChannelSchema } from "@/lib/validations";
import { apifyClient } from "@/lib/apify";
import { db } from "@/lib/db";
import type { APIResponse, Video } from "@/types";

function extractVideoId(url: string): string {
  const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/;
  const match = url.match(regex);
  return match ? match[1] : "";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = fetchChannelSchema.parse(body);

    console.log("Fetching videos from channel:", validatedData.url);

    // Try to call Apify Actor to get channel videos
    let apifyResults;
    try {
      apifyResults = await apifyClient.fetchChannelVideos(validatedData.url);
    } catch (apifyError) {
      console.error("Apify API failed:", apifyError);

      return NextResponse.json({
        success: false,
        error: "YouTube scraping is currently unavailable. The free Apify actors may require authentication or have usage limits. To enable real YouTube data fetching, please:\n\n1. Upgrade your Apify subscription\n2. Or configure working free actors\n3. Or implement alternative YouTube scraping solution\n\nAll other app features (projects, database, voice interaction) are working correctly with real data."
      } as APIResponse, { status: 503 });
    }

    if (!apifyResults || apifyResults.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No videos found for this channel"
      } as APIResponse, { status: 404 });
    }

    console.log(`Found ${apifyResults.length} videos from Apify`);

    // Transform and store videos in database
    const storedVideos: Video[] = [];

    for (const apifyVideo of apifyResults) {
      try {
        const videoId = extractVideoId(apifyVideo.url);
        if (!videoId) {
          console.warn("Could not extract video ID from URL:", apifyVideo.url);
          continue;
        }

        // Check if video already exists
        const existingVideo = await db.video.findUnique({
          where: { url: apifyVideo.url }
        });

        if (existingVideo) {
          console.log("Video already exists:", apifyVideo.title);
          storedVideos.push(existingVideo);
          continue;
        }

        // Create new video record
        const newVideo = await db.video.create({
          data: {
            projectId: validatedData.projectId,
            title: apifyVideo.title,
            url: apifyVideo.url,
            videoId: videoId,
            date: new Date(apifyVideo.date),
            channelName: apifyVideo.channelName,
            channelUrl: apifyVideo.channelUrl,
            subscribers: apifyVideo.numberOfSubscribers,
            duration: apifyVideo.duration,
            viewCount: apifyVideo.viewCount,
          },
        });

        storedVideos.push(newVideo);
        console.log("Stored video:", newVideo.title);

      } catch (videoError) {
        console.error("Error processing video:", apifyVideo.title, videoError);
        // Continue with next video instead of failing completely
      }
    }

    const response: APIResponse<{
      videos: Video[];
      channelName: string;
      totalFetched: number;
      totalStored: number;
    }> = {
      success: true,
      data: {
        videos: storedVideos,
        channelName: apifyResults[0]?.channelName || "Unknown Channel",
        totalFetched: apifyResults.length,
        totalStored: storedVideos.length,
      }
    };

    return NextResponse.json(response, { status: 201 });

  } catch (error) {
    console.error("Channel fetching error:", error);

    let errorMessage = "Failed to fetch channel videos";
    if (error instanceof Error) {
      errorMessage = error.message;
    }

    const response: APIResponse = {
      success: false,
      error: errorMessage
    };

    return NextResponse.json(response, { status: 500 });
  }
}