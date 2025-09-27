"use client";

import { useState, use } from "react";
import { Navigation } from "@/components/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { APIResponse, GeneratedContent } from "@/types";
import { Sparkles, Loader2, ExternalLink, Star, Clock, Youtube } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function GenerateContentPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent[]>([]);
  const [processingStats, setProcessingStats] = useState<{
    totalAnalyzed: number;
    processingTime: string;
  } | null>(null);

  const generateContent = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/project/generate-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: resolvedParams.id }),
      });

      const result: APIResponse<{
        content: GeneratedContent[];
        totalAnalyzed: number;
        processingTime: string;
      }> = await response.json();

      if (result.success && result.data) {
        setGeneratedContent(result.data.content);
        setProcessingStats({
          totalAnalyzed: result.data.totalAnalyzed,
          processingTime: result.data.processingTime,
        });
      }
    } catch (error) {
      console.error("Content generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const getRelevanceColor = (score: number) => {
    if (score >= 0.9) return "text-green-600 bg-green-100";
    if (score >= 0.8) return "text-blue-600 bg-blue-100";
    if (score >= 0.7) return "text-yellow-600 bg-yellow-100";
    return "text-gray-600 bg-gray-100";
  };

  const formatRelevanceScore = (score: number) => {
    return `${Math.round(score * 100)}%`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      <div className="max-w-6xl mx-auto p-6">
        <Navigation />

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Generate Curated Content</h1>
          <p className="text-gray-600">AI-powered content curation based on your project requirements</p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-purple-600" />
                <span>Content Generation</span>
              </CardTitle>
              <CardDescription>
                Click below to analyze scraped transcripts and generate curated content recommendations
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!generatedContent.length && !isGenerating && (
                <Button onClick={generateContent} size="lg" className="w-full">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate Curated Content
                </Button>
              )}

              {isGenerating && (
                <div className="text-center py-8">
                  <Loader2 className="h-8 w-8 mx-auto mb-4 animate-spin text-purple-600" />
                  <h3 className="text-lg font-semibold mb-2">Analyzing Content...</h3>
                  <p className="text-gray-600">AI is processing transcripts and matching relevance to your project</p>
                </div>
              )}

              {processingStats && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h3 className="font-semibold text-green-800 mb-2">Processing Complete!</h3>
                  <div className="flex space-x-6 text-sm text-green-700">
                    <span>Videos Analyzed: {processingStats.totalAnalyzed}</span>
                    <span>Processing Time: {processingStats.processingTime}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {generatedContent.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Curated Content ({generatedContent.length} videos)</h2>
                <Button variant="outline" onClick={generateContent} disabled={isGenerating}>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Regenerate
                </Button>
              </div>

              {generatedContent.map((item, index) => (
                <Card key={item.videoId} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold">{item.title}</h3>
                          <Badge className={getRelevanceColor(item.relevanceScore)}>
                            <Star className="h-3 w-3 mr-1" />
                            {formatRelevanceScore(item.relevanceScore)}
                          </Badge>
                        </div>
                        <p className="text-gray-700 mb-3">{item.justification}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Youtube className="h-4 w-4" />
                          <span>Video #{index + 1}</span>
                        </div>
                      </div>

                      <Button asChild size="sm">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-2"
                        >
                          <span>Watch Video</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <Card>
                <CardContent className="p-6 text-center">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold mb-2">Export or Continue</h3>
                    <p className="text-gray-600">Save these recommendations or add more channels for better results</p>
                  </div>
                  <div className="flex space-x-4 justify-center">
                    <Button variant="outline" onClick={() => window.location.href = `/project/${resolvedParams.id}/channels`}>
                      Add More Channels
                    </Button>
                    <Button>
                      Export to Notion
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}