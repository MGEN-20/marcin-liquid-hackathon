const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

const db = new PrismaClient();

const youtubeData = [
  {
    "title": "Norman Ohler: Hitler, Nazis, Drugs, WW2, Blitzkrieg, LSD, MKUltra & CIA | Lex Fridman Podcast #481",
    "id": "SvKv7D4pBjE",
    "url": "https://www.youtube.com/watch?v=SvKv7D4pBjE",
    "viewCount": 458088,
    "date": "8 days ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "4:25:45"
  },
  {
    "title": "Dave Hone: T-Rex, Dinosaurs, Extinction, Evolution, and Jurassic Park | Lex Fridman Podcast #480",
    "id": "-Qm1_On71Oo",
    "url": "https://www.youtube.com/watch?v=-Qm1_On71Oo",
    "viewCount": 437067,
    "date": "3 weeks ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "3:36:26"
  },
  {
    "title": "Dave Plummer: Programming, Autism, and Old-School Microsoft Stories | Lex Fridman Podcast #479",
    "id": "HsLgZzgpz9Y",
    "url": "https://www.youtube.com/watch?v=HsLgZzgpz9Y",
    "viewCount": 204609,
    "date": "4 weeks ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "1:50:29"
  },
  {
    "title": "Scott Horton: The Case Against War and the Military Industrial Complex | Lex Fridman Podcast #478",
    "id": "jdCKiEJpwf4",
    "url": "https://www.youtube.com/watch?v=jdCKiEJpwf4",
    "viewCount": 597501,
    "date": "1 month ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "10:26:31"
  },
  {
    "title": "Keyu Jin: China's Economy, Tariffs, Trade, Trump, Communism & Capitalism | Lex Fridman Podcast #477",
    "id": "y3yAVZk3tyA",
    "url": "https://www.youtube.com/watch?v=y3yAVZk3tyA",
    "viewCount": 662022,
    "date": "1 month ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "1:49:30"
  },
  {
    "title": "Jack Weatherford: Genghis Khan and the Mongol Empire | Lex Fridman Podcast #476",
    "id": "U1H1Ob7jk8Q",
    "url": "https://www.youtube.com/watch?v=U1H1Ob7jk8Q",
    "viewCount": 694870,
    "date": "1 month ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "4:30:02"
  },
  {
    "title": "Demis Hassabis: Future of AI, Simulating Reality, Physics and Video Games | Lex Fridman Podcast #475",
    "id": "-HzgcbRXUK8",
    "url": "https://www.youtube.com/watch?v=-HzgcbRXUK8",
    "viewCount": 1109475,
    "date": "2 months ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "2:28:15"
  },
  {
    "title": "DHH: Future of Programming, AI, Ruby on Rails, Productivity & Parenting | Lex Fridman Podcast #474",
    "id": "vagyIcmIGOQ",
    "url": "https://www.youtube.com/watch?v=vagyIcmIGOQ",
    "viewCount": 972262,
    "date": "2 months ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "6:08:48"
  },
  {
    "title": "Iran War Debate: Nuclear Weapons, Trump, Peace, Power & the Middle East | Lex Fridman Podcast #473",
    "id": "gtmJi8LbAts",
    "url": "https://www.youtube.com/watch?v=gtmJi8LbAts",
    "viewCount": 612707,
    "date": "3 months ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "4:05:16"
  },
  {
    "title": "Terence Tao: Hardest Problems in Mathematics, Physics & the Future of AI | Lex Fridman Podcast #472",
    "id": "HUkBz-cdB-k",
    "url": "https://www.youtube.com/watch?v=HUkBz-cdB-k",
    "viewCount": 1390021,
    "date": "3 months ago",
    "channelName": "Lex Fridman",
    "channelUrl": "https://www.youtube.com/channel/UCSHZKyawb77ixDdsGog4iWA",
    "numberOfSubscribers": 4820000,
    "duration": "3:14:34"
  }
];

