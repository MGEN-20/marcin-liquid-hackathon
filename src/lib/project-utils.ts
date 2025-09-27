import { db } from "./db";

/**
 * Adds all Lex Fridman videos to a project
 * @param projectId - The ID of the project to add videos to
 * @returns Promise<number> - Number of videos added
 */
export async function addLexFridmanVideosToProject(projectId: string): Promise<number> {
  try {
    // Get all unique Lex Fridman videos by videoId
    const allLexVideos = await db.video.findMany({
      where: {
        channelName: "Lex Fridman"
      },
      distinct: ['videoId']
    });

    if (allLexVideos.length === 0) {
      console.log("No Lex Fridman videos found in database");
      return 0;
    }

    let addedCount = 0;

    // Add each Lex video to the project
    for (const lexVideo of allLexVideos) {
      try {
        await db.video.create({
          data: {
            projectId: projectId,
            title: lexVideo.title,
            url: lexVideo.url,
            videoId: lexVideo.videoId,
            date: lexVideo.date,
            channelName: lexVideo.channelName,
            channelUrl: lexVideo.channelUrl,
            subscribers: lexVideo.subscribers,
            duration: lexVideo.duration,
            viewCount: lexVideo.viewCount
          }
        });
        addedCount++;
      } catch (error: any) {
        // Skip if URL already exists (P2002 is unique constraint violation)
        if (error.code !== 'P2002') {
          console.error(`Error adding Lex video ${lexVideo.title}:`, error);
        }
      }
    }

    console.log(`✅ Added ${addedCount} Lex Fridman videos to project ${projectId}`);
    return addedCount;

  } catch (error) {
    console.error("Error adding Lex Fridman videos to project:", error);
    return 0;
  }
}

/**
 * Ensures all existing projects have Lex Fridman videos
 * @returns Promise<void>
 */
export async function ensureAllProjectsHaveLexVideos(): Promise<void> {
  try {
    const projects = await db.project.findMany();
    
    for (const project of projects) {
      await addLexFridmanVideosToProject(project.id);
    }
    
    console.log(`✅ Ensured all ${projects.length} projects have Lex Fridman videos`);
  } catch (error) {
    console.error("Error ensuring all projects have Lex videos:", error);
  }
}
