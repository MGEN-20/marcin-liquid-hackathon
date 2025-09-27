import { db } from "../src/lib/db";
import * as fs from "fs";
import * as path from "path";

interface TranscriptSegment {
  start: string;
  dur: string;
  text?: string;
}

interface TranscriptData {
  data: TranscriptSegment[];
}

async function pushTranscriptData() {
  try {
    // Read the transcript file
    const transcriptPath = path.join(__dirname, "../transcripts.json");
    const transcriptContent = fs.readFileSync(transcriptPath, "utf-8");
    const transcripts: TranscriptData[] = JSON.parse(transcriptContent);
    
    if (!transcripts || transcripts.length === 0) {
      console.log("No transcript data found");
      return;
    }

    // Based on the content (T-Rex, dinosaurs), this appears to be Dave Hone's video
    const daveHoneVideoId = "-Qm1_On71Oo";
    
    // Find the video in the database
    const video = await db.video.findFirst({
      where: { videoId: daveHoneVideoId }
    });

    if (!video) {
      console.log(`❌ Video with ID ${daveHoneVideoId} not found. Please run push-youtube-data.ts first.`);
      return;
    }

    console.log(`Found video: ${video.title}`);

    // Check if transcript already exists
    const existingTranscript = await db.transcript.findUnique({
      where: { videoId: video.id }
    });

    if (existingTranscript) {
      console.log("Transcript already exists for this video");
      return;
    }

    // Process the transcript data
    const transcriptData = transcripts[0];
    
    // Combine all text segments into one string
    const fullText = transcriptData.data
      .filter(segment => segment.text) // Only segments with text
      .map(segment => segment.text)
      .join(" ")
      .replace(/\n/g, " ") // Replace newlines with spaces
      .replace(/\s+/g, " ") // Replace multiple spaces with single space
      .trim();

    if (!fullText) {
      console.log("No text content found in transcript");
      return;
    }

    // Create the transcript
    const createdTranscript = await db.transcript.create({
      data: {
        videoId: video.id,
        text: fullText
      }
    });

    console.log(`✅ Created transcript for video: ${video.title}`);
    console.log(`📝 Transcript length: ${fullText.length} characters`);
    console.log(`🎬 Video duration: ${video.duration}`);
    
  } catch (error) {
    console.error("❌ Error pushing transcript data:", error);
  } finally {
    await db.$disconnect();
  }
}

pushTranscriptData();
