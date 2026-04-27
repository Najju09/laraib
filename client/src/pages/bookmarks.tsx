import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Bookmark, BookmarkX, MessageSquare, ArrowUpCircle, ArrowDownCircle } from "lucide-react";

export default function BookmarksPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();

  const { data: bookmarks, isLoading } = useQuery<any[]>({
    queryKey: ["/api/bookmarks"],
  });

  const removeMutation = useMutation({
    mutationFn: async (postId: string) => {
      await apiRequest("DELETE", `/api/bookmarks/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookmarks"] });
      toast({ title: t('bookmarks.removed') });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/community")} data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="font-serif text-xl font-bold" data-testid="text-bookmarks-title">{t('bookmarks.title')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Card key={i} className="p-4 space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </Card>
            ))}
          </div>
        ) : bookmarks && bookmarks.length > 0 ? (
          <div className="space-y-3">
            {bookmarks.map((bm: any) => (
              <Card key={bm.id} className="p-4 space-y-2" data-testid={`card-bookmark-${bm.postId}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setLocation(`/community/post/${bm.postId}`)}>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {bm.post?.category && <Badge variant="secondary" className="text-xs">{bm.post.category.name}</Badge>}
                      <h3 className="font-semibold truncate">{bm.post?.title}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{bm.post?.body}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                      {bm.post?.author && <span>{t('community.postedBy')} {bm.post.author.firstName} {bm.post.author.lastName}</span>}
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {bm.post?.commentCount || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <ArrowUpCircle className="w-3 h-3" />
                        {(bm.post?.upvotes || 0) - (bm.post?.downvotes || 0)}
                      </span>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeMutation.mutate(bm.postId)}
                    disabled={removeMutation.isPending}
                    data-testid={`button-remove-bookmark-${bm.postId}`}
                  >
                    <BookmarkX className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 space-y-3">
            <Bookmark className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="text-lg font-medium">{t('bookmarks.noBookmarks')}</h3>
            <p className="text-muted-foreground">{t('bookmarks.noBookmarksDesc')}</p>
            <Button variant="outline" onClick={() => setLocation("/community")} data-testid="button-go-community">
              {t('common.community')}
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
