import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Progress } from "./components/ui/progress";
import { Alert, AlertDescription } from "./components/ui/alert";
import { Loader2, Youtube, Clock, CheckCircle, XCircle, ExternalLink } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const YouTubeThreads = () => {
  const [url, setUrl] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [threads, setThreads] = useState([]);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);

  // Test URLs for quick testing
  const testUrls = [
    "https://youtu.be/KPxTekxQjzc?si=eNGf45Ji4Iy8TaFX",
    "https://www.youtube.com/watch?v=KPxTekxQjzc", 
    "https://youtu.be/yG5d5UaGz1M?si=z-AxPe0R7kJZJ8ZL"
  ];

  const validateYouTubeUrl = (url) => {
    const patterns = [
      /^(https?:\/\/)?(www\.)?(youtube|youtu|youtube-nocookie)\.(com|be)\//,
      /^(https?:\/\/)?(m\.)?youtube\.com\//,
      /^(https?:\/\/)?youtu\.be\//
    ];
    return patterns.some(pattern => pattern.test(url));
  };

  const processVideo = async () => {
    if (!url.trim()) {
      setError("Please enter a YouTube URL");
      return;
    }

    if (!validateYouTubeUrl(url)) {
      setError("Invalid YouTube URL. Please provide a valid YouTube URL (youtube.com or youtu.be)");
      return;
    }

    setError("");
    setIsProcessing(true);
    setProgress(0);

    try {
      const response = await axios.post(`${API}/process-video`, {
        youtube_url: url
      });

      const videoId = response.data.id;
      setCurrentVideo({ id: videoId, status: "processing" });
      
      // Poll for status updates
      pollStatus(videoId);
      
    } catch (err) {
      console.error("Processing error:", err);
      setError(err.response?.data?.detail || "Failed to process video. Please try again.");
      setIsProcessing(false);
    }
  };

  const pollStatus = async (videoId) => {
    const maxAttempts = 60; // 5 minutes max
    let attempts = 0;

    const checkStatus = async () => {
      try {
        const statusResponse = await axios.get(`${API}/status/${videoId}`);
        const status = statusResponse.data;
        
        setProgress(status.progress || 0);
        
        if (status.status === "completed") {
          // Fetch the completed thread
          const threadResponse = await axios.get(`${API}/thread/${videoId}`);
          setCurrentVideo(threadResponse.data);
          setIsProcessing(false);
          loadAllThreads(); // Refresh threads list
          return;
        } else if (status.status === "failed") {
          setError(status.message || "Processing failed");
          setIsProcessing(false);
          return;
        }
        
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(checkStatus, 3000); // Check every 3 seconds
        } else {
          setError("Processing timeout. Please try again.");
          setIsProcessing(false);
        }
      } catch (err) {
        console.error("Status check error:", err);
        setError("Failed to check processing status");
        setIsProcessing(false);
      }
    };

    checkStatus();
  };

  const loadAllThreads = async () => {
    try {
      const response = await axios.get(`${API}/threads`);
      setThreads(response.data.filter(thread => thread.status === "completed"));
    } catch (err) {
      console.error("Failed to load threads:", err);
    }
  };

  useEffect(() => {
    loadAllThreads();
  }, []);

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "";
    return `⏱️ ${timestamp}`;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "failed":
        return <XCircle className="w-5 h-5 text-red-500" />;
      case "processing":
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Youtube className="w-8 h-8 text-red-500" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent">
              YouTube Thread Converter
            </h1>
          </div>
          <p className="text-slate-600 text-lg">
            Convert YouTube videos into Twitter-like thread summaries
          </p>
        </div>

        {/* URL Input */}
        <Card className="mb-8 shadow-lg border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ExternalLink className="w-5 h-5" />
              Enter YouTube URL
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="https://youtube.com/watch?v=... or https://youtu.be/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="flex-1 border-slate-200 focus:border-red-300 focus:ring-red-100"
                disabled={isProcessing}
              />
              <Button 
                onClick={processVideo}
                disabled={isProcessing || !url.trim()}
                className="bg-red-600 hover:bg-red-700 text-white px-6"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Generate Threads"
                )}
              </Button>
            </div>

            {/* Test URLs */}
            <div className="space-y-2">
              <p className="text-sm text-slate-500">Quick test with these URLs:</p>
              <div className="flex flex-wrap gap-2">
                {testUrls.map((testUrl, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setUrl(testUrl)}
                    disabled={isProcessing}
                    className="text-xs hover:bg-red-50 hover:border-red-200"
                  >
                    Test URL {index + 1}
                  </Button>
                ))}
              </div>
            </div>

            {/* Progress Bar */}
            {isProcessing && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Processing video...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}

            {/* Error Display */}
            {error && (
              <Alert className="border-red-200 bg-red-50">
                <XCircle className="h-4 w-4 text-red-500" />
                <AlertDescription className="text-red-700">
                  {error}
                  {error.includes("Invalid YouTube URL") && (
                    <div className="mt-2 text-sm">
                      <p>Supported formats:</p>
                      <ul className="list-disc list-inside ml-2">
                        <li>https://youtube.com/watch?v=VIDEO_ID</li>
                        <li>https://youtu.be/VIDEO_ID</li>
                        <li>https://m.youtube.com/watch?v=VIDEO_ID</li>
                      </ul>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Current Processing Result */}
        {currentVideo && currentVideo.status === "completed" && (
          <Card className="mb-8 shadow-lg border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl text-slate-800 mb-2">
                    {currentVideo.title}
                  </CardTitle>
                  <div className="flex items-center gap-4 text-sm text-slate-600">
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Completed
                    </Badge>
                    {currentVideo.duration && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {currentVideo.duration}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-800 border-b pb-2">
                  🧵 Thread Summary ({currentVideo.thread_points?.length || 0} points)
                </h3>
                <div className="space-y-3">
                  {currentVideo.thread_points?.map((point, index) => (
                    <div 
                      key={point.id} 
                      className="bg-slate-50 rounded-lg p-4 border-l-4 border-red-400 hover:bg-slate-100 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <Badge className="bg-red-600 text-white shrink-0 min-w-[2rem] justify-center">
                          {point.order}
                        </Badge>
                        <div className="flex-1">
                          <p className="text-slate-800 leading-relaxed">
                            {point.content}
                          </p>
                          {point.timestamp && (
                            <div className="mt-2 text-xs text-slate-500">
                              {formatTimestamp(point.timestamp)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Previous Threads */}
        {threads.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-800 border-b pb-2">
              Recent Threads
            </h2>
            <div className="grid gap-4">
              {threads.slice(0, 5).map((thread) => (
                <Card key={thread.id} className="shadow-md border-0 bg-white/70 backdrop-blur-sm hover:bg-white/90 transition-all">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg text-slate-800 line-clamp-2">
                        {thread.title}
                      </CardTitle>
                      <div className="flex items-center gap-2 shrink-0">
                        {getStatusIcon(thread.status)}
                        <Badge variant="outline" className="text-xs">
                          {thread.thread_points?.length || 0} points
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center justify-between text-sm text-slate-600">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {thread.duration || "Unknown duration"}
                      </span>
                      <span>
                        {new Date(thread.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default YouTubeThreads;