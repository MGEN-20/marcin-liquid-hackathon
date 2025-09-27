"use client";

import { useState, use, useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Navigation } from "@/components/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { addChannelSchema, type AddChannelData } from "@/lib/validations";
import type { APIResponse, Channel } from "@/types";
import { Youtube, Loader2, CheckCircle, Trash2, ExternalLink } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

interface ChannelWithStats {
  id: string;
  projectId: string;
  url: string;
  name: string;
  createdAt: Date;
  videoCount: number;
}

export default function ChannelsPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const [channels, setChannels] = useState<ChannelWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastAddedChannel, setLastAddedChannel] = useState<Channel | null>(null);
  const [scrapeResults, setScrapeResults] = useState<Array<{
    id: string;
    title: string;
    duration: number;
    createdAt: Date;
  }>>([]);

  // Fetch real channels from database
  useEffect(() => {
    async function fetchChannels() {
      try {
        setIsLoading(true);
        const response = await fetch(`/api/project/${resolvedParams.id}/channels`);
        const result: APIResponse<ChannelWithStats[]> = await response.json();

        if (result.success && result.data) {
          setChannels(result.data);
        } else {
          console.error('Failed to fetch channels:', result.error);
          setChannels([]); // Show empty state instead of mock data
        }
      } catch (error) {
        console.error('Error fetching channels:', error);
        setChannels([]); // Show empty state instead of mock data
      } finally {
        setIsLoading(false);
      }
    }

    fetchChannels();
  }, [resolvedParams.id]);

  const form = useForm<AddChannelData>({
    resolver: zodResolver(addChannelSchema),
    defaultValues: {
      projectId: resolvedParams.id,
      url: "",
    },
  });

  const onSubmit = async (data: AddChannelData) => {
    setIsSubmitting(true);
    try {
      // Use the new fetch-channel API instead of the old add-channel
      const response = await fetch("/api/youtube/fetch-channel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: data.url,
          projectId: data.projectId,
        }),
      });

      const result: APIResponse<{
        videos: Array<{
          id: string;
          videoId: string;
          title: string;
          duration: string;
          date: string;
        }>;
        channelName: string;
        totalFetched: number;
        totalStored: number;
      }> = await response.json();

      if (result.success && result.data) {
        // Create a mock channel object for display
        const newChannel = {
          id: crypto.randomUUID(),
          projectId: data.projectId,
          url: data.url,
          name: result.data.channelName,
          createdAt: new Date(),
          videoCount: result.data.totalStored
        };

        // Refresh the channels list from database
        const channelsResponse = await fetch(`/api/project/${resolvedParams.id}/channels`);
        const channelsResult: APIResponse<ChannelWithStats[]> = await channelsResponse.json();

        if (channelsResult.success && channelsResult.data) {
          setChannels(channelsResult.data);
        }

        setLastAddedChannel(newChannel);

        // Update scrape results to show videos
        setScrapeResults(result.data.videos.map((video) => ({
          id: video.id,
          title: video.title,
          duration: parseInt(video.duration.split(':')[0]) * 60 + parseInt(video.duration.split(':')[1]),
          createdAt: new Date(video.date),
        })));

        form.reset({ projectId: data.projectId, url: "" });

        // Show success message
        alert(`Successfully fetched ${result.data.totalStored} videos from ${result.data.channelName}`);
      } else {
        alert(result.error || "Failed to fetch channel videos");
      }
    } catch (error) {
      console.error("Channel fetching failed:", error);
      alert("Failed to fetch channel videos");
    } finally {
      setIsSubmitting(false);
    }
  };

  const removeChannel = (channelId: string) => {
    setChannels(prev => prev.filter(ch => ch.id !== channelId));
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-6xl mx-auto p-6">
        <Navigation />

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Manage YouTube Channels</h1>
          <p className="text-gray-600">Add YouTube channels to scrape content for your project</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <div>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Add New Channel</CardTitle>
                <CardDescription>
                  Paste a YouTube channel URL to automatically scrape video transcripts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>YouTube Channel URL</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="https://youtube.com/@channelname or https://youtube.com/channel/..."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Scraping Channel...
                        </>
                      ) : (
                        <>
                          <Youtube className="h-4 w-4 mr-2" />
                          Add Channel
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {lastAddedChannel && scrapeResults.length > 0 && (
              <Card className="border-green-200">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span>Successfully Added!</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p><strong>Channel:</strong> {lastAddedChannel.name}</p>
                    <p><strong>Videos Scraped:</strong> {scrapeResults.length}</p>
                    <div className="max-h-32 overflow-y-auto">
                      <p className="text-sm text-gray-600 mb-2"><strong>Sample Videos:</strong></p>
                      {scrapeResults.slice(0, 3).map((video) => (
                        <div key={video.id} className="text-xs bg-gray-50 p-2 rounded mb-1">
                          <p className="font-medium">{video.title}</p>
                          <p className="text-gray-500">Duration: {Math.floor(video.duration / 60)}m</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Added Channels ({channels.length})</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Loading channels...</p>
                  </div>
                ) : channels.length === 0 ? (
                  <div className="text-center py-8">
                    <Youtube className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No channels added yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {channels.map((channel) => (
                      <div key={channel.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <h3 className="font-medium">{channel.name}</h3>
                            <Badge variant="secondary">{channel.videoCount} videos</Badge>
                          </div>
                          <p className="text-xs text-gray-500">
                            Added {new Date(channel.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline" asChild>
                            <a href={channel.url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeChannel(channel.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {channels.length > 0 && (
              <div className="mt-4 space-y-2">
                <Button asChild className="w-full">
                  <Link href={`/projects/${resolvedParams.id}/videos`}>
                    View All Videos →
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/project/${resolvedParams.id}/generate`}>
                    Generate Curated Content →
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}