import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useRoute } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MessageCircle, X, Send } from "lucide-react";

interface ReviewPortfolio {
  id: string;
  title: string;
  slug: string;
  coverImageUrl: string | null;
}

interface FeedbackPin {
  id: string;
  portfolioId: string;
  reviewToken: string;
  xPercent: string;
  yPercent: string;
  comment: string;
  authorName: string;
  createdAt: string;
}

export default function PortfolioReview() {
  const [, params] = useRoute("/review/:slug/:token");
  const slug = params?.slug || "";
  const token = params?.token || "";
  const { toast } = useToast();

  const [clickPosition, setClickPosition] = useState<{ x: number; y: number } | null>(null);
  const [authorName, setAuthorName] = useState("");
  const [comment, setComment] = useState("");

  const { data: portfolio, isLoading: portfolioLoading } = useQuery<ReviewPortfolio>({
    queryKey: ["/api/public/review", slug, token],
    queryFn: async () => {
      const res = await fetch(`/api/public/review/${slug}/${token}`);
      if (!res.ok) throw new Error("Failed to fetch portfolio");
      return res.json();
    },
    enabled: !!slug && !!token,
  });

  const { data: pins = [], isLoading: pinsLoading } = useQuery<FeedbackPin[]>({
    queryKey: ["/api/public/review", slug, token, "pins"],
    queryFn: async () => {
      const res = await fetch(`/api/public/review/${slug}/${token}/pins`);
      if (!res.ok) throw new Error("Failed to fetch pins");
      return res.json();
    },
    enabled: !!slug && !!token,
  });

  const createPinMutation = useMutation({
    mutationFn: async (data: { xPercent: string; yPercent: string; comment: string; authorName: string }) => {
      const res = await apiRequest("POST", `/api/public/review/${slug}/${token}/pins`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/public/review", slug, token, "pins"] });
      setClickPosition(null);
      setAuthorName("");
      setComment("");
      toast({ title: "Feedback added", description: "Your comment pin has been placed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add feedback pin.", variant: "destructive" });
    },
  });

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setClickPosition({ x, y });
  };

  const handleSubmitPin = () => {
    if (!authorName.trim() || !comment.trim() || !clickPosition) return;
    createPinMutation.mutate({
      xPercent: clickPosition.x.toFixed(2),
      yPercent: clickPosition.y.toFixed(2),
      comment: comment.trim(),
      authorName: authorName.trim(),
    });
  };

  if (portfolioLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-full max-w-4xl mx-auto px-4 space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-[500px] w-full rounded-md" />
        </div>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center space-y-3">
          <h2 className="text-lg font-semibold" data-testid="text-review-not-found">Review Not Found</h2>
          <p className="text-sm text-muted-foreground">This review link may be invalid or expired.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="page-portfolio-review">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 h-14">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <MessageCircle className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-tight" data-testid="text-review-title">
                {portfolio.title}
              </h1>
              <p className="text-xs text-muted-foreground">Click anywhere to leave feedback</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <MessageCircle className="w-3.5 h-3.5" />
            <span data-testid="text-pin-count">{pins.length} pin{pins.length !== 1 ? "s" : ""}</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div
          className="relative w-full min-h-[500px] rounded-md border bg-muted/30 cursor-crosshair select-none"
          onClick={handlePreviewClick}
          data-testid="area-review-preview"
          style={{ aspectRatio: "16/9" }}
        >
          {portfolio.coverImageUrl ? (
            <img
              src={portfolio.coverImageUrl}
              alt={portfolio.title}
              className="w-full h-full object-cover rounded-md"
              draggable={false}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <MessageCircle className="w-12 h-12 opacity-20" />
              <p className="text-sm font-medium">Portfolio Preview Area</p>
              <p className="text-xs">Click anywhere to drop a feedback pin</p>
            </div>
          )}

          {pins.map((pin) => (
            <Tooltip key={pin.id}>
              <TooltipTrigger asChild>
                <div
                  className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary border-2 border-primary-foreground flex items-center justify-center cursor-pointer z-10"
                  style={{
                    left: `${pin.xPercent}%`,
                    top: `${pin.yPercent}%`,
                  }}
                  data-testid={`pin-feedback-${pin.id}`}
                >
                  <MessageCircle className="w-3 h-3 text-primary-foreground" />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="font-semibold text-xs" data-testid={`text-pin-author-${pin.id}`}>{pin.authorName}</p>
                <p className="text-xs text-muted-foreground" data-testid={`text-pin-comment-${pin.id}`}>{pin.comment}</p>
              </TooltipContent>
            </Tooltip>
          ))}

          {clickPosition && (
            <>
              <div
                className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-destructive border-2 border-destructive-foreground animate-pulse z-20"
                style={{
                  left: `${clickPosition.x}%`,
                  top: `${clickPosition.y}%`,
                }}
              />
              <div
                className="absolute z-30"
                style={{
                  left: `${Math.min(clickPosition.x, 75)}%`,
                  top: `${clickPosition.y}%`,
                  transform: "translate(12px, -50%)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <Card className="p-3 space-y-2 w-56 shadow-md" data-testid="form-pin-comment">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Add Feedback</span>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setClickPosition(null)}
                      data-testid="button-cancel-pin"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <Input
                    placeholder="Your name"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="text-xs"
                    data-testid="input-pin-author"
                  />
                  <Textarea
                    placeholder="Your comment..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="text-xs resize-none"
                    rows={2}
                    data-testid="input-pin-comment"
                  />
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={handleSubmitPin}
                    disabled={!authorName.trim() || !comment.trim() || createPinMutation.isPending}
                    data-testid="button-submit-pin"
                  >
                    <Send className="w-3 h-3 mr-1" />
                    {createPinMutation.isPending ? "Sending..." : "Submit"}
                  </Button>
                </Card>
              </div>
            </>
          )}
        </div>

        {pins.length > 0 && (
          <div className="mt-6 space-y-3" data-testid="list-feedback-pins">
            <h2 className="text-sm font-semibold">All Feedback ({pins.length})</h2>
            <div className="grid gap-2">
              {pins.map((pin) => (
                <Card key={pin.id} className="p-3 flex items-start gap-3" data-testid={`card-pin-${pin.id}`}>
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MessageCircle className="w-3 h-3 text-primary-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium" data-testid={`text-card-pin-author-${pin.id}`}>{pin.authorName}</p>
                    <p className="text-xs text-muted-foreground" data-testid={`text-card-pin-comment-${pin.id}`}>{pin.comment}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}