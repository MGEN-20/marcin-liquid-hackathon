export interface User {
  id: string;
  email: string;
  createdAt: Date;
}

export interface Project {
  id: string;
  userId: string;
  description: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectWithStats extends Project {
  channelCount: number;
  videoCount: number;
}

export interface Channel {
  id: string;
  projectId: string;
  url: string;
  name: string;
  createdAt: Date;
}

export interface Video {
  id: string;
  projectId: string;
  title: string;
  url: string;
  videoId: string;
  date: Date;
  channelName: string;
  channelUrl: string;
  subscribers?: number;
  duration: string;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
  transcripts?: Transcript[];
}

export interface Transcript {
  id: string;
  videoId: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
  video?: Video;
}

export interface GeneratedContent {
  videoId: string;
  title: string;
  url: string;
  justification: string;
  relevanceScore: number;
}

export interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface CreateProjectRequest {
  description: string;
  title: string;
}

export interface AddChannelRequest {
  projectId: string;
  url: string;
}

export interface GenerateContentRequest {
  projectId: string;
}

export interface FetchChannelRequest {
  url: string;
  projectId: string;
}

export interface FetchTranscriptRequest {
  videoUrl: string;
  videoId: string;
}

export interface VoiceTranscription {
  text: string;
  confidence: number;
  duration: number;
}

export interface HumeResponse {
  transcription: VoiceTranscription;
  emotions?: Record<string, number>;
}

export interface SambaResponse {
  text: string;
  audioUrl?: string;
}