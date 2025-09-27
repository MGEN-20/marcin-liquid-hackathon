import { z } from "zod";

export const createProjectSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title too long"),
  description: z.string().min(10, "Description must be at least 10 characters").max(500, "Description too long"),
});

export const addChannelSchema = z.object({
  projectId: z.string().min(1, "Invalid project ID"),
  url: z.string().url("Invalid YouTube channel URL").refine(
    (url) => url.includes("youtube.com") || url.includes("youtu.be"),
    "Must be a valid YouTube URL"
  ),
});

export const fetchChannelSchema = z.object({
  url: z.string().url("Invalid YouTube channel URL").refine(
    (url) => url.includes("youtube.com") || url.includes("youtu.be"),
    "Must be a valid YouTube URL"
  ),
  projectId: z.string().min(1, "Invalid project ID"),
});

export const fetchTranscriptSchema = z.object({
  videoUrl: z.string().url("Invalid YouTube video URL").refine(
    (url) => url.includes("youtube.com") || url.includes("youtu.be"),
    "Must be a valid YouTube URL"
  ),
  videoId: z.string().min(1, "Invalid video ID"),
});

export const generateContentSchema = z.object({
  projectId: z.string().min(1, "Invalid project ID"),
});

export const voiceTranscriptionSchema = z.object({
  text: z.string().min(1, "Transcription text required"),
  confidence: z.number().min(0).max(1),
  duration: z.number().min(0),
});

export const humeResponseSchema = z.object({
  transcription: voiceTranscriptionSchema,
  emotions: z.record(z.string(), z.number()).optional(),
});

export const sambaResponseSchema = z.object({
  text: z.string(),
  audioUrl: z.string().url().optional(),
});

export type CreateProjectData = z.infer<typeof createProjectSchema>;
export type AddChannelData = z.infer<typeof addChannelSchema>;
export type FetchChannelData = z.infer<typeof fetchChannelSchema>;
export type FetchTranscriptData = z.infer<typeof fetchTranscriptSchema>;
export type GenerateContentData = z.infer<typeof generateContentSchema>;
export type VoiceTranscriptionData = z.infer<typeof voiceTranscriptionSchema>;
export type HumeResponseData = z.infer<typeof humeResponseSchema>;
export type SambaResponseData = z.infer<typeof sambaResponseSchema>;