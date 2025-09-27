import { NextRequest, NextResponse } from "next/server";
import { createProjectSchema } from "@/lib/validations";
import { db } from "@/lib/db";
import type { APIResponse, Project, HumeResponse, SambaResponse } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const validatedData = createProjectSchema.parse(body);

    // Create or get a default user (in production, you'd get this from auth)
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

    // Create project in database
    const project = await db.project.create({
      data: {
        userId: user.id,
        title: validatedData.title,
        description: validatedData.description,
      },
    });

    // If Hume AI data was provided (from voice input), use it
    const humeResponse: HumeResponse = body.humeData ? {
      transcription: body.humeData.transcription,
      emotions: body.humeData.emotions
    } : {
      transcription: {
        text: validatedData.description,
        confidence: 0.95,
        duration: 5.2
      },
      emotions: {
        curiosity: 0.8,
        engagement: 0.9
      }
    };

    // Generate Samba AI response (mock for now)
    const sambaResponse: SambaResponse = {
      text: `Great project idea! I understand you want to ${validatedData.description.substring(0, 100)}${validatedData.description.length > 100 ? '...' : ''}. Let me help you create this project and find relevant content.`,
    };

    const response: APIResponse<{
      project: Project;
      hume: HumeResponse;
      samba: SambaResponse;
    }> = {
      success: true,
      data: {
        project,
        hume: humeResponse,
        samba: sambaResponse
      }
    };

    return NextResponse.json(response, { status: 201 });

  } catch (error) {
    console.error("Project creation error:", error);

    const response: APIResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create project"
    };

    return NextResponse.json(response, { status: 400 });
  }
}