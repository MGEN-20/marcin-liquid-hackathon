import axios from "axios";

const APIFY_BASE_URL = "https://api.apify.com/v2";
const APIFY_TOKEN = process.env.APIFY_API_TOKEN;
const ACTOR_A_ID = process.env.APIFY_ACTOR_A_ID; // Channel videos scraper
const ACTOR_B_ID = process.env.APIFY_ACTOR_B_ID; // Transcript scraper

export interface ApifyVideoResult {
  title: string;
  id: string;
  url: string;
  viewCount: number;
  date: string;
  channelName: string;
  channelUrl: string;
  numberOfSubscribers: number;
  duration: string;
}

export interface ApifyTranscriptResult {
  text: string;
  [key: string]: any; // Other fields we don't need
}

export class ApifyClient {
  private async runActor(actorId: string, input: any): Promise<any> {
    if (!APIFY_TOKEN) {
      throw new Error("APIFY_API_TOKEN is not configured");
    }

    try {
      // Start the actor run
      const runResponse = await axios.post(
        `${APIFY_BASE_URL}/acts/${actorId}/runs`,
        { input },
        {
          headers: {
            Authorization: `Bearer ${APIFY_TOKEN}`,
            "Content-Type": "application/json",
          },
        }
      );

      const runId = runResponse.data.data.id;

      // Wait for completion (polling)
      let status = "RUNNING";
      let attempts = 0;
      const maxAttempts = 60; // 5 minutes max wait

      while (status === "RUNNING" && attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds

        const statusResponse = await axios.get(
          `${APIFY_BASE_URL}/acts/${actorId}/runs/${runId}`,
          {
            headers: {
              Authorization: `Bearer ${APIFY_TOKEN}`,
            },
          }
        );

        status = statusResponse.data.data.status;
        attempts++;
      }

      if (status !== "SUCCEEDED") {
        throw new Error(`Actor run failed with status: ${status}`);
      }

      // Get the results
      const resultsResponse = await axios.get(
        `${APIFY_BASE_URL}/acts/${actorId}/runs/${runId}/dataset/items`,
        {
          headers: {
            Authorization: `Bearer ${APIFY_TOKEN}`,
          },
        }
      );

      return resultsResponse.data;
    } catch (error) {
      console.error("Apify API error:", error);

      // Log more detailed error information
      if (error instanceof Error && (error as any).response) {
        const response = (error as any).response;
        console.error("Response status:", response.status);
        console.error("Response data:", response.data);
        console.error("Request config:", {
          url: response.config?.url,
          method: response.config?.method,
          data: response.config?.data
        });
      }

      throw new Error(`Apify API call failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  async fetchChannelVideos(channelUrl: string): Promise<ApifyVideoResult[]> {
    if (!ACTOR_A_ID) {
      throw new Error("APIFY_ACTOR_A_ID is not configured");
    }

    // Use working input format (tested with h7sDV53CddomktSi5)
    const input = {
      startUrls: [{ url: channelUrl }],
      maxResults: 10
    };

    console.log("Sending input to Apify:", JSON.stringify(input, null, 2));

    const results = await this.runActor(ACTOR_A_ID, input);
    return results as ApifyVideoResult[];
  }

  async fetchVideoTranscript(videoUrl: string): Promise<string> {
    if (!ACTOR_B_ID) {
      throw new Error("APIFY_ACTOR_B_ID is not configured");
    }

    // Use correct input format for transcript scraper (faVsWy9VTSNVIhWpR expects videoUrl)
    const input = {
      videoUrl: videoUrl
    };

    console.log("Fetching transcript for:", videoUrl);

    const results = await this.runActor(ACTOR_B_ID, input);

    // Extract text from the complex JSON response
    if (Array.isArray(results) && results.length > 0) {
      const transcriptData = results[0] as ApifyTranscriptResult;

      // Try different possible property names for transcript text
      return transcriptData.text || transcriptData.transcript || transcriptData.subtitles || transcriptData.content || "";
    }

    return "";
  }
}

export const apifyClient = new ApifyClient();