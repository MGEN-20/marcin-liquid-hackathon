const { PrismaClient } = require("@prisma/client");

const db = new PrismaClient();

async function addLexVideosToAllProjects() {
  try {
    console.log("🚀 Adding Lex Fridman videos to all projects...");
    
    // Get all projects
    const projects = await db.project.findMany();
    console.log(`📁 Found ${projects.length} projects`);
    
    // Get all Lex Fridman videos from the first project (they're already there)
    const lexVideos = await db.video.findMany({
      where: {
        channelName: "Lex Fridman"
      }
    });
    
    console.log(`🎥 Found ${lexVideos.length} Lex Fridman videos`);
    
    if (lexVideos.length === 0) {
      console.log("❌ No Lex Fridman videos found. Run push-data.js first.");
      return;
    }
    
    // For each project, ensure it has all Lex videos
    for (const project of projects) {
      console.log(`\n📂 Processing project: ${project.title}`);
      
      for (const lexVideo of lexVideos) {
        try {
          // Check if this video already exists in this project
          const existingVideo = await db.video.findFirst({
            where: {
              projectId: project.id,
              videoId: lexVideo.videoId
            }
          });
          
          if (existingVideo) {
            console.log(`  ⏭️  Video already exists: ${lexVideo.title.substring(0, 50)}...`);
            continue;
          }
          
          // Create a copy of the video for this project
          await db.video.create({
            data: {
              projectId: project.id,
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
          
          console.log(`  ✅ Added: ${lexVideo.title.substring(0, 50)}...`);
          
        } catch (error) {
          // Skip if URL constraint fails (video already exists)
          if (error.code === 'P2002') {
            console.log(`  ⏭️  Video URL already exists: ${lexVideo.title.substring(0, 50)}...`);
          } else {
            console.error(`  ❌ Error adding video: ${error.message}`);
          }
        }
      }
    }
    
    console.log("\n🎉 Finished adding Lex Fridman videos to all projects!");
    
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await db.$disconnect();
  }
}

addLexVideosToAllProjects();
