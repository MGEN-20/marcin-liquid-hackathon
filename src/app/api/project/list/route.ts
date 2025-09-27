import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { APIResponse, ProjectWithStats } from "@/types";

export async function GET() {
  try {
    // In production, you'd get the user from auth
    // For now, we'll get the default demo user
    let user = await db.user.findFirst({
      where: { email: "demo@example.com" }
    });

    if (!user) {
      user = await db.user.create({
        data: {
          email: "demo@example.com"
        }
      });
    }

    // Fetch all projects for the user with video counts
    const projects = await db.project.findMany({
      where: {
        userId: user.id
      },
      include: {
        videos: {
          select: {
            id: true,
            channelUrl: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform projects to include channel and video counts
    const projectsWithCounts = projects.map(project => {
      const uniqueChannels = new Set(project.videos.map(v => v.channelUrl));

      return {
        id: project.id,
        userId: project.userId,
        title: project.title,
        description: project.description,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        channelCount: uniqueChannels.size,
        videoCount: project.videos.length
      };
    });

    const response: APIResponse<ProjectWithStats[]> = {
      success: true,
      data: projectsWithCounts
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error("Failed to fetch projects:", error);

    const response: APIResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch projects"
    };

    return NextResponse.json(response, { status: 500 });
  }
}