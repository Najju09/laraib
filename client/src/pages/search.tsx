import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ArrowLeft, Search, Eye, ExternalLink, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function SearchPage() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const { data, isLoading } = useQuery<{
    portfolios: any[];
    posts: any[];
  }>({
    queryKey: ["/api/search", searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) return { portfolios: [], posts: [] };
      const res = await fetch(`/api/search?q=${encodeURIComponent(searchTerm)}`);
      return res.json();
    },
    enabled: searchTerm.length >= 2,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchTerm(query.trim());
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="font-serif text-xl font-bold" data-testid="text-search-title">{t('search.title')}</h1>
          </div>
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <form onSubmit={handleSearch} className="flex gap-3">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.searchPlaceholder')}
            className="flex-1"
            data-testid="input-search"
          />
          <Button type="submit" disabled={query.trim().length < 2} data-testid="button-search">
            <Search className="w-4 h-4 mr-2" />
            {t('common.search')}
          </Button>
        </form>

        {isLoading && (
          <div className="text-center py-10">
            <p className="text-muted-foreground">{t('common.loading')}</p>
          </div>
        )}

        {data && searchTerm && (
          <div className="space-y-8">
            {data.portfolios.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold mb-4" data-testid="text-portfolio-results">{t('search.portfolios')} ({data.portfolios.length})</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {data.portfolios.map((p: any) => (
                    <Card key={p.id} className="p-4 space-y-2 hover-elevate cursor-pointer" onClick={() => window.open(`/p/${p.slug}`, "_blank")} data-testid={`card-portfolio-result-${p.id}`}>
                      <h3 className="font-semibold truncate">{p.title}</h3>
                      {p.tagline && <p className="text-sm text-muted-foreground truncate">{p.tagline}</p>}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Eye className="w-3 h-3" />
                        <span>{p.viewCount || 0} {t('common.views').toLowerCase()}</span>
                        <ExternalLink className="w-3 h-3 ml-auto" />
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {data.posts.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold mb-4" data-testid="text-post-results">{t('search.posts')} ({data.posts.length})</h2>
                <div className="space-y-3">
                  {data.posts.map((post: any) => (
                    <Card key={post.id} className="p-4 space-y-2 hover-elevate cursor-pointer" onClick={() => setLocation(`/community/post/${post.id}`)} data-testid={`card-post-result-${post.id}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        {post.category && <Badge variant="secondary" className="text-xs">{post.category.name}</Badge>}
                        <h3 className="font-semibold">{post.title}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{post.body}</p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {post.author && <span>by {post.author.firstName} {post.author.lastName}</span>}
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {post.commentCount || 0}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {data.portfolios.length === 0 && data.posts.length === 0 && (
              <div className="text-center py-16 space-y-3">
                <Search className="w-10 h-10 mx-auto text-muted-foreground" />
                <h3 className="text-lg font-medium">{t('search.noResults')}</h3>
                <p className="text-muted-foreground">{t('discover.tryDifferentFilters')}</p>
              </div>
            )}
          </div>
        )}

        {!searchTerm && (
          <div className="text-center py-16 space-y-3">
            <Search className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="text-lg font-medium">{t('search.title')}</h3>
            <p className="text-muted-foreground">{t('search.searchPlaceholder')}</p>
          </div>
        )}
      </main>
    </div>
  );
}
