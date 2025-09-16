import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Textarea } from "./components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Progress } from "./components/ui/progress";
import { Alert, AlertDescription } from "./components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Loader2, Youtube, Clock, CheckCircle, XCircle, ExternalLink, Mail, MessageSquare, Users } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const YouTubeThreads = () => {
  const [url, setUrl] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [threads, setThreads] = useState([]);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    email: "",
    requirements: ""
  });
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [contactError, setContactError] = useState("");
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);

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

  // Contact form functions
  const handleContactInputChange = (field, value) => {
    setContactForm(prev => ({
      ...prev,
      [field]: value
    }));
    setContactError("");
  };

  const validateEmail = (email) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  };

  const submitContactForm = async () => {
    if (!contactForm.email.trim()) {
      setContactError("Email is required");
      return;
    }

    if (!validateEmail(contactForm.email)) {
      setContactError("Please enter a valid email address");
      return;
    }

    if (!contactForm.requirements.trim()) {
      setContactError("Requirements field is required");
      return;
    }

    if (contactForm.requirements.trim().length < 10) {
      setContactError("Requirements must be at least 10 characters long");
      return;
    }

    setIsSubmittingContact(true);
    setContactError("");

    try {
      const response = await axios.post(`${API}/contact`, {
        email: contactForm.email.trim(),
        requirements: contactForm.requirements.trim()
      });

      setContactSuccess(true);
      setContactForm({ email: "", requirements: "" });
      
      // Auto close dialog after success
      setTimeout(() => {
        setIsContactDialogOpen(false);
        setContactSuccess(false);
      }, 2000);

    } catch (err) {
      console.error("Contact form error:", err);
      setContactError(err.response?.data?.detail || "Failed to submit contact form. Please try again.");
    } finally {
      setIsSubmittingContact(false);
    }
  };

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
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="flex items-center justify-center gap-2 sm:gap-3 mb-3 sm:mb-4">
            <Youtube className="w-6 h-6 sm:w-8 sm:h-8 text-red-500" />
            <h1 className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent">
              YouTube Thread Converter
            </h1>
          </div>
          <p className="text-slate-600 text-base sm:text-lg px-4 mb-4">
            Convert YouTube videos into Twitter-like thread summaries
          </p>
          
          {/* Contact CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Dialog open={isContactDialogOpen} onOpenChange={setIsContactDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  variant="outline" 
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0 px-6 py-2 mobile-btn"
                >
                  <Users className="w-4 h-4 mr-2" />
                  Get Custom Solution
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Mail className="w-5 h-5 text-blue-600" />
                    Contact Us
                  </DialogTitle>
                </DialogHeader>
                
                {contactSuccess ? (
                  <div className="text-center py-6">
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-green-700 mb-2">
                      Thank You!
                    </h3>
                    <p className="text-slate-600">
                      We've received your message and will get back to you soon.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Email Address *
                      </label>
                      <Input
                        type="email"
                        placeholder="your@email.com"
                        value={contactForm.email}
                        onChange={(e) => handleContactInputChange("email", e.target.value)}
                        className="mobile-input"
                        disabled={isSubmittingContact}
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Requirements *
                      </label>
                      <Textarea
                        placeholder="Tell us about your project requirements, use case, or how we can help you..."
                        value={contactForm.requirements}
                        onChange={(e) => handleContactInputChange("requirements", e.target.value)}
                        rows={4}
                        className="mobile-input resize-none"
                        disabled={isSubmittingContact}
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Minimum 10 characters ({contactForm.requirements.length}/2000)
                      </p>
                    </div>

                    {contactError && (
                      <Alert className="border-red-200 bg-red-50">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <AlertDescription className="text-red-700 text-sm">
                          {contactError}
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        onClick={() => setIsContactDialogOpen(false)}
                        disabled={isSubmittingContact}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={submitContactForm}
                        disabled={isSubmittingContact || !contactForm.email.trim() || !contactForm.requirements.trim()}
                        className="flex-1 bg-blue-600 hover:bg-blue-700"
                      >
                        {isSubmittingContact ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Send Message
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* URL Input */}
        <Card className="mb-6 sm:mb-8 shadow-lg border-0 bg-white/80 backdrop-blur-sm mobile-card">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" />
              Enter YouTube URL
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="https://youtube.com/watch?v=... or https://youtu.be/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="flex-1 border-slate-200 focus:border-red-300 focus:ring-red-100 mobile-input"
                disabled={isProcessing}
              />
              <Button 
                onClick={processVideo}
                disabled={isProcessing || !url.trim()}
                className="bg-red-600 hover:bg-red-700 text-white px-4 sm:px-6 mobile-btn w-full sm:w-auto"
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
              <p className="text-xs sm:text-sm text-slate-500">Quick test with these URLs:</p>
              <div className="flex flex-col sm:flex-row gap-2 mobile-flex-row">
                {testUrls.map((testUrl, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setUrl(testUrl)}
                    disabled={isProcessing}
                    className="text-xs hover:bg-red-50 hover:border-red-200 mobile-btn flex-1 sm:flex-none"
                  >
                    Test URL {index + 1}
                  </Button>
                ))}
              </div>
            </div>

            {/* Progress Bar */}
            {isProcessing && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs sm:text-sm text-slate-600">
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
                <AlertDescription className="text-red-700 text-sm">
                  {error}
                  {error.includes("Invalid YouTube URL") && (
                    <div className="mt-2 text-xs sm:text-sm">
                      <p>Supported formats:</p>
                      <ul className="list-disc list-inside ml-2 space-y-1">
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
          <Card className="mb-6 sm:mb-8 shadow-lg border-0 bg-white/90 backdrop-blur-sm mobile-card">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex-1">
                  <CardTitle className="text-lg sm:text-xl text-slate-800 mb-2 leading-tight">
                    {currentVideo.title}
                  </CardTitle>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-slate-600">
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 w-fit">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Completed
                    </Badge>
                    {currentVideo.duration && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                        {currentVideo.duration}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 sm:space-y-4">
                <h3 className="font-semibold text-slate-800 border-b pb-2 text-sm sm:text-base">
                  🧵 Thread Summary ({currentVideo.thread_points?.length || 0} points)
                </h3>
                <div className="space-y-3 mobile-space-y-3">
                  {currentVideo.thread_points?.map((point, index) => (
                    <div 
                      key={point.id} 
                      className="bg-slate-50 rounded-lg p-3 sm:p-4 border-l-4 border-red-400 hover:bg-slate-100 transition-colors"
                    >
                      <div className="flex items-start gap-2 sm:gap-3">
                        <Badge className="bg-red-600 text-white shrink-0 mobile-badge text-xs sm:text-sm">
                          {point.order}
                        </Badge>
                        <div className="flex-1 min-w-0">
                          <p className="text-slate-800 leading-relaxed text-sm sm:text-base">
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
          <div className="space-y-3 sm:space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 border-b pb-2">
              Recent Threads
            </h2>
            <div className="grid gap-3 sm:gap-4 mobile-grid">
              {threads.slice(0, 5).map((thread) => (
                <Card key={thread.id} className="shadow-md border-0 bg-white/70 backdrop-blur-sm hover:bg-white/90 transition-all mobile-card">
                  <CardHeader className="pb-2 sm:pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <CardTitle className="text-base sm:text-lg text-slate-800 line-clamp-2 leading-tight">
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
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-0 text-xs sm:text-sm text-slate-600">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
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