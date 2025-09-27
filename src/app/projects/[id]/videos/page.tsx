"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Video, APIResponse } from "@/types";
import { Youtube, Calendar, Eye, Clock, Users, Plus, Search, ExternalLink, MessageSquare, Brain, Star, Loader2 } from "lucide-react";

interface PageProps {
  params: { id: string };
}

interface VideoAnalysis {
  videoId: string;
  title: string;
  relevanceScore: number;
  justification: string;
  keyTopics: string[];
  hasTranscript: boolean;
}

export default function VideosPage({ params }: PageProps) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [videoAnalyses, setVideoAnalyses] = useState<VideoAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channelUrl, setChannelUrl] = useState("");
  const [fetchingChannel, setFetchingChannel] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchVideos();
  }, [params.id]);

  const fetchVideos = async () => {
    try {
      const response = await fetch(`/api/project/${params.id}/videos`);
      const result: APIResponse<Video[]> = await response.json();

      if (result.success && result.data) {
        setVideos(result.data);
      } else {
        setError(result.error || "Failed to load videos");
        setVideos([]);
      }
    } catch (err) {
      setError("Failed to load videos");
      console.error("Error fetching videos:", err);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchChannel = async () => {
    if (!channelUrl.trim()) return;

    setFetchingChannel(true);
    try {
      const response = await fetch("/api/youtube/fetch-channel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: channelUrl,
          projectId: params.id,
        }),
      });

      const result: APIResponse<{
        videos: Video[];
        channelName: string;
        totalFetched: number;
        totalStored: number;
      }> = await response.json();

      if (result.success && result.data) {
        // Refresh the entire video list from database
        await fetchVideos();
        setChannelUrl("");
        alert(`Successfully added ${result.data.totalStored} videos from ${result.data.channelName}`);
      } else {
        alert(result.error || "Failed to fetch channel");
      }
    } catch (error) {
      console.error("Channel fetch error:", error);
      alert("Failed to fetch channel videos");
    } finally {
      setFetchingChannel(false);
    }
  };

  const handleAnalyzeVideos = async () => {
    setAnalyzing(true);
    try {
      const response = await fetch(`/api/project/${params.id}/analyze-videos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const result: APIResponse<VideoAnalysis[]> = await response.json();

      if (result.success && result.data) {
        setVideoAnalyses(result.data);
        alert(`Successfully analyzed ${result.data.length} videos with AI!`);
      } else {
        alert(result.error || "Failed to analyze videos");
      }
    } catch (error) {
      console.error("Analysis error:", error);
      alert("Failed to analyze videos");
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredVideos = videos.filter(video =>
    video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    video.channelName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Merge videos with their analyses and sort by relevance
  const videosWithAnalysis = filteredVideos.map(video => {
    const analysis = videoAnalyses.find(a => a.videoId === video.id);
    return {
      ...video,
      analysis
    };
  }).sort((a, b) => {
    // Sort by relevance score if available, otherwise by date
    if (a.analysis && b.analysis) {
      return b.analysis.relevanceScore - a.analysis.relevanceScore;
    }
    if (a.analysis && !b.analysis) return -1;
    if (!a.analysis && b.analysis) return 1;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const getRelevanceColor = (score: number) => {
    if (score >= 0.8) return "text-green-600 bg-green-50";
    if (score >= 0.6) return "text-yellow-600 bg-yellow-50";
    if (score >= 0.4) return "text-orange-600 bg-orange-50";
    return "text-red-600 bg-red-50";
  };

  const getRelevanceLabel = (score: number) => {
    if (score >= 0.8) return "Highly Relevant";
    if (score >= 0.6) return "Relevant";
    if (score >= 0.4) return "Somewhat Relevant";
    return "Low Relevance";
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
        <div className="max-w-6xl mx-auto p-6">
          <Navigation />
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading videos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-6xl mx-auto p-6">
        <Navigation />

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Project Videos</h1>
          <p className="text-gray-600">Manage and view videos scraped from YouTube channels</p>
        </div>

        {/* Add Channel Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Plus className="h-5 w-5" />
              <span>Add YouTube Channel</span>
            </CardTitle>
            <CardDescription>
              Fetch the latest videos from a YouTube channel using Apify
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex space-x-4">
              <div className="flex-1">
                <Label htmlFor="channelUrl">YouTube Channel URL</Label>
                <Input
                  id="channelUrl"
                  placeholder="https://youtube.com/@channelname or https://youtube.com/channel/..."
                  value={channelUrl}
                  onChange={(e) => setChannelUrl(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button
                  onClick={handleFetchChannel}
                  disabled={fetchingChannel || !channelUrl.trim()}
                >
                  {fetchingChannel ? "Fetching..." : "Fetch Videos"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Analysis Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Brain className="h-5 w-5" />
              <span>AI Relevance Analysis</span>
            </CardTitle>
            <CardDescription>
              Use SambaNova AI to analyze video transcripts and determine relevance to your project
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <Button
                onClick={handleAnalyzeVideos}
                disabled={analyzing || videos.length === 0}
                className="flex items-center space-x-2"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4" />
                    <span>Analyze Videos</span>
                  </>
                )}
              </Button>
              {videoAnalyses.length > 0 && (
                <Badge variant="outline" className="flex items-center space-x-1">
                  <Star className="h-3 w-3" />
                  <span>{videoAnalyses.length} videos analyzed</span>
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Search and Stats */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search videos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            <Badge variant="secondary">{filteredVideos.length} videos</Badge>
          </div>
        </div>

        {error && (
          <Card className="mb-6 border-red-200">
            <CardContent className="p-4">
              <p className="text-red-600">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Videos Grid */}
        {filteredVideos.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Youtube className="h-12 w-12 text-gray-400 mb-4" />
              <h2 className="text-xl font-semibold mb-2">
                {searchTerm ? "No videos match your search" : "No videos yet"}
              </h2>
              <p className="text-gray-600 text-center mb-6">
                {searchTerm
                  ? "Try adjusting your search terms"
                  : "Add a YouTube channel to start collecting videos"
                }
              </p>
              {!searchTerm && (
                <Button onClick={() => document.getElementById("channelUrl")?.focus()}>
                  Add Your First Channel
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {videosWithAnalysis.map((video) => (
              <Card key={video.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className="w-32 h-18 bg-gray-200 rounded-lg flex items-center justify-center">
                        <Youtube className="h-8 w-8 text-gray-500" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold mb-2 line-clamp-2">{video.title}</h3>

                      <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                        <div className="flex items-center space-x-1">
                          <span className="font-medium">{video.channelName}</span>
                          {video.subscribers && (
                            <>
                              <Users className="h-3 w-3" />
                              <span>{formatNumber(video.subscribers)} subscribers</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-500 mb-4">
                        <div className="flex items-center space-x-1">
                          <Eye className="h-3 w-3" />
                          <span>{formatNumber(video.viewCount)} views</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{video.duration}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>{video.date.toLocaleDateString()}</span>
                        </div>
                      </div>

                      {/* AI Analysis Section */}
                      {video.analysis && (
                        <div className="mb-4 p-3 rounded-lg border bg-gray-50">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <Brain className="h-4 w-4 text-blue-600" />
                              <span className="font-medium text-sm">AI Relevance Analysis</span>
                            </div>
                            <Badge className={`${getRelevanceColor(video.analysis.relevanceScore)} border-0`}>
                              {getRelevanceLabel(video.analysis.relevanceScore)} ({Math.round(video.analysis.relevanceScore * 100)}%)
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{video.analysis.justification}</p>
                          {video.analysis.keyTopics.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {video.analysis.keyTopics.map((topic, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {topic}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex space-x-3">
                        <Button size="sm" asChild>
                          <Link href={`/projects/${params.id}/video/${video.id}`} className="flex items-center space-x-2">
                            <MessageSquare className="h-3 w-3" />
                            <span>View Transcript</span>
                          </Link>
                        </Button>
                        <Button size="sm" variant="outline" asChild>
                          <a href={video.url} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-2">
                            <ExternalLink className="h-3 w-3" />
                            <span>Watch on YouTube</span>
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}