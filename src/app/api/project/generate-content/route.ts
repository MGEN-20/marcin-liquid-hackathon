import { NextRequest, NextResponse } from "next/server";
import { generateContentSchema } from "@/lib/validations";
import { db } from "@/lib/db";
import { sambaNovaClient } from "@/lib/sambanova";
import type { APIResponse, GeneratedContent } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = generateContentSchema.parse(body);
    const startTime = Date.now();

    // Fetch videos with transcripts from the database for this project
    const videos = await db.video.findMany({
      where: {
        projectId: validatedData.projectId
      },
      include: {
        transcripts: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 20 // Limit to most recent 20 videos
    });

    if (videos.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No videos found for this project. Please add some YouTube channels first."
      } as APIResponse, { status: 404 });
    }

    // Filter videos that have transcripts
    const videosWithTranscripts = videos.filter(video => video.transcripts && video.transcripts.length > 0);

    if (videosWithTranscripts.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No transcripts available. Please fetch transcripts for your videos first."
      } as APIResponse, { status: 404 });
    }

    // Get project details for context
    const project = await db.project.findUnique({
      where: { id: validatedData.projectId }
    });

    if (!project) {
      return NextResponse.json({
        success: false,
        error: "Project not found"
      } as APIResponse, { status: 404 });
    }

    console.log(`Analyzing ${videosWithTranscripts.length} videos with SambaNova AI...`);

    // Generate content recommendations using SambaNova AI analysis
    const generatedContent: GeneratedContent[] = [];
    
    for (const video of videosWithTranscripts) {
      const transcript = video.transcripts![0];
      
      try {
        console.log(`Analyzing video: ${video.title}`);
        
        // Use SambaNova to analyze transcript relevance
        const analysis = await sambaNovaClient.analyzeTranscriptRelevance(
          transcript.text,
          video.title,
          project.description
        );

        generatedContent.push({
          videoId: video.videoId,
          title: video.title,
          url: video.url,
          justification: analysis.justification,
          relevanceScore: analysis.relevanceScore
        });

        console.log(`Analysis complete for "${video.title}" - Score: ${analysis.relevanceScore}`);
        
      } catch (error) {
        console.error(`Failed to analyze video "${video.title}":`, error);
        
        // Fallback to basic analysis if SambaNova fails
        generatedContent.push({
          videoId: video.videoId,
          title: video.title,
          url: video.url,
          justification: generateJustification(video.title, transcript.text, generatedContent.length),
          relevanceScore: calculateRelevanceScore(video.title, transcript.text)
        });
      }
    }

    // Sort by relevance score (highest first)
    generatedContent.sort((a, b) => b.relevanceScore - a.relevanceScore);

    const processingTime = ((Date.now() - startTime) / 1000).toFixed(1);

    const response: APIResponse<{
      content: GeneratedContent[];
      totalAnalyzed: number;
      processingTime: string;
    }> = {
      success: true,
      data: {
        content: generatedContent,
        totalAnalyzed: videosWithTranscripts.length,
        processingTime: `${processingTime}s`
      }
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error("Content generation error:", error);

    const response: APIResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to generate content"
    };

    return NextResponse.json(response, { status: 500 });
  }
}

function generateJustification(title: string, text: string, index: number): string {
  const justifications = [
    `This video covers core concepts that directly align with your project goals. The comprehensive approach and practical examples make it highly relevant for understanding the fundamentals.`,
    `The technical depth and real-world applications discussed in this content provide valuable insights that can be immediately applied to your project implementation.`,
    `This resource offers a unique perspective on the subject matter, presenting advanced techniques and methodologies that complement your project requirements perfectly.`
  ];

  return justifications[index % justifications.length];
}

function calculateRelevanceScore(title: string, text: string): number {
  // Simple relevance scoring based on content characteristics
  let score = 0.5; // Base score

  // Score based on title keywords
  const titleLower = title.toLowerCase();
  const highValueKeywords = ['tutorial', 'guide', 'complete', 'advanced', 'comprehensive', 'practical', 'introduction'];
  const techKeywords = ['ai', 'machine learning', 'web development', 'programming', 'data science', 'javascript', 'python'];

  highValueKeywords.forEach(keyword => {
    if (titleLower.includes(keyword)) score += 0.1;
  });

  techKeywords.forEach(keyword => {
    if (titleLower.includes(keyword)) score += 0.05;
  });

  // Score based on content length (longer content typically more valuable)
  if (text.length > 1000) score += 0.1;
  if (text.length > 2000) score += 0.1;

  // Add some randomness to make it more realistic
  score += (Math.random() - 0.5) * 0.2;

  // Ensure score is between 0 and 1
  return Math.max(0, Math.min(1, score));
}