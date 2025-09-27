"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Video, Transcript, APIResponse } from "@/types";
import { Youtube, ArrowLeft, Download, Search, Loader2, MessageSquare, ExternalLink, Calendar, Eye, Clock } from "lucide-react";

interface PageProps {
  params: { id: string; videoId: string };
}

export default function VideoTranscriptPage({ params }: PageProps) {
  const [video, setVideo] = useState<Video | null>(null);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchingTranscript, setFetchingTranscript] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [highlightedText, setHighlightedText] = useState("");

  useEffect(() => {
    loadVideoData();
  }, [params.videoId]);

  useEffect(() => {
    if (transcript && searchTerm) {
      highlightSearchTerm();
    } else {
      setHighlightedText(transcript?.text || "");
    }
  }, [transcript, searchTerm]);

  const loadVideoData = async () => {
    try {
      const response = await fetch(`/api/project/${params.id}/video/${params.videoId}`);
      const result: APIResponse<{
        video: Video;
        transcript?: Transcript;
      }> = await response.json();

      if (result.success && result.data) {
        setVideo(result.data.video);
        if (result.data.transcript) {
          setTranscript(result.data.transcript);
        }
      } else {
        setError(result.error || "Failed to load video data");
      }
    } catch (err) {
      setError("Failed to load video data");
      console.error("Error loading video:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTranscript = async () => {
    if (!video) return;

    setFetchingTranscript(true);
    try {
      const response = await fetch("/api/youtube/fetch-transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: video.url,
          videoId: video.id,
        }),
      });

      const result: APIResponse<{
        transcript: Transcript;
        videoTitle: string;
        transcriptLength: number;
      }> = await response.json();

      if (result.success && result.data) {
        setTranscript(result.data.transcript);
      } else {
        alert(result.error || "Failed to fetch transcript");
      }
    } catch (error) {
      console.error("Transcript fetch error:", error);
      alert("Failed to fetch transcript");
    } finally {
      setFetchingTranscript(false);
    }
  };

  const highlightSearchTerm = () => {
    if (!transcript || !searchTerm.trim()) {
      setHighlightedText(transcript?.text || "");
      return;
    }

    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const highlighted = transcript.text.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
    setHighlightedText(highlighted);
  };

  const downloadTranscript = () => {
    if (!transcript || !video) return;

    const content = `# ${video.title}\n\nChannel: ${video.channelName}\nDate: ${video.date.toLocaleDateString()}\nDuration: ${video.duration}\nViews: ${video.viewCount.toLocaleString()}\n\n## Transcript\n\n${transcript.text}`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${video.title.replace(/[^a-z0-9]/gi, '_')}_transcript.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
            <p className="mt-4 text-gray-600">Loading video...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
        <div className="max-w-6xl mx-auto p-6">
          <Navigation />
          <Card className="border-red-200">
            <CardContent className="p-6 text-center">
              <p className="text-red-600 mb-4">{error || "Video not found"}</p>
              <Button asChild>
                <Link href={`/projects/${params.id}/videos`}>
                  Back to Videos
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-6xl mx-auto p-6">
        <Navigation />

        {/* Header */}
        <div className="mb-6">
          <Button variant="ghost" asChild className="mb-4">
            <Link href={`/projects/${params.id}/videos`} className="flex items-center space-x-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Videos</span>
            </Link>
          </Button>

          <h1 className="text-3xl font-bold mb-2">{video.title}</h1>
          <div className="flex items-center space-x-4 text-gray-600">
            <span className="font-medium">{video.channelName}</span>
            <div className="flex items-center space-x-1">
              <Eye className="h-4 w-4" />
              <span>{formatNumber(video.viewCount)} views</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="h-4 w-4" />
              <span>{video.duration}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>{video.date.toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Video Info & Actions */}
          <div className="lg:col-span-1">
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-lg">Video Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="w-full h-32 bg-gray-200 rounded-lg flex items-center justify-center mb-4">
                    <Youtube className="h-12 w-12 text-gray-500" />
                  </div>

                  <div className="space-y-2 text-sm">
                    <div><strong>Channel:</strong> {video.channelName}</div>
                    <div><strong>Published:</strong> {video.date.toLocaleDateString()}</div>
                    <div><strong>Duration:</strong> {video.duration}</div>
                    <div><strong>Views:</strong> {formatNumber(video.viewCount)}</div>
                    {video.subscribers && (
                      <div><strong>Subscribers:</strong> {formatNumber(video.subscribers)}</div>
                    )}
                  </div>

                  <div className="flex flex-col space-y-2 pt-4">
                    <Button variant="outline" asChild>
                      <a href={video.url} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-2">
                        <ExternalLink className="h-4 w-4" />
                        <span>Watch on YouTube</span>
                      </a>
                    </Button>

                    {transcript && (
                      <Button variant="outline" onClick={downloadTranscript} className="flex items-center space-x-2">
                        <Download className="h-4 w-4" />
                        <span>Download Transcript</span>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Transcript Section */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MessageSquare className="h-5 w-5" />
                  <span>Transcript</span>
                  {transcript && (
                    <Badge variant="secondary">{transcript.text.length} characters</Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  {transcript
                    ? "Search within the transcript or download it for later use"
                    : "Fetch the transcript for this video using Apify"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!transcript ? (
                  <div className="text-center py-8">
                    <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No transcript available</h3>
                    <p className="text-gray-600 mb-6">
                      Click below to fetch the transcript from YouTube using Apify
                    </p>
                    <Button
                      onClick={fetchTranscript}
                      disabled={fetchingTranscript}
                      className="flex items-center space-x-2"
                    >
                      {fetchingTranscript ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Fetching Transcript...</span>
                        </>
                      ) : (
                        <>
                          <MessageSquare className="h-4 w-4" />
                          <span>Fetch Transcript</span>
                        </>
                      )}
                    </Button>
                  </div>
                ) : (
                  <div>
                    {/* Search */}
                    <div className="mb-4">
                      <div className="relative">
                        <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <Input
                          placeholder="Search in transcript..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    {/* Transcript Text */}
                    <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                      <div
                        className="text-sm leading-relaxed whitespace-pre-wrap"
                        dangerouslySetInnerHTML={{ __html: highlightedText }}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}