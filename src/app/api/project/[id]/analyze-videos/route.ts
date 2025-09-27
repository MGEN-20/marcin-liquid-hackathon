import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sambaNovaClient } from "@/lib/sambanova";
import type { APIResponse } from "@/types";

interface VideoAnalysis {
  videoId: string;
  title: string;
  relevanceScore: number;
  justification: string;
  keyTopics: string[];
  hasTranscript: boolean;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const projectId = resolvedParams.id;

    // Get project details
    const project = await db.project.findUnique({
      where: { id: projectId }
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    // Get all videos for this project with their transcripts
    const videos = await db.video.findMany({
      where: { projectId },
      include: {
        transcripts: true
      },
      orderBy: { date: 'desc' }
    });

    console.log(`🔍 Analyzing ${videos.length} videos for project: ${project.title}`);

    const analyses: VideoAnalysis[] = [];

    // Analyze each video
    for (const video of videos) {
      try {
        const transcript = video.transcripts[0];
        const hasTranscript = !!transcript;
        
        let analysis;
        
        if (hasTranscript && transcript.text) {
          // Use SambaNova to analyze transcript relevance
          console.log(`🤖 Analyzing: ${video.title.substring(0, 50)}...`);
          
          analysis = await sambaNovaClient.analyzeTranscriptRelevance(
            transcript.text,
            video.title,
            project.description
          );
        } else {
          // Fallback analysis based on title only
          console.log(`📝 No transcript, analyzing title only: ${video.title.substring(0, 50)}...`);
          
          const projectWords = project.description.toLowerCase().split(/\s+/);
          const titleWords = video.title.toLowerCase();
          
          let matchCount = 0;
          const matchedTopics: string[] = [];
          
          for (const word of projectWords) {
            if (word.length > 3 && titleWords.includes(word)) {
              matchCount++;
              matchedTopics.push(word);
            }
          }
          
          const fallbackScore = Math.min(0.8, matchCount / Math.max(1, projectWords.length));
          
          analysis = {
            relevanceScore: fallbackScore,
            justification: hasTranscript 
              ? "Analysis based on video title. Transcript available but empty."
              : "Analysis based on video title only. No transcript available for deeper analysis.",
            keyTopics: matchedTopics.slice(0, 5)
          };
        }

        analyses.push({
          videoId: video.id,
          title: video.title,
          relevanceScore: analysis.relevanceScore,
          justification: analysis.justification,
          keyTopics: analysis.keyTopics,
          hasTranscript
        });

      } catch (error) {
        console.error(`❌ Error analyzing video ${video.title}:`, error);
        
        // Add fallback analysis
        analyses.push({
          videoId: video.id,
          title: video.title,
          relevanceScore: 0.5,
          justification: "Analysis failed. Using default relevance score.",
          keyTopics: [],
          hasTranscript: !!video.transcripts[0]
        });
      }
    }

    // Sort by relevance score (highest first)
    analyses.sort((a, b) => b.relevanceScore - a.relevanceScore);

    console.log(`✅ Completed analysis for ${analyses.length} videos`);

    const response: APIResponse<VideoAnalysis[]> = {
      success: true,
      data: analyses
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error("Failed to analyze videos:", error);

    const response: APIResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to analyze videos"
    };

    return NextResponse.json(response, { status: 500 });
  }
}
