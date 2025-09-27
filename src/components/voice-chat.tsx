"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useHumeWebSocket } from "@/hooks/use-hume-websocket";
import { Mic, MicOff, MessageSquare, Loader2, AlertCircle, Volume2, Phone, PhoneOff } from "lucide-react";

interface VoiceChatProps {
  onTranscriptionComplete?: (text: string, emotions?: Record<string, number>) => void;
  onClose?: () => void;
  className?: string;
}

export function VoiceChat({ onTranscriptionComplete, onClose, className }: VoiceChatProps) {
  const [textInput, setTextInput] = useState("");
  const [hasAttemptedConnect, setHasAttemptedConnect] = useState(false);

  const {
    isConnected,
    isRecording,
    messages,
    error,
    connect,
    disconnect,
    startRecording,
    stopRecording,
    sendTextMessage,
  } = useHumeWebSocket({
    configId: process.env.NEXT_PUBLIC_HUME_CONFIG_ID,
  });

  useEffect(() => {
    // Auto-connect when component mounts - only once
    if (!hasAttemptedConnect && !isConnected && !error && process.env.NEXT_PUBLIC_HUME_CONFIG_ID) {
      setHasAttemptedConnect(true);
      connect();
    }
  }, [connect, isConnected, error, hasAttemptedConnect]);

  useEffect(() => {
    // Handle transcription completion
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.type === "user" && onTranscriptionComplete) {
      onTranscriptionComplete(lastMessage.content, lastMessage.emotions);
    }
  }, [messages, onTranscriptionComplete]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  const handleSendText = () => {
    if (textInput.trim()) {
      sendTextMessage(textInput.trim());
      setTextInput("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendText();
    }
  };

  const formatEmotions = (emotions?: Record<string, number>) => {
    if (!emotions) return [];

    return Object.entries(emotions)
      .filter(([, score]) => score > 0.3) // Only show significant emotions
      .sort(([, a], [, b]) => b - a) // Sort by score descending
      .slice(0, 3) // Top 3 emotions
      .map(([emotion, score]) => ({
        emotion: emotion.charAt(0).toUpperCase() + emotion.slice(1),
        score: Math.round(score * 100)
      }));
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Volume2 className="h-5 w-5 text-blue-600" />
            <span>Hume AI Voice Chat</span>
            {isConnected && (
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Connected
              </Badge>
            )}
          </div>

          <div className="flex space-x-2">
            {!isConnected ? (
              <Button
                size="sm"
                onClick={connect}
                disabled={!process.env.NEXT_PUBLIC_HUME_CONFIG_ID}
                className="flex items-center space-x-2"
              >
                <Phone className="h-4 w-4" />
                <span>Connect</span>
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={disconnect}
                className="flex items-center space-x-2"
              >
                <PhoneOff className="h-4 w-4" />
                <span>Disconnect</span>
              </Button>
            )}

            {onClose && (
              <Button size="sm" variant="ghost" onClick={onClose}>
                ×
              </Button>
            )}
          </div>
        </CardTitle>

        <CardDescription>
          Speak naturally or type to interact with Hume AI's empathic voice assistant
        </CardDescription>
      </CardHeader>

      <CardContent>
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <span className="text-red-800 text-sm">{error}</span>
          </div>
        )}

        {!process.env.NEXT_PUBLIC_HUME_CONFIG_ID && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-yellow-800 text-sm">
              Hume AI configuration is missing. Please add NEXT_PUBLIC_HUME_CONFIG_ID to your environment variables.
            </p>
          </div>
        )}

        {/* Voice Controls */}
        <div className="mb-6">
          <div className="flex items-center justify-center space-x-4">
            <Button
              size="lg"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={!isConnected}
              className={`w-20 h-20 rounded-full ${
                isRecording
                  ? "bg-red-600 hover:bg-red-700 animate-pulse"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {isRecording ? (
                <MicOff className="h-8 w-8" />
              ) : (
                <Mic className="h-8 w-8" />
              )}
            </Button>
          </div>

          <p className="text-center text-sm text-gray-600 mt-2">
            {isRecording
              ? "🎤 Listening... Click to stop"
              : isConnected
                ? "Click to start voice conversation"
                : "Connect to start chatting"
            }
          </p>
        </div>

        {/* Text Input Alternative */}
        <div className="mb-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Or type your message here..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={!isConnected}
            />
            <Button
              onClick={handleSendText}
              disabled={!isConnected || !textInput.trim()}
              className="flex items-center space-x-2"
            >
              <MessageSquare className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Chat Messages */}
        {messages.length > 0 && (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            <h4 className="font-medium text-sm text-gray-700">Conversation:</h4>
            {messages.map((message, index) => (
              <div
                key={index}
                className={`p-3 rounded-lg ${
                  message.type === "user"
                    ? "bg-blue-50 border-l-4 border-blue-400"
                    : "bg-gray-50 border-l-4 border-gray-400"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1">
                      {message.type === "user" ? "You" : "Hume AI"}
                    </p>
                    <p className="text-sm">{message.content}</p>
                  </div>

                  <div className="text-xs text-gray-500">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>

                {/* Emotion badges */}
                {message.emotions && formatEmotions(message.emotions).length > 0 && (
                  <div className="flex space-x-1 mt-2">
                    {formatEmotions(message.emotions).map(({ emotion, score }) => (
                      <Badge key={emotion} variant="outline" className="text-xs">
                        {emotion} {score}%
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {!isConnected && !error && (
          <div className="text-center py-4">
            <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin text-blue-600" />
            <p className="text-sm text-gray-600">Connecting to Hume AI...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}