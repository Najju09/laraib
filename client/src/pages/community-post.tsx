import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation, useParams } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ArrowBigUp, ArrowBigDown, MessageSquare, Trash2, Reply, Bookmark, BookmarkCheck, Flag } from "lucide-react";

type PostDetail = {
  id: string;
  userId: string;
  categoryId: string;
  title: string;
  body: string;
  upvotes: number;
  downvotes: number;
  commentCount: number;
  createdAt: string;
  author: { id: string; firstName: string; lastName: string; profileImageUrl: string | null } | null;
  category: { id: string; name: string; slug: string } | null;
  userVote: number;
};

type CommentData = {
  id: string;
  postId: string;
  userId: string;
  parentId: string | null;
  body: string;
  upvotes: number;
  downvotes: number;
  createdAt: string;
  author: { id: string; firstName: string; lastName: string; profileImageUrl: string | null } | null;
  userVote: number;
};

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function VoteButtons({ targetType, targetId, upvotes, downvotes, userVote, postId }: {
  targetType: string; targetId: string; upvotes: number; downvotes: number; userVote: number; postId: string;
}) {
  const { toast } = useToast();
  const voteMutation = useMutation({
    mutationFn: async (value: number) => {
      await apiRequest("POST", "/api/community/vote", { targetType, targetId, value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community"] });
    },
    onError: () => toast({ title: "Failed to vote", variant: "destructive" }),
  });

  const score = (upvotes || 0) - (downvotes || 0);

  return (
    <div className="flex items-center gap-1">
      <Button
        size="icon"
        variant="ghost"
        className={`toggle-elevate ${userVote === 1 ? "toggle-elevated text-chart-2" : ""}`}
        onClick={() => voteMutation.mutate(1)}
        disabled={voteMutation.isPending}
        data-testid={`button-upvote-${targetId}`}
      >
        <ArrowBigUp className="w-5 h-5" />
      </Button>
      <span className="text-sm font-medium min-w-[2ch] text-center" data-testid={`text-score-${targetId}`}>{score}</span>
      <Button
        size="icon"
        variant="ghost"
        className={`toggle-elevate ${userVote === -1 ? "toggle-elevated text-destructive" : ""}`}
        onClick={() => voteMutation.mutate(-1)}
        disabled={voteMutation.isPending}
        data-testid={`button-downvote-${targetId}`}
      >
        <ArrowBigDown className="w-5 h-5" />
      </Button>
    </div>
  );
}

function CommentItem({ comment, postId, userId, depth = 0, allComments, onReply }: {
  comment: CommentData; postId: string; userId?: string; depth?: number; allComments: CommentData[]; onReply: (id: string) => void;
}) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/community/comments/${comment.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community"] });
      toast({ title: "Comment deleted" });
    },
    onError: () => toast({ title: "Failed to delete comment", variant: "destructive" }),
  });

  const replies = allComments.filter(c => c.parentId === comment.id);
  const initials = comment.author ? `${comment.author.firstName[0]}${comment.author.lastName[0]}` : "?";

  return (
    <div className={depth > 0 ? "ml-6 border-l-2 border-muted pl-4" : ""} data-testid={`comment-${comment.id}`}>
      <div className="py-3 space-y-2">
        <div className="flex items-center gap-2">
          <Avatar className="w-6 h-6">
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium">
            {comment.author ? `${comment.author.firstName} ${comment.author.lastName}` : "Unknown"}
          </span>
          <span className="text-xs text-muted-foreground">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="text-sm leading-relaxed" data-testid={`text-comment-body-${comment.id}`}>{comment.body}</p>
        <div className="flex items-center gap-2">
          <VoteButtons
            targetType="comment"
            targetId={comment.id}
            upvotes={comment.upvotes}
            downvotes={comment.downvotes}
            userVote={comment.userVote}
            postId={postId}
          />
          {depth < 3 && (
            <Button size="sm" variant="ghost" onClick={() => onReply(comment.id)} data-testid={`button-reply-${comment.id}`}>
              <Reply className="w-3.5 h-3.5 mr-1" /> {t('common.reply')}
            </Button>
          )}
          {userId && (comment.userId === userId) && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              data-testid={`button-delete-comment-${comment.id}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>
      {replies.map(reply => (
        <CommentItem
          key={reply.id}
          comment={reply}
          postId={postId}
          userId={userId}
          depth={depth + 1}
          allComments={allComments}
          onReply={onReply}
        />
      ))}
    </div>
  );
}

export default function CommunityPostPage() {
  const params = useParams<{ id: string }>();
  const postId = params.id!;
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [commentBody, setCommentBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");

  const { data: post, isLoading: postLoading } = useQuery<PostDetail>({
    queryKey: ["/api/community", "post", postId],
    queryFn: async () => {
      const res = await fetch(`/api/community/posts/${postId}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const { data: comments = [], isLoading: commentsLoading } = useQuery<CommentData[]>({
    queryKey: ["/api/community", "comments", postId],
    queryFn: async () => {
      const res = await fetch(`/api/community/posts/${postId}/comments`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const commentMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/community/posts/${postId}/comments`, {
        body: commentBody,
        parentId: replyTo || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community"] });
      setCommentBody("");
      setReplyTo(null);
      toast({ title: "Comment posted" });
    },
    onError: () => toast({ title: "Failed to post comment", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/community/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community"] });
      toast({ title: "Post deleted" });
      setLocation("/community");
    },
    onError: () => toast({ title: "Failed to delete post", variant: "destructive" }),
  });

  const { data: bookmarkStatus } = useQuery<boolean>({
    queryKey: ["/api/bookmarks", "check", postId],
    queryFn: async () => {
      const res = await fetch("/api/bookmarks");
      const bmarks = await res.json();
      return bmarks.some((b: any) => b.postId === postId);
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      if (bookmarkStatus) {
        await apiRequest("DELETE", `/api/bookmarks/${postId}`);
      } else {
        await apiRequest("POST", "/api/bookmarks", { postId });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookmarks"] });
      toast({ title: bookmarkStatus ? "Bookmark removed" : "Post saved" });
    },
    onError: () => toast({ title: "Failed to update bookmark", variant: "destructive" }),
  });

  const reportMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/flags", {
        targetType: "post",
        targetId: postId,
        reason: reportReason,
        description: reportDescription,
      });
    },
    onSuccess: () => {
      setShowReportDialog(false);
      setReportReason("");
      setReportDescription("");
      toast({ title: "Report submitted", description: "Thank you for helping keep the community safe" });
    },
    onError: () => toast({ title: "Failed to submit report", variant: "destructive" }),
  });

  const topLevelComments = comments.filter(c => !c.parentId);
  const replyingToComment = replyTo ? comments.find(c => c.id === replyTo) : null;

  if (postLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center space-y-4">
          <h2 className="text-lg font-semibold">Post not found</h2>
          <Button onClick={() => setLocation("/community")} data-testid="button-back-community">{t('common.back')}</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 flex items-center justify-between gap-4 h-14">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/community")} data-testid="button-back-feed">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="font-semibold text-lg">{t('community.title')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {post.category && <Badge variant="secondary">{post.category.name}</Badge>}
            <div className="flex items-center gap-2">
              <Avatar className="w-6 h-6">
                <AvatarFallback className="text-xs">
                  {post.author ? `${post.author.firstName[0]}${post.author.lastName[0]}` : "?"}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium" data-testid="text-post-author">
                {post.author ? `${post.author.firstName} ${post.author.lastName}` : "Unknown"}
              </span>
            </div>
            <span className="text-xs text-muted-foreground" data-testid="text-post-time">{timeAgo(post.createdAt)}</span>
          </div>

          <h2 className="text-xl font-bold leading-snug" data-testid="text-post-title">{post.title}</h2>
          <p className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="text-post-body">{post.body}</p>

          <div className="flex items-center gap-3 pt-2 border-t">
            <VoteButtons
              targetType="post"
              targetId={post.id}
              upvotes={post.upvotes}
              downvotes={post.downvotes}
              userVote={post.userVote}
              postId={post.id}
            />
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <MessageSquare className="w-4 h-4" />
              {post.commentCount || 0}
            </span>
            <div className="flex items-center gap-1 ml-auto">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => bookmarkMutation.mutate()}
                disabled={bookmarkMutation.isPending}
                data-testid="button-bookmark"
              >
                {bookmarkStatus ? <BookmarkCheck className="w-4 h-4 text-primary" /> : <Bookmark className="w-4 h-4" />}
              </Button>
              {user && post.userId !== user.id && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setShowReportDialog(true)}
                  data-testid="button-report"
                >
                  <Flag className="w-4 h-4" />
                </Button>
              )}
              {user && (post.userId === user.id || user.role === "admin") && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => deleteMutation.mutate()}
                  disabled={deleteMutation.isPending}
                  data-testid="button-delete-post"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" /> {t('community.deletePost')}
                </Button>
              )}
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <h3 className="font-semibold" data-testid="text-comments-heading">
            {t('community.comments')} ({post.commentCount || 0})
          </h3>

          <Card className="p-4 space-y-3">
            {replyingToComment && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 rounded-md px-3 py-2">
                <Reply className="w-3.5 h-3.5" />
                Replying to {replyingToComment.author?.firstName || "someone"}
                <Button size="sm" variant="ghost" onClick={() => setReplyTo(null)} className="ml-auto h-6 px-2 text-xs" data-testid="button-cancel-reply">
                  {t('common.cancel')}
                </Button>
              </div>
            )}
            <Textarea
              placeholder={replyTo ? t('community.writeComment') : t('community.writeComment')}
              value={commentBody}
              onChange={e => setCommentBody(e.target.value)}
              className="min-h-[80px]"
              data-testid="input-comment"
            />
            <div className="flex justify-end">
              <Button
                onClick={() => commentMutation.mutate()}
                disabled={!commentBody.trim() || commentMutation.isPending}
                data-testid="button-submit-comment"
              >
                {commentMutation.isPending ? t('community.publishing') : t('community.postComment')}
              </Button>
            </div>
          </Card>

          {commentsLoading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ))}
            </div>
          ) : topLevelComments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">{t('community.noComments')}. {t('community.beFirstToComment')}</p>
          ) : (
            <div className="space-y-1">
              {topLevelComments.map(comment => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  postId={postId}
                  userId={user?.id}
                  allComments={comments}
                  onReply={setReplyTo}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Post</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Reason</label>
              <select
                value={reportReason}
                onChange={e => setReportReason(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                data-testid="select-report-reason"
              >
                <option value="">Select a reason</option>
                <option value="spam">Spam</option>
                <option value="harassment">Harassment</option>
                <option value="inappropriate">Inappropriate content</option>
                <option value="misinformation">Misinformation</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Details (optional)</label>
              <Textarea
                value={reportDescription}
                onChange={e => setReportDescription(e.target.value)}
                placeholder="Provide additional details..."
                className="min-h-[80px]"
                data-testid="input-report-description"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowReportDialog(false)} data-testid="button-cancel-report">{t('common.cancel')}</Button>
              <Button
                onClick={() => reportMutation.mutate()}
                disabled={!reportReason || reportMutation.isPending}
                variant="destructive"
                data-testid="button-submit-report"
              >
                {reportMutation.isPending ? "Submitting..." : "Submit Report"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
