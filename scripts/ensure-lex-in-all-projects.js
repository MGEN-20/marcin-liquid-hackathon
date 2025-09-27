const { PrismaClient } = require("@prisma/client");

const db = new PrismaClient();

async function addLexFridmanVideosToProject(projectId) {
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
      } catch (error) {
        // Skip if URL already exists (P2002 is unique constraint violation)
        if (error.code !== 'P2002') {
          console.error(`  ❌ Error adding Lex video ${lexVideo.title}:`, error.message);
        }
      }
    }

    return addedCount;

  } catch (error) {
    console.error("Error adding Lex Fridman videos to project:", error);
    return 0;
  }
}

async function ensureAllProjectsHaveLexVideos() {
  try {
    console.log("🚀 Ensuring all projects have Lex Fridman videos...");
    
    const projects = await db.project.findMany();
    console.log(`📁 Found ${projects.length} projects`);
    
    let totalAdded = 0;
    
    for (const project of projects) {
      console.log(`\n📂 Processing project: ${project.title}`);
      const addedCount = await addLexFridmanVideosToProject(project.id);
      
      if (addedCount > 0) {
        console.log(`  ✅ Added ${addedCount} Lex Fridman videos`);
        totalAdded += addedCount;
      } else {
        console.log(`  ⏭️  Project already has all Lex Fridman videos`);
      }
    }
    
    console.log(`\n🎉 Finished! Added ${totalAdded} videos total across all projects`);
    
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await db.$disconnect();
  }
}

ensureAllProjectsHaveLexVideos();
