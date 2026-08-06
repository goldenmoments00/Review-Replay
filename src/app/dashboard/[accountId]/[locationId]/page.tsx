"use client";

import { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, Star, Search, RefreshCw, Send, Copy, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "@/contexts/settings-context";

interface Reviewer {
  displayName: string;
  profilePhotoUrl?: string;
  isAnonymous?: boolean;
}

interface ReviewReply {
  comment: string;
  updateTime: string;
}

interface Review {
  name: string;
  reviewId: string;
  reviewer: Reviewer;
  starRating: string;
  comment?: string;
  createTime: string;
  updateTime: string;
  reviewReply?: ReviewReply;
}

const parseRating = (ratingStr: string) => {
  const map: Record<string, number> = {
    ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5,
  };
  return map[ratingStr] || 0;
};

export default function ReviewsPage({ params }: { params: Promise<{ accountId: string; locationId: string }> }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessName = searchParams.get("title") || "Our Business";
  const { settings } = useSettings();
  
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL"); // ALL, REPLIED, UNREPLIED, 5STAR, 4STAR...
  const [search, setSearch] = useState("");
  
  // Unwrap params using React.use()
  const unwrappedParams = use(params);
  const { accountId, locationId } = unwrappedParams;

  // AI Reply State
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyStyle, setReplyStyle] = useState("Warm & Friendly");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const fetchReviews = async () => {
    setLoading(true);
    const token = localStorage.getItem("gm_access_token");
    if (!token) {
      toast.error("Not authenticated");
      router.push("/");
      return;
    }

    try {
      const res = await fetch(`/api/google/reviews?accountId=${accountId}&locationId=${locationId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch reviews");

      setReviews(data.reviews || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, locationId]);

  const generateReply = async (review: Review) => {
    if (!settings.nvidiaApiKey) {
      toast.error("Please set your NVIDIA API key in settings.");
      return;
    }
    
    setIsGenerating(true);
    setActiveReplyId(review.reviewId);
    
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          reviewerName: review.reviewer.displayName,
          reviewText: review.comment || "No comment provided.",
          rating: parseRating(review.starRating),
          reviewStyle: replyStyle,
          apiKey: settings.nvidiaApiKey
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate reply");

      setReplyText(data.reply);
    } catch (err: any) {
      toast.error(err.message || "Failed to generate AI reply");
    } finally {
      setIsGenerating(false);
    }
  };

  const publishReply = async (reviewId: string) => {
    const token = localStorage.getItem("gm_access_token");
    if (!token) return;

    setIsPublishing(true);
    try {
      const res = await fetch("/api/google/reply", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          accountId,
          locationId,
          reviewId,
          replyText
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish reply");

      toast.success("Reply published successfully");
      setActiveReplyId(null);
      setReplyText("");
      fetchReviews(); // refresh
    } catch (err: any) {
      toast.error(err.message || "Failed to publish reply");
    } finally {
      setIsPublishing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(replyText);
    toast.success("Copied to clipboard");
  };

  const filteredReviews = reviews.filter(r => {
    if (filter === "REPLIED" && !r.reviewReply) return false;
    if (filter === "UNREPLIED" && r.reviewReply) return false;
    if (filter === "5STAR" && parseRating(r.starRating) !== 5) return false;
    if (filter === "4STAR" && parseRating(r.starRating) !== 4) return false;
    if (filter === "3STAR" && parseRating(r.starRating) !== 3) return false;
    
    if (search) {
      const s = search.toLowerCase();
      const matchesName = r.reviewer.displayName.toLowerCase().includes(s);
      const matchesComment = r.comment?.toLowerCase().includes(s) || false;
      if (!matchesName && !matchesComment) return false;
    }
    
    return true;
  });

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + parseRating(r.starRating), 0) / reviews.length).toFixed(1) 
    : "0.0";
  const unrepliedCount = reviews.filter(r => !r.reviewReply).length;

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Top Bar */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-muted p-6 rounded-2xl border border-border backdrop-blur-md">
          <div>
            <Button variant="link" className="text-muted-foreground pl-0 mb-2" onClick={() => router.push("/dashboard")}>
              &larr; Back to Profiles
            </Button>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Review Manager</h1>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <p className="text-3xl font-bold text-primary">{averageRating}</p>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg Rating</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-foreground">{reviews.length}</p>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Total</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-red-400">{unrepliedCount}</p>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Pending</p>
            </div>
          </div>
        </header>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or review..." 
              className="pl-10 bg-card border-border"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-4">
            <Select value={filter} onValueChange={(val) => setFilter(val || "ALL")}>
              <SelectTrigger className="w-[180px] bg-card border-border">
                <SelectValue placeholder="Filter by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Reviews</SelectItem>
                <SelectItem value="REPLIED">With Reply</SelectItem>
                <SelectItem value="UNREPLIED">Without Reply</SelectItem>
                <SelectItem value="5STAR">5 Stars</SelectItem>
                <SelectItem value="4STAR">4 Stars</SelectItem>
                <SelectItem value="3STAR">3 Stars</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={fetchReviews} disabled={loading} className="border-border">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Reviews List */}
        {loading && reviews.length === 0 ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="text-center py-20 bg-muted rounded-xl border border-border">
            <p className="text-xl text-muted-foreground">No reviews found matching your criteria.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <AnimatePresence>
              {filteredReviews.map((review, idx) => {
                const rating = parseRating(review.starRating);
                const isReplying = activeReplyId === review.reviewId;
                
                return (
                  <motion.div
                    key={review.reviewId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card className={`border-border backdrop-blur-md overflow-hidden transition-colors ${review.reviewReply ? 'bg-green-50/80 border-green-200' : 'bg-red-50/80 border-red-200'}`}>
                      <CardHeader className="flex flex-row items-start gap-4 pb-2">
                        <Avatar className="w-12 h-12 border border-border">
                          <AvatarImage src={review.reviewer.profilePhotoUrl} />
                          <AvatarFallback className="bg-primary/20 text-primary">
                            {review.reviewer.displayName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <CardTitle className="text-lg font-bold">{review.reviewer.displayName}</CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className={`w-4 h-4 ${i < rating ? 'text-primary fill-primary' : 'text-muted-foreground/30'}`} />
                              ))}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {new Date(review.createTime).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        {review.reviewReply ? (
                          <Badge variant="outline" className="bg-green-100 text-green-700 border-green-300">Replied</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-red-100 text-red-700 border-red-300">Pending</Badge>
                        )}
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-sm/relaxed text-foreground/90">
                          {review.comment || <span className="italic text-muted-foreground">No written comment provided.</span>}
                        </p>

                        {review.reviewReply && !isReplying && (
                          <div className="mt-4 p-4 bg-muted rounded-lg border border-border">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-semibold text-primary uppercase">Your Reply</span>
                              <span className="text-xs text-muted-foreground">{new Date(review.reviewReply.updateTime).toLocaleDateString()}</span>
                            </div>
                            <p className="text-sm text-foreground/80">{review.reviewReply.comment}</p>
                          </div>
                        )}

                        {isReplying && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            className="mt-6 space-y-4 border-t border-border pt-6"
                          >
                            <div className="flex items-center gap-4">
                              <label className="text-sm font-medium">Style:</label>
                              <Select value={replyStyle} onValueChange={(val) => setReplyStyle(val || "Warm & Friendly")}>
                                <SelectTrigger className="w-[180px] h-8 bg-background border-border">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Warm & Friendly">Warm & Friendly</SelectItem>
                                  <SelectItem value="Professional">Professional</SelectItem>
                                  <SelectItem value="Luxury Brand">Luxury Brand</SelectItem>
                                  <SelectItem value="Short & Simple">Short & Simple</SelectItem>
                                  <SelectItem value="Personalized">Personalized</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div className="relative">
                              <Textarea 
                                className="min-h-[120px] bg-card border-primary/30 focus-visible:ring-primary/50 text-sm/relaxed"
                                value={replyText}
                                onChange={e => setReplyText(e.target.value)}
                                disabled={isGenerating || isPublishing}
                                placeholder={isGenerating ? "AI is typing..." : "Edit your reply here..."}
                              />
                              {isGenerating && (
                                <div className="absolute inset-0 flex items-center justify-center bg-card backdrop-blur-[2px] rounded-md">
                                  <div className="flex gap-1">
                                    <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                    <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                    <span className="w-2 h-2 bg-primary rounded-full animate-bounce"></span>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="flex justify-between items-center">
                              <Button variant="ghost" size="sm" onClick={() => setActiveReplyId(null)} disabled={isGenerating || isPublishing}>
                                Cancel
                              </Button>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => generateReply(review)} disabled={isGenerating || isPublishing}>
                                  <RotateCcw className="w-4 h-4 mr-2" />
                                  Regenerate
                                </Button>
                                <Button variant="outline" size="sm" onClick={copyToClipboard} disabled={isGenerating || isPublishing || !replyText}>
                                  <Copy className="w-4 h-4 mr-2" />
                                  Copy
                                </Button>
                                <Button size="sm" onClick={() => publishReply(review.reviewId)} disabled={isGenerating || isPublishing || !replyText}>
                                  {isPublishing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                                  Publish to Google
                                </Button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </CardContent>
                      
                      {!isReplying && (
                        <CardFooter className="pt-0 border-t border-border pt-4 flex justify-between">
                          <Button variant="ghost" size="sm" onClick={() => {
                             // Attempt to open in google maps via generic search
                             window.open(`https://www.google.com/search?q=${encodeURIComponent(businessName)}+${encodeURIComponent(review.reviewer.displayName)}+review`, "_blank");
                          }}>
                            View in Google
                          </Button>
                          <Button variant="default" size="sm" onClick={() => {
                             setActiveReplyId(review.reviewId);
                             if (!review.reviewReply) {
                               // Generate immediately if there's no reply yet
                               generateReply(review);
                             } else {
                               setReplyText(review.reviewReply.comment);
                             }
                          }}>
                            {review.reviewReply ? "Edit Reply with AI" : "Generate AI Reply"}
                          </Button>
                        </CardFooter>
                      )}
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
