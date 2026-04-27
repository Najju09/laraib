import { useEffect, useState, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import {
  Mail,
  Phone,
  Globe,
  MapPin,
  ExternalLink,
  Quote,
  Download,
  ArrowLeft,
  Heart,
  MessageCircle,
  UserPlus,
  UserCheck,
  Send,
  Briefcase,
  Calendar,
  ShoppingBag,
  Link2,
  Award,
  Trash2,
  Lock,
  Star,
  Check,
} from "lucide-react";
import { SiLinkedin, SiGithub, SiX, SiWhatsapp, SiFiverr } from "react-icons/si";
import { MediaGallery } from "@/components/media-gallery";
import { MediaLightbox, type LightboxItem } from "@/components/media-lightbox";
import { useParams, Link } from "wouter";
import type { Portfolio, Section, Media, Endorsement } from "@shared/schema";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const fontFamilyMap: Record<string, string> = {
  default: "",
  serif: "font-serif",
  sans: "font-sans",
  mono: "font-mono",
};

const ctaIconMap: Record<string, typeof Briefcase> = {
  hire: Briefcase,
  book: Calendar,
  buy: ShoppingBag,
  whatsapp: Phone,
  contact: Mail,
  follow: UserPlus,
  custom: Link2,
};

const platformColors: Record<string, string> = {
  linkedin: "bg-blue-600 text-white",
  fiverr: "bg-green-500 text-white",
  twitter: "bg-black text-white dark:bg-white dark:text-black",
  upwork: "bg-green-600 text-white",
  google: "bg-red-500 text-white",
  facebook: "bg-blue-500 text-white",
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" data-testid="display-star-rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${i <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
        />
      ))}
    </div>
  );
}

function CustomCursor({ style: cursorStyle, containerRef }: { style: string; containerRef: React.RefObject<HTMLDivElement | null> }) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<HTMLDivElement[]>([]);
  const mousePos = useRef({ x: 0, y: 0 });
  const currentPos = useRef({ x: 0, y: 0 });
  const trailPositions = useRef<Array<{ x: number; y: number }>>(
    Array.from({ length: 6 }, () => ({ x: 0, y: 0 }))
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
    };

    container.addEventListener("mousemove", handleMouseMove);

    let rafId: number;
    const animate = () => {
      if (cursorStyle === "spotlight" && cursorRef.current) {
        currentPos.current.x += (mousePos.current.x - currentPos.current.x) * 0.15;
        currentPos.current.y += (mousePos.current.y - currentPos.current.y) * 0.15;
        cursorRef.current.style.transform = `translate(${currentPos.current.x - 20}px, ${currentPos.current.y - 20}px)`;
      }

      if (cursorStyle === "trail") {
        trailPositions.current[0] = { ...mousePos.current };
        for (let i = 1; i < trailPositions.current.length; i++) {
          trailPositions.current[i].x += (trailPositions.current[i - 1].x - trailPositions.current[i].x) * 0.2;
          trailPositions.current[i].y += (trailPositions.current[i - 1].y - trailPositions.current[i].y) * 0.2;
        }
        trailRefs.current.forEach((el, i) => {
          if (el) {
            const pos = trailPositions.current[i];
            const size = 20 - i * 3;
            el.style.transform = `translate(${pos.x - size / 2}px, ${pos.y - size / 2}px)`;
          }
        });
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(rafId);
    };
  }, [cursorStyle, containerRef]);

  if (cursorStyle === "spotlight") {
    return (
      <div
        ref={cursorRef}
        className="fixed top-0 left-0 pointer-events-none z-[9999] rounded-full"
        style={{
          width: 40,
          height: 40,
          background: "hsl(var(--primary) / 0.3)",
          boxShadow: "0 0 20px 10px hsl(var(--primary) / 0.15)",
        }}
        data-testid="custom-cursor-spotlight"
      />
    );
  }

  if (cursorStyle === "trail") {
    return (
      <>
        {Array.from({ length: 6 }).map((_, i) => {
          const size = 20 - i * 3;
          return (
            <div
              key={i}
              ref={(el) => { if (el) trailRefs.current[i] = el; }}
              className="fixed top-0 left-0 pointer-events-none z-[9999] rounded-full"
              style={{
                width: size,
                height: size,
                background: `hsl(var(--primary) / ${0.4 - i * 0.06})`,
              }}
              data-testid={`custom-cursor-trail-${i}`}
            />
          );
        })}
      </>
    );
  }

  return null;
}

