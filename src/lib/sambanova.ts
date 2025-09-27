import OpenAI from "openai";

export class SambaNovaClient {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      baseURL: process.env.SAMBANOVA_BASE_URL || "https://api.sambanova.ai/v1",
      apiKey: process.env.SAMBANOVA_API_KEY || "",
    });
  }

  async analyzeTranscriptRelevance(
    transcript: string,
    videoTitle: string,
    projectDescription: string
  ): Promise<{
    relevanceScore: number;
    justification: string;
    keyTopics: string[];
  }> {
    try {
      const systemPrompt = `You are an AI content curator that analyzes video transcripts to determine their relevance to a user's project.

Your task is to:
1. Analyze the transcript content and video title
2. Determine how relevant it is to the user's project (0.0 to 1.0 scale)
3. Provide a clear justification for the relevance score
4. Extract 3-5 key topics from the transcript

Respond in JSON format:
{
  "relevanceScore": 0.85,
  "justification": "This video directly addresses...",
  "keyTopics": ["topic1", "topic2", "topic3"]
}`;

      const userPrompt = `Project Description: "${projectDescription}"

Video Title: "${videoTitle}"

Transcript: "${transcript.substring(0, 4000)}"

Please analyze this content and provide relevance scoring.`;

      const completion = await this.client.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        model: "Meta-Llama-3.3-70B-Instruct",
        temperature: 0.3,
        max_tokens: 500,
      });

      const responseText = completion.choices[0]?.message?.content;
      if (!responseText) {
        throw new Error("No response from SambaNova");
      }

      // Parse JSON response
      const analysis = JSON.parse(responseText);
      
      return {
        relevanceScore: Math.max(0, Math.min(1, analysis.relevanceScore || 0)),
        justification: analysis.justification || "Analysis unavailable",
        keyTopics: analysis.keyTopics || []
      };

    } catch (error) {
      console.error("SambaNova analysis failed:", error);
      
      // Fallback to basic keyword matching
      const projectWords = projectDescription.toLowerCase().split(/\s+/);
      const transcriptWords = transcript.toLowerCase();
      const titleWords = videoTitle.toLowerCase();
      
      let matchCount = 0;
      for (const word of projectWords) {
        if (word.length > 3) {
          if (transcriptWords.includes(word) || titleWords.includes(word)) {
            matchCount++;
          }
        }
      }
      
      const fallbackScore = Math.min(0.9, matchCount / Math.max(1, projectWords.length));
      
      return {
        relevanceScore: fallbackScore,
        justification: "Automated analysis based on keyword matching. SambaNova AI analysis temporarily unavailable.",
        keyTopics: []
      };
    }
  }

  async generateProjectSummary(
    projectDescription: string,
    videoTitles: string[]
  ): Promise<string> {
    try {
      const systemPrompt = `You are an AI assistant that creates concise project summaries based on curated video content.

Create a 2-3 sentence summary that explains what the user is learning about and how the curated videos support their goals.`;

      const userPrompt = `Project: "${projectDescription}"

Curated Videos:
${videoTitles.map((title, i) => `${i + 1}. ${title}`).join('\n')}

Generate a summary of this learning project.`;

      const completion = await this.client.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        model: "Meta-Llama-3.3-70B-Instruct",
        temperature: 0.7,
        max_tokens: 200,
      });

      return completion.choices[0]?.message?.content || "Project summary unavailable";

    } catch (error) {
      console.error("SambaNova summary generation failed:", error);
      return `This project focuses on ${projectDescription}. The curated videos provide comprehensive coverage of related topics and practical insights.`;
    }
  }
}

export const sambaNovaClient = new SambaNovaClient();
