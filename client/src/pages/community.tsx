import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { ArrowLeft, ArrowBigUp, ArrowBigDown, MessageSquare, Plus, Clock, TrendingUp, Trash2 } from "lucide-react";

type EnrichedPost = {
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

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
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

function VoteButtons({ targetType, targetId, upvotes, downvotes, userVote, size = "default" }: {
  targetType: string; targetId: string; upvotes: number; downvotes: number; userVote: number; size?: string;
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
  const iconSize = size === "sm" ? "w-4 h-4" : "w-5 h-5";

  return (
    <div className="flex items-center gap-1">
      <Button
        size="icon"
        variant="ghost"
        className={`toggle-elevate ${userVote === 1 ? "toggle-elevated text-chart-2" : ""}`}
        onClick={(e) => { e.stopPropagation(); voteMutation.mutate(1); }}
        disabled={voteMutation.isPending}
        data-testid={`button-upvote-${targetId}`}
      >
        <ArrowBigUp className={iconSize} />
      </Button>
      <span className="text-sm font-medium min-w-[2ch] text-center" data-testid={`text-score-${targetId}`}>{score}</span>
      <Button
        size="icon"
        variant="ghost"
        className={`toggle-elevate ${userVote === -1 ? "toggle-elevated text-destructive" : ""}`}
        onClick={(e) => { e.stopPropagation(); voteMutation.mutate(-1); }}
        disabled={voteMutation.isPending}
        data-testid={`button-downvote-${targetId}`}
      >
        <ArrowBigDown className={iconSize} />
      </Button>
    </div>
  );
}

function PostCard({ post, onClick }: { post: EnrichedPost; onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <Card
      className="p-4 hover-elevate cursor-pointer"
      onClick={onClick}
      data-testid={`card-post-${post.id}`}
    >
      <div className="flex gap-3">
        <VoteButtons
          targetType="post"
          targetId={post.id}
          upvotes={post.upvotes}
          downvotes={post.downvotes}
          userVote={post.userVote}
        />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            {post.category && (
              <Badge variant="secondary" data-testid={`badge-category-${post.id}`}>{post.category.name}</Badge>
            )}
            <span className="text-xs text-muted-foreground">
              {post.author ? `${post.author.firstName} ${post.author.lastName}` : "Unknown"}
            </span>
            <span className="text-xs text-muted-foreground">{timeAgo(post.createdAt)}</span>
          </div>
          <h3 className="font-semibold text-base leading-snug" data-testid={`text-post-title-${post.id}`}>
            {post.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2">{post.body}</p>
          <div className="flex items-center gap-3 pt-1">
            <span className="flex items-center gap-1 text-xs text-muted-foreground" data-testid={`text-comment-count-${post.id}`}>
              <MessageSquare className="w-3.5 h-3.5" />
              {post.commentCount || 0} {t('community.comments')}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function CreatePostDialog({ open, onOpenChange, categories }: { open: boolean; onOpenChange: (open: boolean) => void; categories: Category[] }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const { toast } = useToast();
  const { t } = useTranslation();

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/community/posts", { title, body, categoryId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community"] });
      toast({ title: "Post created" });
      setTitle("");
      setBody("");
      setCategoryId("");
      onOpenChange(false);
    },
    onError: () => toast({ title: "Failed to create post", variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('community.writePost')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-sm font-medium mb-2 block">{t('community.selectCategory')}</label>
            <div className="flex flex-wrap gap-2">
              {categories.map(c => (
                <Button
                  key={c.id}
                  type="button"
                  size="sm"
                  variant={categoryId === c.id ? "default" : "outline"}
                  onClick={() => setCategoryId(c.id)}
                  data-testid={`option-category-${c.slug}`}
                >
                  {c.name}
                </Button>
              ))}
            </div>
          </div>
          <Input
            placeholder={t('community.postTitle')}
            value={title}
            onChange={e => setTitle(e.target.value)}
            data-testid="input-post-title"
          />
          <Textarea
            placeholder={t('community.postBody')}
            value={body}
            onChange={e => setBody(e.target.value)}
            className="min-h-[120px]"
            data-testid="input-post-body"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-post">{t('common.cancel')}</Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={!title.trim() || !body.trim() || !categoryId || createMutation.isPending}
              data-testid="button-submit-post"
            >
              {createMutation.isPending ? t('community.publishing') : t('community.publish')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CommunityFeed() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [sort, setSort] = useState<string>("new");
  const [createOpen, setCreateOpen] = useState(false);
  const { t } = useTranslation();

  const { data: categories = [] } = useQuery<Category[]>({ queryKey: ["/api/community/categories"] });

  const postsUrl = `/api/community/posts?${new URLSearchParams(
    Object.entries({ categoryId: selectedCategory, sort }).filter(([, v]) => v)
  ).toString()}`;
  const { data: posts = [], isLoading } = useQuery<EnrichedPost[]>({
    queryKey: ["/api/community", "posts", selectedCategory, sort],
    queryFn: async () => {
      const res = await fetch(postsUrl);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-between gap-4 h-14">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-back-dashboard">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="font-semibold text-lg" data-testid="text-community-title">{t('community.title')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            {user ? (
              <Button onClick={() => setCreateOpen(true)} data-testid="button-new-post">
                <Plus className="w-4 h-4 mr-1" />
                {t('community.newPost')}
              </Button>
            ) : (
              <Button onClick={() => setLocation("/signin")} data-testid="button-signin-community">{t('common.signIn')}</Button>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <Button
            variant={selectedCategory === "" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory("")}
            data-testid="button-filter-all"
          >
            {t('community.allCategories')}
          </Button>
          {categories.map(c => (
            <Button
              key={c.id}
              variant={selectedCategory === c.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(c.id)}
              data-testid={`button-filter-${c.slug}`}
            >
              {c.name}
            </Button>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <Button
              size="icon"
              variant={sort === "new" ? "default" : "ghost"}
              onClick={() => setSort("new")}
              data-testid="button-sort-new"
            >
              <Clock className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant={sort === "top" ? "default" : "ghost"}
              onClick={() => setSort("top")}
              data-testid="button-sort-top"
            >
              <TrendingUp className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="p-4">
                <div className="flex gap-3">
                  <Skeleton className="w-10 h-20" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <Card className="p-12 text-center">
            <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold text-lg mb-2">{t('community.noPostsYet')}</h3>
            <p className="text-sm text-muted-foreground mb-4">{t('community.beFirstToPost')}</p>
            {user ? (
              <Button onClick={() => setCreateOpen(true)} data-testid="button-empty-new-post">
                <Plus className="w-4 h-4 mr-1" /> {t('community.newPost')}
              </Button>
            ) : (
              <Button onClick={() => setLocation("/signin")} data-testid="button-empty-signin">{t('community.signInToPost')}</Button>
            )}
          </Card>
        ) : (
          <div className="space-y-3">
            {posts.map(post => (
              <PostCard key={post.id} post={post} onClick={() => setLocation(`/community/post/${post.id}`)} />
            ))}
          </div>
        )}
      </div>

      <CreatePostDialog open={createOpen} onOpenChange={setCreateOpen} categories={categories} />
    </div>
  );
}