function parseRelativeDate(dateStr) {
  const now = new Date();
  const lowerStr = dateStr.toLowerCase();
  
  if (lowerStr.includes('day')) {
    const days = parseInt(lowerStr.match(/\d+/)?.[0] || '0');
    return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  } else if (lowerStr.includes('week')) {
    const weeks = parseInt(lowerStr.match(/\d+/)?.[0] || '0');
    return new Date(now.getTime() - weeks * 7 * 24 * 60 * 60 * 1000);
  } else if (lowerStr.includes('month')) {
    const months = parseInt(lowerStr.match(/\d+/)?.[0] || '0');
    const date = new Date(now);
    date.setMonth(date.getMonth() - months);
    return date;
  }
  
  return now; // fallback
}

async function pushYouTubeData() {
  try {
    console.log("🚀 Starting YouTube data push...");
    
    // First, we need a project to associate videos with
    let project = await db.project.findFirst();
    
    if (!project) {
      // Create a default user first
      let user = await db.user.findFirst();
      if (!user) {
        user = await db.user.create({
          data: {
            email: 'default@example.com'
          }
        });
        console.log(`✅ Created default user: ${user.email}`);
      }
      
      // Create a default project
      project = await db.project.create({
        data: {
          userId: user.id,
          title: 'Lex Fridman Podcast Videos',
          description: 'Collection of Lex Fridman podcast videos'
        }
      });
      console.log(`✅ Created project: ${project.title}`);
    }

    console.log(`📁 Using project: ${project.title} (${project.id})`);

    // Insert videos
    for (const video of youtubeData) {
      try {
        const existingVideo = await db.video.findUnique({
          where: { url: video.url }
        });

        if (existingVideo) {
          console.log(`⏭️  Video already exists: ${video.title}`);
          continue;
        }

        const createdVideo = await db.video.create({
          data: {
            projectId: project.id,
            title: video.title,
            url: video.url,
            videoId: video.id,
            date: parseRelativeDate(video.date),
            channelName: video.channelName,
            channelUrl: video.channelUrl,
            subscribers: video.numberOfSubscribers,
            duration: video.duration,
            viewCount: video.viewCount
          }
        });

        console.log(`✅ Created video: ${createdVideo.title}`);
      } catch (error) {
        console.error(`❌ Error creating video ${video.title}:`, error.message);
      }
    }

    console.log('🎉 Finished pushing YouTube data!');
    return true;
  } catch (error) {
    console.error('❌ Error:', error);
    return false;
  }
}

async function pushTranscriptData() {
  try {
    console.log("🚀 Starting transcript data push...");
    
    // Read the transcript file
    const transcriptPath = path.join(__dirname, "../transcripts.json");
    
    if (!fs.existsSync(transcriptPath)) {
      console.log("❌ transcripts.json file not found");
      return false;
    }
    
    const transcriptContent = fs.readFileSync(transcriptPath, "utf-8");
    const transcripts = JSON.parse(transcriptContent);
    
    if (!transcripts || transcripts.length === 0) {
      console.log("❌ No transcript data found");
      return false;
    }

    // Based on the content (T-Rex, dinosaurs), this appears to be Dave Hone's video
    const daveHoneVideoId = "-Qm1_On71Oo";
    
    // Find the video in the database
    const video = await db.video.findFirst({
      where: { videoId: daveHoneVideoId }
    });

    if (!video) {
      console.log(`❌ Video with ID ${daveHoneVideoId} not found. Please run YouTube data push first.`);
      return false;
    }

    console.log(`📹 Found video: ${video.title}`);

    // Check if transcript already exists
    const existingTranscript = await db.transcript.findUnique({
      where: { videoId: video.id }
    });

    if (existingTranscript) {
      console.log("⏭️  Transcript already exists for this video");
      return true;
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
      console.log("❌ No text content found in transcript");
      return false;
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
    
    return true;
  } catch (error) {
    console.error("❌ Error pushing transcript data:", error);
    return false;
  }
}

async function main() {
  try {
    console.log("🎯 Starting data push process...\n");
    
    // Push YouTube data first
    const youtubeSuccess = await pushYouTubeData();
    console.log("");
    
    // Then push transcript data
    if (youtubeSuccess) {
      await pushTranscriptData();
    }
    
    console.log("\n🏁 Data push process completed!");
  } catch (error) {
    console.error("❌ Fatal error:", error);
  } finally {
    await db.$disconnect();
  }
}

main();
