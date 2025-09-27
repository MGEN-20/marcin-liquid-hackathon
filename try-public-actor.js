const axios = require('axios');

const APIFY_BASE_URL = "https://api.apify.com/v2";
const APIFY_TOKEN = process.env.APIFY_TOKEN || "your-apify-token-here";

async function findAndTestYouTubeScraper() {
  console.log("Looking for working YouTube scrapers...\n");

  try {
    // Search for YouTube scrapers
    const searchResponse = await axios.get(
      `${APIFY_BASE_URL}/store?search=youtube&limit=10`,
      {
        headers: {
          Authorization: `Bearer ${APIFY_TOKEN}`,
        },
      }
    );

    const actors = searchResponse.data.data.items;
    console.log("Found YouTube scrapers:");
    actors.forEach(actor => {
      console.log(`- ${actor.id}: ${actor.title}`);
    });

    // Test with a well-known YouTube scraper - the official one
    const testActorId = "streamers/youtube-scraper"; // This is different from channel-scraper

    console.log(`\n=== Testing ${testActorId} ===`);

    const input = {
      startUrls: [
        { url: "https://www.youtube.com/@lexfridman" }
      ],
      maxResults: 3
    };

    console.log("Input:", JSON.stringify(input, null, 2));

    const response = await axios.post(
      `${APIFY_BASE_URL}/acts/${testActorId}/runs`,
      { input },
      {
        headers: {
          Authorization: `Bearer ${APIFY_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("✅ SUCCESS! Run started with ID:", response.data.data.id);
    return testActorId;

  } catch (error) {
    console.log("❌ Search/Test failed:");
    if (error.response) {
      console.log("Status:", error.response.status);
      console.log("Error:", error.response.data);
    } else {
      console.log("Error:", error.message);
    }

    // Try a few more known actor IDs
    const knownActors = [
      "streamers/youtube-scraper",
      "apidojo/youtube-scraper",
      "epctex/youtube-scraper"
    ];

    for (const actorId of knownActors) {
      console.log(`\n=== Trying known actor: ${actorId} ===`);

      try {
        const response = await axios.post(
          `${APIFY_BASE_URL}/acts/${actorId}/runs`,
          {
            input: {
              startUrls: [{ url: "https://www.youtube.com/@lexfridman" }],
              maxResults: 3
            }
          },
          {
            headers: {
              Authorization: `Bearer ${APIFY_TOKEN}`,
              "Content-Type": "application/json",
            },
          }
        );

        console.log("✅ SUCCESS! Run started with ID:", response.data.data.id);
        console.log("Working actor ID:", actorId);
        return actorId;

      } catch (actorError) {
        console.log("Failed:");
        if (actorError.response) {
          console.log("Status:", actorError.response.status);
          if (actorError.response.data) {
            console.log("Error:", actorError.response.data.error?.message || actorError.response.data);
          }
        }
      }
    }
  }
}

findAndTestYouTubeScraper();