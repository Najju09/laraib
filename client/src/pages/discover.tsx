import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Search,
  MapPin,
  Eye,
  Heart,
  Filter,
  TrendingUp,
  BadgeCheck,
  Sparkles,
  ArrowLeft,
} from "lucide-react";

function getTemplateOptions(t: (key: string) => string) {
  return [
    { value: "all", label: t('discover.allCategories') },
    { value: "custom", label: t('discover.custom') },
    { value: "jobseeker", label: t('discover.jobSeeker') },
    { value: "influencer", label: t('discover.influencerCreator') },
    { value: "business", label: t('discover.business') },
    { value: "teacher", label: t('discover.teacherCoach') },
    { value: "creative", label: t('discover.creativeDesigner') },
  ];
}

interface DiscoverUser {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  verifiedAt: string | null;
}

interface DiscoverPortfolio {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  template: string | null;
  locationName: string | null;
  viewCount: number;
  likeCount: number;
  user: DiscoverUser;
}

function getInitials(title: string) {
  return title
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function PortfolioCard({ portfolio }: { portfolio: DiscoverPortfolio }) {
  const { t } = useTranslation();
  const TEMPLATE_OPTIONS = getTemplateOptions(t);
  const initials = getInitials(portfolio.title);
  const userName = `${portfolio.user.firstName} ${portfolio.user.lastName}`.trim();

  return (
    <Link href={`/p/${portfolio.slug}`}>
      <Card
        className="overflow-visible cursor-pointer hover-elevate transition-all group"
        data-testid={`card-portfolio-${portfolio.id}`}
      >
        <div className="relative h-36 rounded-t-md overflow-hidden bg-muted">
          {portfolio.coverImageUrl ? (
            <img
              src={portfolio.coverImageUrl.replace(/\/objects\/\/objects\//g, "/objects/")}
              alt=""
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              data-testid={`img-cover-${portfolio.id}`}
            />
          ) : (
            <div
              className="w-full h-full bg-gradient-to-br from-primary/20 via-accent/10 to-primary/5"
              data-testid={`placeholder-cover-${portfolio.id}`}
            />
          )}
          {/* Subtle bottom gradient so the avatar sits nicely against the cover */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent pointer-events-none" />
          {portfolio.template && portfolio.template !== "custom" && (
            <div className="absolute top-2 right-2">
              <Badge variant="secondary" className="text-[10px] backdrop-blur-sm bg-background/80" data-testid={`badge-template-${portfolio.id}`}>
                {TEMPLATE_OPTIONS.find((t) => t.value === portfolio.template)?.label || portfolio.template}
              </Badge>
            </div>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <Avatar className="w-10 h-10 border-2 border-background -mt-8 relative z-10 shrink-0">
              {portfolio.avatarUrl ? (
                <AvatarImage src={portfolio.avatarUrl} alt={portfolio.title} />
              ) : null}
              <AvatarFallback className="text-xs font-bold bg-primary text-primary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 pt-0">
              <h3 className="font-semibold text-sm truncate" data-testid={`text-title-${portfolio.id}`}>
                {portfolio.title}
              </h3>
              {portfolio.tagline && (
                <p
                  className="text-xs text-muted-foreground line-clamp-2 mt-0.5"
                  data-testid={`text-tagline-${portfolio.id}`}
                >
                  {portfolio.tagline}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground" data-testid={`text-user-${portfolio.id}`}>
            <span className="truncate">{userName}</span>
            {portfolio.user.verifiedAt && (
              <BadgeCheck className="w-3.5 h-3.5 text-primary shrink-0" data-testid={`icon-verified-${portfolio.id}`} />
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
            {portfolio.locationName && (
              <span className="flex items-center gap-1 truncate" data-testid={`text-location-${portfolio.id}`}>
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{portfolio.locationName}</span>
              </span>
            )}
            <span className="flex items-center gap-1" data-testid={`text-views-${portfolio.id}`}>
              <Eye className="w-3 h-3" />
              {portfolio.viewCount ?? 0}
            </span>
            <span className="flex items-center gap-1" data-testid={`text-likes-${portfolio.id}`}>
              <Heart className="w-3 h-3" />
              {portfolio.likeCount ?? 0}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function PortfolioCardSkeleton() {
  return (
    <Card className="overflow-visible">
      <Skeleton className="h-36 w-full rounded-t-md rounded-b-none" />
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Skeleton className="w-10 h-10 rounded-full -mt-8 shrink-0" />
          <div className="flex-1 space-y-2 pt-0">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
        <Skeleton className="h-3 w-1/3" />
        <div className="flex gap-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </Card>
  );
}

function TrendingCardSkeleton() {
  return (
    <Card className="min-w-[260px] overflow-visible shrink-0">
      <Skeleton className="h-32 w-full rounded-t-md rounded-b-none" />
      <div className="p-3 space-y-2">
        <div className="flex items-start gap-2">
          <Skeleton className="w-8 h-8 rounded-full -mt-6 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
        <div className="flex gap-3">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </Card>
  );
}

export default function DiscoverPage() {
  const { t } = useTranslation();
  const TEMPLATE_OPTIONS = getTemplateOptions(t);
  const { isAuthenticated } = useAuth();
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [location, setLocation] = useState("");
  const [template, setTemplate] = useState("all");
  const [sort, setSort] = useState("newest");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput]);

  const discoverUrl = (() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("query", debouncedQuery);
    if (location) params.set("location", location);
    if (template && template !== "all") params.set("template", template);
    if (sort) params.set("sort", sort);
    return `/api/discover?${params.toString()}`;
  })();

  const {
    data: portfolios,
    isLoading: isLoadingDiscover,
  } = useQuery<DiscoverPortfolio[]>({
    queryKey: ["discover", debouncedQuery, location, template, sort],
    queryFn: () => fetch(discoverUrl).then((r) => r.json()),
  });

  const {
    data: trending,
    isLoading: isLoadingTrending,
  } = useQuery<DiscoverPortfolio[]>({
    queryKey: ["trending"],
    queryFn: () => fetch("/api/trending?limit=8").then((r) => r.json()),
  });

  useEffect(() => {
    document.title = "Discover Portfolios | LaRaib";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3 flex-wrap">
          <Link href={isAuthenticated ? "/" : "/"}>
            <Button variant="ghost" size="icon" data-testid="button-back-home">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2 mr-auto">
            <Sparkles className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-bold" data-testid="text-page-title">{t('discover.title')}</h1>
          </div>
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t('discover.searchPlaceholder')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
              data-testid="input-search"
            />
          </div>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex items-center gap-3 flex-wrap mb-6">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Filter className="w-4 h-4" />
            <span>{t('common.filter')}:</span>
          </div>
          <Input
            placeholder={t('discover.allLocations')}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-40"
            data-testid="input-location"
          />
          <Select value={template} onValueChange={setTemplate}>
            <SelectTrigger className="w-44" data-testid="select-template">
              <SelectValue placeholder={t('discover.allTemplates')} />
            </SelectTrigger>
            <SelectContent>
              {TEMPLATE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} data-testid={`option-template-${opt.value}`}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-36" data-testid="select-sort">
              <SelectValue placeholder={t('discover.sortBy')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest" data-testid="option-sort-newest">{t('discover.newest')}</SelectItem>
              <SelectItem value="trending" data-testid="option-sort-trending">{t('discover.trending')}</SelectItem>
              <SelectItem value="oldest" data-testid="option-sort-oldest">{t('discover.oldest')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(isLoadingTrending || (trending && trending.length > 0)) && (
          <section className="mb-8" data-testid="section-trending">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold" data-testid="text-trending-title">{t('discover.trending')}</h2>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4">
              {isLoadingTrending
                ? Array.from({ length: 4 }).map((_, i) => <TrendingCardSkeleton key={i} />)
                : trending?.map((p) => (
                    <Link key={p.id} href={`/p/${p.slug}`}>
                      <Card
                        className="min-w-[260px] overflow-visible shrink-0 cursor-pointer hover-elevate transition-all"
                        data-testid={`card-trending-${p.id}`}
                      >
                        <div className="relative h-32 rounded-t-md overflow-hidden">
                          {p.coverImageUrl ? (
                            <img src={p.coverImageUrl.replace(/\/objects\/\/objects\//g, "/objects/")} alt="" className="w-full h-full object-cover" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-primary/20 via-accent/10 to-primary/5" />
                          )}
                        </div>
                        <div className="p-3 space-y-2">
                          <div className="flex items-start gap-2">
                            <Avatar className="w-8 h-8 border-2 border-background -mt-6 relative z-10 shrink-0">
                              {p.avatarUrl ? <AvatarImage src={p.avatarUrl} alt={p.title} /> : null}
                              <AvatarFallback className="text-[10px] font-bold bg-primary text-primary-foreground">
                                {getInitials(p.title)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <h3 className="font-semibold text-sm truncate" data-testid={`text-trending-title-${p.id}`}>
                                {p.title}
                              </h3>
                              {p.tagline && (
                                <p className="text-xs text-muted-foreground truncate">{p.tagline}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {p.viewCount ?? 0}
                            </span>
                            <span className="flex items-center gap-1">
                              <Heart className="w-3 h-3" />
                              {p.likeCount ?? 0}
                            </span>
                            <span className="flex items-center gap-1 truncate">
                              {p.user.firstName} {p.user.lastName}
                              {p.user.verifiedAt && <BadgeCheck className="w-3 h-3 text-primary shrink-0" />}
                            </span>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
            </div>
          </section>
        )}

        <section data-testid="section-results">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg font-bold" data-testid="text-results-title">
              {debouncedQuery ? `Results for "${debouncedQuery}"` : "All Portfolios"}
            </h2>
            {portfolios && (
              <span className="text-sm text-muted-foreground" data-testid="text-results-count">
                ({portfolios.length})
              </span>
            )}
          </div>

          {isLoadingDiscover ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <PortfolioCardSkeleton key={i} />
              ))}
            </div>
          ) : portfolios && portfolios.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="grid-portfolios">
              {portfolios.map((p) => (
                <PortfolioCard key={p.id} portfolio={p} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 space-y-3" data-testid="empty-state">
              <Search className="w-10 h-10 mx-auto text-muted-foreground/50" />
              <h3 className="text-lg font-semibold">{t('discover.noPortfoliosFound')}</h3>
              <p className="text-sm text-muted-foreground">
                {t('discover.tryDifferentFilters')}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
