"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface UseChatResult {
  isConnected: boolean;
  isRecording: boolean;
  messages: ChatMessage[];
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  sendTextMessage: (text: string) => void;
}

interface ChatMessage {
  type: "user" | "assistant";
  content: string;
  timestamp: Date;
  emotions?: Record<string, number>;
}

interface HumeConfig {
  configId?: string;
}

export function useHumeWebSocket(config: HumeConfig): UseChatResult {
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const configRef = useRef(config);
  const sessionInitialized = useRef(false);
  const userHasSpokenRef = useRef(false);
  const messageIdsRef = useRef(new Set<string>());
  const messageCounterRef = useRef(0);
  const lastMessageTimeRef = useRef(0);
  const messageCountRef = useRef(0);

  // Update config ref when config changes
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const connect = useCallback(async () => {
    try {
      setError(null);

      // Prevent multiple connections
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        console.log("Already connected, skipping connection attempt");
        return;
      }

      // Close existing connection if any
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }

      // Get access token from our API
      const tokenResponse = await fetch('/api/hume/token', {
        method: 'POST',
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to get access token');
      }

      const tokenData = await tokenResponse.json();
      if (!tokenData.success) {
        throw new Error(tokenData.error || 'Token generation failed');
      }

      // Create WebSocket connection to Hume's EVI API
      // Using the access token for authentication
      const wsUrl = `wss://api.hume.ai/v0/evi/chat?access_token=${tokenData.accessToken}&config_id=${configRef.current.configId || ''}`;

      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        console.log("Hume WebSocket connected");
        setIsConnected(true);
        sessionInitialized.current = false;
        userHasSpokenRef.current = false;
        messageIdsRef.current.clear();
        messageCounterRef.current = 0;
        lastMessageTimeRef.current = 0;
        messageCountRef.current = 0;

        // Send session configuration to override config settings
        const sessionConfig: any = {
          type: "session_settings",
          // Override config settings with our own
          evi_starts_conversation: false,
          inactivity_nudges: false,
          inactivity_timeout: false,
          resume_conversation_message: false,
          // Disable quick responses that end conversation early
          enable_quick_responses: false,
          // Disable maximum duration auto-disconnect
          maximum_duration: false,
          maximum_duration_message: false,
          // Keep conversation alive - don't auto-end
          hang_up: false,
          // Disable web search tool
          web_search: false,
          // Disable prosody and language analysis to reduce message spam
          prosody: {
            identify_speakers: false
          },
          language: {
            identify_language: false
          }
        };
        
        // Only add config_id if it exists
        if (configRef.current.configId) {
          sessionConfig.config_id = configRef.current.configId;
        }
        
        // Send session config after a small delay to ensure connection is ready
        setTimeout(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify(sessionConfig));
            console.log("✅ Session configuration sent successfully");
          }
        }, 100);
        
        console.log("Connected to Hume - session will be configured, waiting for user interaction");
        console.log("Session settings sent:", {
          evi_starts_conversation: false,
          enable_quick_responses: false,
          maximum_duration: false,
          hang_up: false
        });
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          messageCounterRef.current++;
          console.log(`🔔 Message #${messageCounterRef.current}:`, {
            type: message.type,
            content: message.message?.content?.substring(0, 100),
            timestamp: new Date().toISOString(),
            fullMessage: message
          });

          // Handle session initialization and ignore system messages
          if (message.type === "session_settings" || 
              message.type === "connection" || 
              message.type === "session_status" ||
              message.type === "websocket_metadata" ||
              message.type === "chat_metadata" ||
              message.type === "user_interruption" ||
              message.type === "agent_message" ||
              message.type === "tool_call" ||
              message.type === "tool_response" ||
              message.type === "conversation_end" ||
              message.type === "session_end" ||
              message.type === "hang_up") {
            if (message.type === "session_settings") {
              sessionInitialized.current = true;
              console.log("Session initialized");
            }
            // Prevent conversation from ending automatically
            if (message.type === "conversation_end" || 
                message.type === "session_end" || 
                message.type === "hang_up") {
              console.log("Preventing auto-end conversation:", message.type);
              return;
            }
            console.log("Ignoring system message:", message.type);
            return;
          }

          // Rate limiting - prevent more than 5 messages per second
          const now = Date.now();
          if (now - lastMessageTimeRef.current < 1000) {
            messageCountRef.current++;
            if (messageCountRef.current > 5) {
              console.log("Rate limiting: too many messages, skipping");
              return;
            }
          } else {
            messageCountRef.current = 1;
            lastMessageTimeRef.current = now;
          }

          // Generate a unique ID for message deduplication
          const messageId = `${message.type}_${message.timestamp || Date.now()}_${message.message?.content?.substring(0, 50) || ''}`;

          // Skip duplicate messages
          if (messageIdsRef.current.has(messageId)) {
            console.log("Skipping duplicate message:", messageId);
            return;
          }

          // Handle different types of messages
          if (message.type === "user_message" && message.message?.content) {
            console.log("✅ Adding user message to UI:", message.message.content.substring(0, 50));
            messageIdsRef.current.add(messageId);
            setMessages(prev => [...prev, {
              type: "user",
              content: message.message.content,
              timestamp: new Date(),
              emotions: message.models?.prosody?.scores
            }]);
          }

          if (message.type === "assistant_message" && message.message?.content) {
            // Skip ALL assistant messages until user has actually spoken
            if (!userHasSpokenRef.current) {
              console.log("🚫 Skipping assistant message - user hasn't spoken yet");
              return;
            }

            // Additional check for auto-generated greetings and conversation-ending responses
            const content = message.message.content.toLowerCase();
            const autoResponseKeywords = [
              "hello", "hi", "welcome", "greetings", "good morning", "good afternoon",
              "good evening", "how are you", "how can i help", "what can i do",
              "i'm here to", "let me help", "how may i", "nice to meet",
              // Conversation ending phrases
              "goodbye", "bye", "see you", "talk to you later", "have a great",
              "thanks for", "that's all", "anything else", "is there anything",
              "feel free to", "don't hesitate", "let me know if"
            ];

            if (autoResponseKeywords.some(keyword => content.includes(keyword))) {
              console.log("Skipping auto-generated/ending response:", content.substring(0, 50));
              return;
            }

            // Skip very short responses that might be conversation enders
            if (content.length < 10) {
              console.log("Skipping very short response:", content);
              return;
            }

            console.log("✅ Adding assistant message to UI:", message.message.content.substring(0, 50));
            messageIdsRef.current.add(messageId);
            setMessages(prev => [...prev, {
              type: "assistant",
              content: message.message.content,
              timestamp: new Date(),
              emotions: message.models?.prosody?.scores
            }]);
          }

          // Handle audio response (only after session is initialized and user has interacted)
          if (message.type === "audio_output" && message.data && sessionInitialized.current) {
            // Only play audio if we have actual content to avoid empty audio spam
            if (message.data && message.data.length > 100) {
              playAudioResponse(message.data);
            } else {
              console.log("Skipping short/empty audio response");
            }
          }

          // Ignore other message types that might cause spam
          if (message.type === "audio_input" || 
              message.type === "prosody_inference" ||
              message.type === "language_inference" ||
              message.type === "expression_measurement" ||
              message.type === "chat_group_start" ||
              message.type === "chat_group_end") {
            console.log("Ignoring audio/inference message:", message.type);
            return;
          }

          // Log unhandled message types to identify spam sources
          if (message.type !== "user_message" && 
              message.type !== "assistant_message" && 
              message.type !== "audio_output") {
            console.warn("Unhandled message type:", message.type, "Content:", message);
          }

        } catch (parseError) {
          console.error("Error parsing WebSocket message:", parseError);
        }
      };

      socket.onerror = (error) => {
        console.error("Hume WebSocket error:", error);
        setError("WebSocket connection error");
        setIsConnected(false);
      };

      socket.onclose = (event) => {
        console.log("Hume WebSocket disconnected:", event.code, event.reason);
        setIsConnected(false);
        socketRef.current = null;

        // Don't show error for normal closure (code 1000) or auto-disconnect
        if (event.code === 1000) {
          console.log("Connection closed normally");
          return;
        }

        // Set appropriate error message based on close code
        if (event.code === 1006) {
          setError("Connection failed - please check your API credentials");
        } else if (event.code === 4000) {
          console.log("Session ended by Hume - this is expected behavior");
          // Don't set error for Hume-initiated session end
        } else if (event.code !== 1000) {
          setError(`Connection closed: ${event.reason || 'Unknown error'}`);
        }
      };

    } catch (err) {
      console.error("Failed to connect to Hume:", err);
      setError(`Connection failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  }, []); // Remove config.configId dependency to prevent re-creation

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close(1000);
      socketRef.current = null;
    }
    setIsConnected(false);
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    try {
      if (!isConnected || !socketRef.current) {
        throw new Error("Not connected to Hume");
      }

      // Mark that user is starting to speak
      userHasSpokenRef.current = true;
      sessionInitialized.current = true;

      // Get user media
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        }
      });

      // Create MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);

          // Convert to base64 and send to Hume
          const reader = new FileReader();
          reader.onloadend = () => {
            const arrayBuffer = reader.result as ArrayBuffer;
            const uint8Array = new Uint8Array(arrayBuffer);
            const base64String = btoa(String.fromCharCode(...uint8Array));

            if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
              socketRef.current.send(JSON.stringify({
                type: "audio_input",
                data: base64String
              }));
            }
          };
          reader.readAsArrayBuffer(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      // Start recording
      mediaRecorder.start(250); // Capture in 250ms chunks
      setIsRecording(true);
      setError(null);

    } catch (err) {
      console.error("Failed to start recording:", err);
      setError(`Recording failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  }, [isConnected]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
      setIsRecording(false);
    }
  }, [isRecording]);

  const sendTextMessage = useCallback((text: string) => {
    if (!isConnected || !socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      console.warn("Cannot send message: not connected");
      return;
    }

    console.log("💬 User is sending text message:", text);

    // Mark that user has actually spoken/typed
    userHasSpokenRef.current = true;
    sessionInitialized.current = true;

    // Don't add user message to UI here - wait for Hume's user_message echo
    // This prevents duplicate user messages

    // Send to Hume
    socketRef.current.send(JSON.stringify({
      type: "user_input",
      text: text
    }));
  }, [isConnected]);

  const playAudioResponse = useCallback((audioData: string) => {
    try {
      // Decode base64 audio data
      const binaryString = atob(audioData);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Create audio blob and play
      const audioBlob = new Blob([bytes], { type: 'audio/wav' });
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);

      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
      };

      audio.play().catch(err => {
        console.error("Audio playback failed:", err);
      });

    } catch (err) {
      console.error("Failed to play audio response:", err);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Cleanup WebSocket connection
      if (socketRef.current) {
        socketRef.current.close(1000);
        socketRef.current = null;
      }
      
      // Cleanup MediaRecorder
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current = null;
      }
      
      setIsConnected(false);
      setIsRecording(false);
    };
  }, []); // No dependencies - cleanup should always work

  return {
    isConnected,
    isRecording,
    messages,
    error,
    connect,
    disconnect,
    startRecording,
    stopRecording,
    sendTextMessage,
  };
}