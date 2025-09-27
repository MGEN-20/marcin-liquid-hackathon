"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Navigation } from "@/components/navigation";
import { VoiceChat } from "@/components/voice-chat";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { createProjectSchema, type CreateProjectData } from "@/lib/validations";
import type { APIResponse, Project, HumeResponse, SambaResponse } from "@/types";
import { Mic, MicOff, Loader2, CheckCircle, Volume2, MessageSquare } from "lucide-react";

export default function CreateProjectPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdProject, setCreatedProject] = useState<Project | null>(null);
  const [aiResponse, setAiResponse] = useState<{ hume: HumeResponse; samba: SambaResponse } | null>(null);
  const [showVoiceChat, setShowVoiceChat] = useState(false);
  const [voiceTranscription, setVoiceTranscription] = useState<string>("");

  const form = useForm<CreateProjectData>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  const handleVoiceTranscription = (text: string, emotions?: Record<string, number>) => {
    // Extract a title from the first sentence or use the first few words
    const sentences = text.split('.').filter(s => s.trim());
    const firstSentence = sentences[0]?.trim() || text.substring(0, 50);

    // Generate a title from the first sentence
    let title = firstSentence.length > 50
      ? firstSentence.substring(0, 47) + "..."
      : firstSentence;

    // Clean up the title
    if (title.toLowerCase().startsWith("i want to")) {
      title = title.substring(9).trim();
    }
    if (title.toLowerCase().startsWith("build")) {
      title = title.substring(5).trim();
    }

    // Capitalize first letter
    title = title.charAt(0).toUpperCase() + title.slice(1);

    form.setValue("description", text);
    form.setValue("title", title);
    setVoiceTranscription(text);
    setShowVoiceChat(false);

    // Store emotions for potential use in API
    if (emotions) {
      setAiResponse(prev => ({
        ...prev,
        hume: {
          transcription: { text, confidence: 0.95, duration: 0 },
          emotions
        }
      }));
    }
  };

  const onSubmit = async (data: CreateProjectData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/project/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result: APIResponse<{
        project: Project;
        hume: HumeResponse;
        samba: SambaResponse;
      }> = await response.json();

      if (result.success && result.data) {
        setCreatedProject(result.data.project);
        setAiResponse({ hume: result.data.hume, samba: result.data.samba });
        form.reset();
      }
    } catch (error) {
      console.error("Project creation failed:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const playAudioResponse = () => {
    console.log("Playing audio response...");
  };

  if (createdProject) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
        <div className="max-w-4xl mx-auto p-6">
          <Navigation />

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span>Project Created Successfully!</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Project Details</h3>
                  <p><strong>Title:</strong> {createdProject.title}</p>
                  <p><strong>Description:</strong> {createdProject.description}</p>
                  <p><strong>Created:</strong> {new Date(createdProject.createdAt).toLocaleString()}</p>
                </div>

                {aiResponse && (
                  <div className="grid md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Voice Analysis (Hume.ai)</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="mb-3"><strong>Confidence:</strong> {aiResponse.hume.transcription.confidence * 100}%</p>
                        {aiResponse.hume.emotions && (
                          <div>
                            <p className="mb-2"><strong>Detected Emotions:</strong></p>
                            <div className="flex flex-wrap gap-2">
                              {Object.entries(aiResponse.hume.emotions).map(([emotion, score]) => (
                                <Badge key={emotion} variant="secondary">
                                  {emotion}: {(score * 100).toFixed(0)}%
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center space-x-2">
                          <span>AI Response (Samba)</span>
                          {aiResponse.samba.audioUrl && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={playAudioResponse}
                            >
                              <Volume2 className="h-4 w-4" />
                            </Button>
                          )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm">{aiResponse.samba.text}</p>
                      </CardContent>
                    </Card>
                  </div>
                )}

                <div className="flex space-x-4">
                  <Button onClick={() => window.location.href = `/project/${createdProject.id}/channels`}>
                    Add YouTube Channels
                  </Button>
                  <Button variant="outline" onClick={() => {
                    setCreatedProject(null);
                    setAiResponse(null);
                  }}>
                    Create Another Project
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-4xl mx-auto p-6">
        <Navigation />

        <Card>
          <CardHeader>
            <CardTitle>Create New Project</CardTitle>
            <CardDescription>
              Describe your project idea by voice or text. Our AI will help you create a structured project.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your project title..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center space-x-2">
                        <span>Project Description</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setShowVoiceChat(true)}
                          disabled={isSubmitting}
                        >
                          <MessageSquare className="h-4 w-4 mr-1" />
                          Voice Chat
                        </Button>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your project idea in detail..."
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Use the Voice Chat button above to describe your project with Hume AI, or type directly here.
                      </FormDescription>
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
                      Creating Project...
                    </>
                  ) : (
                    "Create Project"
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Voice Chat Modal */}
        {showVoiceChat && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="max-w-2xl w-full mx-4">
              <VoiceChat
                onTranscriptionComplete={handleVoiceTranscription}
                onClose={() => setShowVoiceChat(false)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}