function ProtectedSectionOverlay({ sectionId, onUnlock }: { sectionId: string; onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const handleComplete = async (value: string) => {
    setVerifying(true);
    setError(false);
    try {
      const res = await apiRequest("POST", `/api/public/sections/${sectionId}/verify-pin`, { pin: value });
      const data = await res.json();
      if (data.valid) {
        onUnlock();
      } else {
        setError(true);
        setPin("");
      }
    } catch {
      setError(true);
      setPin("");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-8 space-y-4" data-testid={`protected-overlay-${sectionId}`}>
      <Lock className="w-10 h-10 text-muted-foreground" />
      <p className="text-sm text-muted-foreground font-medium">This section is protected</p>
      <p className="text-xs text-muted-foreground">Enter the 4-digit PIN to view</p>
      <InputOTP
        maxLength={4}
        value={pin}
        onChange={(value) => {
          setPin(value);
          if (value.length === 4) handleComplete(value);
        }}
        disabled={verifying}
        data-testid={`input-pin-${sectionId}`}
      >
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
          <InputOTPSlot index={3} />
        </InputOTPGroup>
      </InputOTP>
      {error && <p className="text-xs text-destructive" data-testid={`text-pin-error-${sectionId}`}>Incorrect PIN. Try again.</p>}
    </div>
  );
}

function CollabCredits({ collaborators }: { collaborators: Array<{ name: string; role: string; url?: string }> }) {
  if (!collaborators || collaborators.length === 0) return null;

  return (
    <TooltipProvider>
      <div className="flex items-center gap-1 flex-wrap" data-testid="section-collaborators">
        {collaborators.map((collab, i) => {
          const initials = collab.name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          const avatar = (
            <Tooltip key={i}>
              <TooltipTrigger asChild>
                <div>
                  {collab.url ? (
                    <a href={collab.url} target="_blank" rel="noopener noreferrer">
                      <Avatar className="w-6 h-6 border" data-testid={`avatar-collab-${i}`}>
                        <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
                      </Avatar>
                    </a>
                  ) : (
                    <Avatar className="w-6 h-6 border" data-testid={`avatar-collab-${i}`}>
                      <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
                    </Avatar>
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs font-medium">{collab.name}</p>
                <p className="text-xs text-muted-foreground">{collab.role}</p>
              </TooltipContent>
            </Tooltip>
          );

          return avatar;
        })}
      </div>
    </TooltipProvider>
  );
}

function ServicesSection({ metadata }: { metadata: any }) {
  const packages = metadata?.packages;
  if (!packages || !Array.isArray(packages) || packages.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="section-services">
      {packages.map((pkg: any, i: number) => (
        <Card key={i} className="p-5 space-y-3 flex flex-col" data-testid={`card-package-${i}`}>
          <h3 className="text-lg font-bold" data-testid={`text-package-title-${i}`}>{pkg.title}</h3>
          {pkg.description && (
            <p className="text-sm text-muted-foreground">{pkg.description}</p>
          )}
          {pkg.price && (
            <p className="text-2xl font-bold text-primary" data-testid={`text-package-price-${i}`}>{pkg.price}</p>
          )}
          {pkg.deliverables && (typeof pkg.deliverables === 'string' ? pkg.deliverables.split(',').map((s: string) => s.trim()).filter(Boolean) : Array.isArray(pkg.deliverables) ? pkg.deliverables : []).length > 0 && (
            <ul className="space-y-1.5 flex-1">
              {(typeof pkg.deliverables === 'string' ? pkg.deliverables.split(',').map((s: string) => s.trim()).filter(Boolean) : pkg.deliverables).map((d: string, j: number) => (
                <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          )}
          {pkg.paymentLink && (
            <a href={pkg.paymentLink} target="_blank" rel="noopener noreferrer" className="mt-auto">
              <Button className="w-full" data-testid={`button-order-${i}`}>
                <ShoppingBag className="w-4 h-4 mr-1.5" />
                Order Now
              </Button>
            </a>
          )}
        </Card>
      ))}
    </div>
  );
}

function StoreSection({ metadata, sectionId }: { metadata: any; sectionId: string }) {
  const { data: mediaItems } = useQuery<Media[]>({
    queryKey: ["/api/public/sections", sectionId, "media"],
  });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const products = metadata?.products;
  if (!products || !Array.isArray(products) || products.length === 0) return null;

  const sortedMedia = mediaItems ? [...mediaItems].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)) : [];

  // Build lightbox items from products that have media
  const lightboxItems: LightboxItem[] = [];
  const productToLightboxIndex: Record<number, number> = {};
  products.forEach((product: any, i: number) => {
    const m = sortedMedia[i];
    if (m) {
      productToLightboxIndex[i] = lightboxItems.length;
      lightboxItems.push({
        id: m.id,
        type: m.type,
        url: m.url,
        title: product.title || m.title,
      });
    }
  });

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="section-store">
        {products.map((product: any, i: number) => {
          const productMedia = sortedMedia[i];
          const hasLightboxIndex = productToLightboxIndex[i] !== undefined;
          return (
            <div
              key={i}
              className="group relative overflow-hidden rounded-xl border border-border/60 bg-card flex flex-col transition-all duration-300 hover:shadow-xl hover:shadow-black/10 dark:hover:shadow-black/40 hover:border-border hover:-translate-y-1"
              data-testid={`card-product-${i}`}
            >
              {productMedia ? (
                <div
                  className="relative aspect-[4/3] overflow-hidden bg-muted cursor-zoom-in"
                  onClick={() => hasLightboxIndex && setLightboxIndex(productToLightboxIndex[i])}
                >
                  <img
                    src={productMedia.url}
                    alt={product.title || "Product"}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                    data-testid={`img-product-${i}`}
                  />
                  {product.price && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 dark:bg-black/80 backdrop-blur-sm text-xs font-bold shadow-md">
                      {product.price}
                    </div>
                  )}
                </div>
              ) : (
                <div className="aspect-[4/3] bg-gradient-to-br from-muted via-muted/60 to-muted flex items-center justify-center">
                  <ShoppingBag className="w-10 h-10 text-muted-foreground/40" />
                </div>
              )}
              <div className="p-4 sm:p-5 space-y-2.5 flex flex-col flex-1">
                <h3
                  className="text-base sm:text-lg font-bold leading-tight"
                  data-testid={`text-product-title-${i}`}
                >
                  {product.title}
                </h3>
                {product.description && (
                  <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                    {product.description}
                  </p>
                )}
                {product.price && !productMedia && (
                  <p
                    className="text-xl font-bold text-primary"
                    data-testid={`text-product-price-${i}`}
                  >
                    {product.price}
                  </p>
                )}
                {product.paymentLink && (
                  <a
                    href={product.paymentLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto pt-2"
                  >
                    <Button className="w-full" data-testid={`button-buy-${i}`}>
                      <ShoppingBag className="w-4 h-4 mr-1.5" />
                      Buy Now
                    </Button>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {lightboxItems.length > 0 && (
        <MediaLightbox
          items={lightboxItems}
          index={lightboxIndex ?? 0}
          open={lightboxIndex !== null}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      )}
    </>
  );
}

function SectionMedia({ sectionId, sectionType }: { sectionId: string; sectionType?: string }) {
  const { data: mediaItems, isLoading } = useQuery<Media[]>({
    queryKey: ["/api/public/sections", sectionId, "media"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2" data-testid={`media-loading-${sectionId}`}>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-[4/3] rounded-xl bg-gradient-to-br from-muted via-muted/70 to-muted animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!mediaItems || mediaItems.length === 0) return null;

  // Pick the best layout for this section type
  // - gallery: masonry (natural aspect ratios)
  // - projects / portfolio / works: showcase (featured + tiles)
  // - everything else: auto (gallery for 2+, showcase for 1)
  const variant =
    sectionType === "gallery"
      ? "gallery"
      : sectionType === "projects" || sectionType === "portfolio" || sectionType === "works"
      ? "showcase"
      : "auto";

  return (
    <div className="pt-2" data-testid={`public-media-${sectionId}`}>
      <MediaGallery
        items={mediaItems}
        variant={variant}
        testIdPrefix={`public-gallery-${sectionId}`}
      />
    </div>
  );
}

function TiltCard({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement> & { "data-testid"?: string }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({});

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -5;
    const rotateY = ((x - centerX) / centerX) * 5;
    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
      boxShadow: `${rotateY * 1}px ${-rotateX * 1}px 20px rgba(0,0,0,0.08)`,
      transition: "box-shadow 0.1s ease",
    });
  }, []);

  const handleMouseEnter = useCallback(() => {
    setTiltStyle((prev) => ({ ...prev, transition: "transform 0.1s ease, box-shadow 0.1s ease" }));
  }, []);

  const handleMouseLeave = useCallback(() => {
    setTiltStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg)",
      boxShadow: "0 0 0 rgba(0,0,0,0)",
      transition: "transform 0.3s ease, box-shadow 0.3s ease",
    });
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={tiltStyle}
    >
      <Card className={className} {...props}>
        {children}
      </Card>
    </div>
  );
}

export default function PublicPortfolio() {
  const { t } = useTranslation();
  const params = useParams<{ slug: string }>();
  const { user, isAuthenticated } = useAuth();
  const [commentBody, setCommentBody] = useState("");
  const [scrollY, setScrollY] = useState(0);
  const [unlockedSections, setUnlockedSections] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: portfolio, isLoading, error } = useQuery<Portfolio>({
    queryKey: ["/api/public/portfolios", params.slug],
  });

  const { data: sections } = useQuery<Section[]>({
    queryKey: ["/api/public/portfolios", params.slug, "sections"],
    enabled: !!portfolio,
  });

  const { data: endorsements } = useQuery<Endorsement[]>({
    queryKey: ["/api/public/portfolios", params.slug, "endorsements"],
    enabled: !!portfolio,
  });

  const { data: followersData } = useQuery<{ count: number }>({
    queryKey: ["/api/users", portfolio?.userId, "followers"],
    enabled: !!portfolio?.userId,
  });

  const { data: followStatus } = useQuery<{ isFollowing: boolean }>({
    queryKey: ["/api/users", portfolio?.userId, "follow-status"],
    enabled: !!portfolio?.userId && isAuthenticated,
    queryFn: async () => {
      const res = await fetch(`/api/users/${portfolio!.userId}/follow-status`, { credentials: "include" });
      if (res.status === 401) return { isFollowing: false };
      if (!res.ok) throw new Error("Failed to check follow status");
      return res.json();
    },
  });

  const { data: likesData } = useQuery<{ count: number; liked: boolean }>({
    queryKey: ["/api/public/portfolios", params.slug, "likes"],
    enabled: !!portfolio,
  });

  const { data: ctasData } = useQuery<Array<{ id: string; label: string; type: string; url: string; style: string; enabled: boolean }>>({
    queryKey: ["/api/public/portfolios", params.slug, "ctas"],
    enabled: !!portfolio,
  });

  const { data: commentsData } = useQuery<Array<{ id: string; body: string; createdAt: string; userId: string; user: { id: string; firstName: string; lastName: string; profileImageUrl: string | null } | null }>>({
    queryKey: ["/api/public/portfolios", params.slug, "comments"],
    enabled: !!portfolio,
  });

  const { data: badgesData } = useQuery<Array<{ id: string; badge: { name: string; icon: string; description: string } }>>({
    queryKey: ["/api/users", portfolio?.userId, "badges"],
    enabled: !!portfolio?.userId,
  });

  const [optimisticFollowing, setOptimisticFollowing] = useState<boolean | null>(null);
  const [optimisticLiked, setOptimisticLiked] = useState<boolean | null>(null);

  const isFollowing = optimisticFollowing ?? followStatus?.isFollowing ?? false;
  const isLiked = optimisticLiked ?? likesData?.liked ?? false;
  const likeCount = likesData?.count ?? 0;
  const followerCount = followersData?.count ?? 0;
  const isOwnPortfolio = user?.id === portfolio?.userId;

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        setOptimisticFollowing(false);
        await apiRequest("DELETE", "/api/follows", { followeeId: portfolio!.userId });
      } else {
        setOptimisticFollowing(true);
        await apiRequest("POST", "/api/follows", { followeeId: portfolio!.userId });
      }
    },
    onSuccess: () => {
      setOptimisticFollowing(null);
      queryClient.invalidateQueries({ queryKey: ["/api/users", portfolio?.userId, "follow-status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", portfolio?.userId, "followers"] });
    },
    onError: () => {
      setOptimisticFollowing(null);
    },
  });

  const likeMutation = useMutation({
    mutationFn: async () => {
      setOptimisticLiked(!isLiked);
      const res = await apiRequest("POST", `/api/public/portfolios/${params.slug}/likes`);
      return res.json();
    },
    onSuccess: () => {
      setOptimisticLiked(null);
      queryClient.invalidateQueries({ queryKey: ["/api/public/portfolios", params.slug, "likes"] });
    },
    onError: () => {
      setOptimisticLiked(null);
    },
  });

  const commentMutation = useMutation({
    mutationFn: async (body: string) => {
      const res = await apiRequest("POST", `/api/public/portfolios/${params.slug}/comments`, { body });
      return res.json();
    },
    onSuccess: () => {
      setCommentBody("");
      queryClient.invalidateQueries({ queryKey: ["/api/public/portfolios", params.slug, "comments"] });
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      await apiRequest("DELETE", `/api/public/comments/${commentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/public/portfolios", params.slug, "comments"] });
    },
  });

  useEffect(() => {
    if (portfolio) {
      document.title = `${portfolio.title} | LaRaib`;
    }
  }, [portfolio]);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleExportPDF = () => {
    window.print();
  };

  const handleUnlockSection = (sectionId: string) => {
    setUnlockedSections((prev) => new Set(prev).add(sectionId));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-4 py-16 space-y-8">
          <div className="text-center space-y-4">
            <Skeleton className="w-24 h-24 rounded-full mx-auto" />
            <Skeleton className="h-8 w-48 mx-auto" />
            <Skeleton className="h-4 w-64 mx-auto" />
          </div>
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (error || !portfolio) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-serif font-bold">{t('publicPortfolio.portfolioNotFound')}</h1>
          <p className="text-muted-foreground">This portfolio doesn't exist or is set to private.</p>
          <Link href="/">
            <Button variant="outline">{t('common.back')}</Button>
          </Link>
        </div>
      </div>
    );
  }

  const hasLocation = portfolio.locationLat && portfolio.locationLng;
  const lat = parseFloat(portfolio.locationLat || "0");
  const lng = parseFloat(portfolio.locationLng || "0");

  const initials = portfolio.title
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const socialLinks = [
    { url: portfolio.linkedinUrl, icon: SiLinkedin, label: "LinkedIn" },
    { url: portfolio.githubUrl, icon: SiGithub, label: "GitHub" },
    { url: portfolio.twitterUrl, icon: SiX, label: "X" },
    { url: portfolio.websiteUrl, icon: Globe, label: "Website" },
  ].filter((l) => l.url);

  const sortedSections = sections
    ? [...sections].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    : [];

  const sortedEndorsements = endorsements
    ? [...endorsements].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    : [];

  const fontClass = fontFamilyMap[portfolio.fontFamily || "default"] || "";

  const enabledCtas = ctasData?.filter(c => c.enabled) ?? [];
  const comments = commentsData ?? [];
  const badges = badgesData ?? [];

  const showCustomCursor = portfolio.cursorStyle && portfolio.cursorStyle !== "default";
  const hasHeroVideo = !!portfolio.heroVideoUrl;
  const hasCoverImage = portfolio.coverImageUrl && portfolio.coverImageUrl.startsWith("/objects/");

  return (
    <div
      ref={containerRef}
      className={`min-h-screen bg-background ${fontClass}`}
      style={showCustomCursor ? { cursor: "none" } : undefined}
    >
      {showCustomCursor && (
        <CustomCursor style={portfolio.cursorStyle!} containerRef={containerRef} />
      )}

      <div className="relative pb-12">
        <div className="absolute top-4 left-4 z-20">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 bg-background/80 backdrop-blur-sm"
            onClick={() => window.history.length > 1 ? window.history.back() : (window.location.href = "/")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('common.back')}
          </Button>
        </div>

        {hasHeroVideo ? (
          <div className="absolute inset-0 h-64 sm:h-80 overflow-hidden">
            <video
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover scale-105"
              src={portfolio.heroVideoUrl!.replace(/\/objects\/\/objects\//g, "/objects/")}
              style={{ filter: `blur(${Math.min(scrollY / 100, 8)}px)` }}
              data-testid="hero-video"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-background" />
          </div>
        ) : hasCoverImage ? (
          <div className="absolute inset-0 h-64 sm:h-80 overflow-hidden">
            <img
              src={portfolio.coverImageUrl?.replace(/\/objects\/\/objects\//g, "/objects/")}
              alt=""
              className="w-full h-full object-cover scale-105 animate-hero-zoom"
              style={{ filter: `blur(${Math.min(scrollY / 150, 6)}px)` }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-background" />
          </div>
        ) : (
          <div className="absolute inset-0 h-64 sm:h-80 bg-gradient-to-br from-primary/10 via-background to-accent/10">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
          </div>
        )}
        <div className="relative max-w-3xl mx-auto px-4 pt-16 pb-8">
          <div className="text-center space-y-4">
            <Avatar className="w-24 h-24 mx-auto border-4 border-background shadow-lg">
              {portfolio.avatarUrl ? (
                <AvatarImage src={portfolio.avatarUrl} alt={portfolio.title} />
              ) : null}
              <AvatarFallback className="text-2xl font-bold bg-primary text-primary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <h1 className={`text-3xl sm:text-4xl font-bold tracking-tight ${(hasHeroVideo || hasCoverImage) ? 'text-white' : ''}`} data-testid="text-portfolio-title">
                  {portfolio.title}
                </h1>
                {badges.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap" data-testid="section-badges">
                    {badges.map((ub, i) => {
                      const IconComponent = Award;
                      return (
                        <Badge
                          key={ub.id || i}
                          variant="secondary"
                          className="gap-1 text-xs"
                          title={ub.badge.description}
                          data-testid={`badge-${ub.id || i}`}
                        >
                          <IconComponent className="w-3 h-3" />
                          {ub.badge.name}
                        </Badge>
                      );
                    })}
                  </div>
                )}
              </div>
              {portfolio.tagline && (
                <p className={`text-lg ${(hasHeroVideo || hasCoverImage) ? 'text-white/80' : 'text-muted-foreground'}`} data-testid="text-portfolio-tagline">
                  {portfolio.tagline}
                </p>
              )}
            </div>
            {portfolio.locationName && (
              <div className={`flex items-center justify-center gap-1.5 text-sm ${(hasHeroVideo || hasCoverImage) ? 'text-white/70' : 'text-muted-foreground'}`}>
                <MapPin className="w-3.5 h-3.5" />
                <span data-testid="text-location">{portfolio.locationName}</span>
              </div>
            )}
            {socialLinks.length > 0 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                {socialLinks.map((link, i) => (
                  <a key={i} href={link.url!} target="_blank" rel="noopener noreferrer">
                    <Button size="icon" variant="outline" data-testid={`button-social-${link.label.toLowerCase()}`}>
                      <link.icon className="w-4 h-4" />
                    </Button>
                  </a>
                ))}
              </div>
            )}
            <div className="flex items-center justify-center gap-3 flex-wrap pt-1" data-testid="section-follow">
              <span className="text-sm text-muted-foreground" data-testid="text-follower-count">
                {followerCount} {followerCount === 1 ? t('common.follower') : t('common.followers')}
              </span>
              {isAuthenticated && !isOwnPortfolio && (
                <Button
                  size="sm"
                  variant={isFollowing ? "secondary" : "default"}
                  onClick={() => followMutation.mutate()}
                  disabled={followMutation.isPending}
                  data-testid="button-follow"
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4 mr-1.5" />
                      {t('common.following')}
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 mr-1.5" />
                      {t('common.follow')}
                    </>
                  )}
                </Button>
              )}
            </div>
            {enabledCtas.length > 0 && (
              <div className="flex items-center justify-center gap-2 pt-2 flex-wrap" data-testid="section-ctas">
                {enabledCtas.map((cta) => {
                  const CtaIcon = ctaIconMap[cta.type] || Link2;
                  return (
                    <a key={cta.id} href={cta.url} target="_blank" rel="noopener noreferrer">
                      <Button
                        variant={cta.style === "primary" ? "default" : "outline"}
                        size="sm"
                        data-testid={`button-cta-${cta.id}`}
                      >
                        <CtaIcon className="w-4 h-4 mr-1.5" />
                        {cta.label}
                      </Button>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8 print:space-y-4">
        <div className="flex items-center justify-end gap-2 print:hidden flex-wrap">
          {isAuthenticated && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => likeMutation.mutate()}
              disabled={likeMutation.isPending}
              className="gap-1.5"
              data-testid="button-like"
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked ? "fill-red-500 text-red-500" : ""}`} />
              <span data-testid="text-like-count">{likeCount}</span>
            </Button>
          )}
          {!isAuthenticated && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground" data-testid="display-like-count">
              <Heart className="w-3.5 h-3.5" />
              <span data-testid="text-like-count">{likeCount}</span>
            </div>
          )}
          <Button size="sm" variant="outline" onClick={handleExportPDF} data-testid="button-export-pdf">
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export PDF
          </Button>
        </div>

        {portfolio.bio && (
          <Card className="p-6" data-testid="card-bio">
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{portfolio.bio}</p>
          </Card>
        )}

        {sortedSections.map((section) => {
          const isProtected = !!(section as any).isProtected;
          const isUnlocked = unlockedSections.has(section.id);
          const metadata = section.metadata as any;
          const collaborators = metadata?.collaborators;
          const isServices = section.type === "services";
          const isStore = section.type === "store";

          return (
            <TiltCard key={section.id} className="p-6 space-y-3" data-testid={`card-section-${section.id}`}>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
                  {section.type}
                </Badge>
              </div>
              <h2 className="text-xl font-bold">{section.title}</h2>

              {collaborators && Array.isArray(collaborators) && collaborators.length > 0 && (
                <CollabCredits collaborators={collaborators} />
              )}

              {isProtected && !isUnlocked ? (
                <ProtectedSectionOverlay
                  sectionId={section.id}
                  onUnlock={() => handleUnlockSection(section.id)}
                />
              ) : (
                <>
                  {section.content && (
                    <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{section.content}</p>
                  )}

                  {isServices && <ServicesSection metadata={metadata} />}
                  {isStore && <StoreSection metadata={metadata} sectionId={section.id} />}
                  {!isStore && <SectionMedia sectionId={section.id} sectionType={section.type} />}
                </>
              )}
            </TiltCard>
          );
        })}

        {sortedEndorsements.length > 0 && (
          <div className="space-y-4" data-testid="section-endorsements">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Quote className="w-5 h-5 text-primary" />
              {t('common.endorsements')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {sortedEndorsements.map((e) => (
                <Card key={e.id} className="p-5 space-y-3" data-testid={`card-endorsement-${e.id}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    {e.platform && (
                      <Badge
                        className={`text-[10px] uppercase tracking-wider ${platformColors[e.platform.toLowerCase()] || "bg-muted text-muted-foreground"}`}
                        data-testid={`badge-platform-${e.id}`}
                      >
                        {e.platform}
                      </Badge>
                    )}
                    {e.rating && <StarRating rating={e.rating} />}
                  </div>
                  <p className="text-sm text-muted-foreground italic leading-relaxed">
                    &ldquo;{e.quote}&rdquo;
                  </p>
                  <div className="flex items-center gap-3">
                    <Avatar className="w-8 h-8">
                      {e.avatarUrl ? <AvatarImage src={e.avatarUrl} /> : null}
                      <AvatarFallback className="text-xs">{e.name[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium" data-testid={`text-endorsement-name-${e.id}`}>{e.name}</p>
                      {(e.role || e.company) && (
                        <p className="text-xs text-muted-foreground">
                          {[e.role, e.company].filter(Boolean).join(" at ")}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4" data-testid="section-comments">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            {t('common.comments')}
            {comments.length > 0 && (
              <span className="text-sm font-normal text-muted-foreground">({comments.length})</span>
            )}
          </h2>

          {isAuthenticated && (
            <Card className="p-4 space-y-3" data-testid="card-comment-form">
              <Textarea
                placeholder={t('publicPortfolio.addComment')}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                className="resize-none text-sm"
                rows={3}
                data-testid="input-comment"
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={() => {
                    if (commentBody.trim()) {
                      commentMutation.mutate(commentBody.trim());
                    }
                  }}
                  disabled={commentMutation.isPending || !commentBody.trim()}
                  data-testid="button-submit-comment"
                >
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  {commentMutation.isPending ? `${t('common.loading')}` : t('publicPortfolio.postComment')}
                </Button>
              </div>
            </Card>
          )}

          {comments.length > 0 ? (
            <div className="space-y-3">
              {comments.map((comment) => (
                <Card key={comment.id} className="p-4" data-testid={`card-comment-${comment.id}`}>
                  <div className="flex items-start gap-3">
                    <Avatar className="w-8 h-8">
                      {comment.user?.profileImageUrl ? (
                        <AvatarImage src={comment.user.profileImageUrl} />
                      ) : null}
                      <AvatarFallback className="text-xs">
                        {comment.user?.firstName?.[0]?.toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium" data-testid={`text-comment-author-${comment.id}`}>
                          {comment.user ? `${comment.user.firstName} ${comment.user.lastName}` : "Unknown"}
                        </span>
                        <span className="text-xs text-muted-foreground" data-testid={`text-comment-time-${comment.id}`}>
                          {new Date(comment.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap" data-testid={`text-comment-body-${comment.id}`}>
                        {comment.body}
                      </p>
                    </div>
                    {user?.id === comment.userId && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteCommentMutation.mutate(comment.id)}
                        disabled={deleteCommentMutation.isPending}
                        data-testid={`button-delete-comment-${comment.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="text-no-comments">{t('publicPortfolio.noSections')}</p>
          )}
        </div>

        {(portfolio.contactEmail || portfolio.contactPhone) && (
          <Card className="p-6 space-y-4" data-testid="card-contact">
            <h2 className="text-xl font-bold">{t('publicPortfolio.contact')}</h2>
            <div className="space-y-3">
              {portfolio.contactEmail && (
                <a
                  href={`mailto:${portfolio.contactEmail}`}
                  className="flex items-center gap-3 text-sm hover-elevate rounded-md p-2 -mx-2"
                  data-testid="link-email"
                >
                  <Mail className="w-4 h-4 text-primary" />
                  <span>{portfolio.contactEmail}</span>
                </a>
              )}
              {portfolio.contactPhone && (
                <a
                  href={`tel:${portfolio.contactPhone}`}
                  className="flex items-center gap-3 text-sm hover-elevate rounded-md p-2 -mx-2"
                  data-testid="link-phone"
                >
                  <Phone className="w-4 h-4 text-primary" />
                  <span>{portfolio.contactPhone}</span>
                </a>
              )}
            </div>
          </Card>
        )}

        {hasLocation && (
          <Card className="p-6 space-y-4 overflow-visible print:hidden" data-testid="card-map">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              {t('publicPortfolio.contact')}
            </h2>
            <div className="rounded-md overflow-hidden border" style={{ height: 300 }}>
              <MapContainer
                center={[lat, lng]}
                zoom={13}
                scrollWheelZoom={false}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[lat, lng]} icon={defaultIcon}>
                  <Popup>{portfolio.locationName || "Location"}</Popup>
                </Marker>
              </MapContainer>
            </div>
          </Card>
        )}
      </div>

      <footer className="border-t py-6 px-4 text-center print:hidden">
        <p className="text-xs text-muted-foreground">
          Built with <Link href="/" className="text-primary font-medium">LaRaib</Link>
        </p>
      </footer>
    </div>
  );
}
