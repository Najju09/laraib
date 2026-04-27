import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Eye, ExternalLink, LogOut, QrCode, Trash2, BarChart3, Briefcase, GraduationCap, Users, Palette, Megaphone, BookOpen, Shield, MessageSquare, Bell, Search, Settings, Bookmark, Compass, Gift, Copy, Check } from "lucide-react";
import { useLocation } from "wouter";
import type { Portfolio } from "@shared/schema";

const templates = [
  {
    id: "custom",
    title: "Blank Portfolio",
    description: "Start from scratch with a clean slate",
    icon: Plus,
    sections: [],
  },
  {
    id: "job-seeker",
    title: "Job Seeker",
    description: "Resume-style with experience, skills, and education",
    icon: Briefcase,
    sections: [
      { type: "about", title: "About Me" },
      { type: "experience", title: "Work Experience" },
      { type: "skills", title: "Skills" },
      { type: "education", title: "Education" },
      { type: "projects", title: "Projects" },
    ],
  },
  {
    id: "influencer",
    title: "Influencer / Creator",
    description: "Showcase content, media, and social presence",
    icon: Megaphone,
    sections: [
      { type: "about", title: "About Me" },
      { type: "gallery", title: "Content Gallery" },
      { type: "projects", title: "Collaborations" },
      { type: "testimonials", title: "Brand Testimonials" },
    ],
  },
  {
    id: "business",
    title: "Business",
    description: "Company profile with services and testimonials",
    icon: Users,
    sections: [
      { type: "about", title: "Our Story" },
      { type: "projects", title: "Services" },
      { type: "gallery", title: "Portfolio Gallery" },
      { type: "testimonials", title: "Client Reviews" },
      { type: "contact", title: "Contact Us" },
    ],
  },
  {
    id: "teacher",
    title: "Teacher / Coach",
    description: "Courses, certifications, and teaching materials",
    icon: BookOpen,
    sections: [
      { type: "about", title: "About Me" },
      { type: "experience", title: "Teaching Experience" },
      { type: "projects", title: "Courses & Materials" },
      { type: "certifications", title: "Certifications" },
      { type: "gallery", title: "Resources" },
    ],
  },
  {
    id: "creative",
    title: "Creative / Designer",
    description: "Visual portfolio for artists and designers",
    icon: Palette,
    sections: [
      { type: "about", title: "About Me" },
      { type: "gallery", title: "Portfolio" },
      { type: "projects", title: "Selected Works" },
      { type: "skills", title: "Tools & Skills" },
      { type: "testimonials", title: "Client Feedback" },
    ],
  },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: portfolios, isLoading } = useQuery<Portfolio[]>({
    queryKey: ["/api/portfolios"],
  });

  const { data: adminCheck } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/me"],
  });

  const { data: unreadCount } = useQuery<{ count: number }>({
    queryKey: ["/api/notifications/unread-count"],
  });

  const { data: referralData } = useQuery<{ referralCode: string; referralCount: number; referralUrl: string }>({
    queryKey: ["/api/referral"],
  });

  const createMutation = useMutation({
    mutationFn: async (templateId: string) => {
      const template = templates.find((t) => t.id === templateId) || templates[0];
      const slug = `portfolio-${Date.now()}`;
      const res = await apiRequest("POST", "/api/portfolios", {
        title: template.id === "custom" ? "My Portfolio" : `${template.title} Portfolio`,
        slug,
        template: templateId,
      });
      const portfolio = await res.json();

      for (let i = 0; i < template.sections.length; i++) {
        await apiRequest("POST", `/api/portfolios/${portfolio.id}/sections`, {
          type: template.sections[i].type,
          title: template.sections[i].title,
          content: "",
          sortOrder: i,
        });
      }

      return portfolio;
    },
    onSuccess: (data: Portfolio) => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios"] });
      setShowTemplateDialog(false);
      setLocation(`/editor/${data.id}`);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: t('common.error'), description: "Failed to create portfolio", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/portfolios/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios"] });
      toast({ title: t('dashboard.portfolioDeleted'), description: "Portfolio removed successfully" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: t('common.error'), description: t('dashboard.failedDelete'), variant: "destructive" });
    },
  });

  const initials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U"
    : "U";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <span onClick={() => setLocation("/")} className="flex items-center gap-2 no-underline cursor-pointer" data-testid="link-logo">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">L</span>
            </div>
            <span className="font-serif text-xl font-bold tracking-tight">LaRaib</span>
          </span>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button size="icon" variant="ghost" onClick={() => setLocation("/search")} data-testid="button-search">
              <Search className="w-4 h-4" />
            </Button>
            <div className="relative">
              <Button size="icon" variant="ghost" onClick={() => setLocation("/notifications")} data-testid="button-notifications">
                <Bell className="w-4 h-4" />
              </Button>
              {(unreadCount?.count ?? 0) > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-medium" data-testid="text-unread-count">
                  {unreadCount!.count > 9 ? "9+" : unreadCount!.count}
                </span>
              )}
            </div>
            <Button size="sm" variant="outline" onClick={() => setLocation("/discover")} data-testid="button-discover">
              <Compass className="w-4 h-4 mr-1" /> <span className="hidden sm:inline">{t('common.discover')}</span>
            </Button>
            <Button size="sm" variant="outline" onClick={() => setLocation("/community")} data-testid="button-community">
              <MessageSquare className="w-4 h-4 mr-1" /> <span className="hidden sm:inline">{t('common.community')}</span>
            </Button>
            {adminCheck?.isAdmin && (
              <Button size="sm" variant="outline" onClick={() => setLocation("/admin")} data-testid="button-admin-panel">
                <Shield className="w-4 h-4 mr-1" /> <span className="hidden sm:inline">{t('common.admin')}</span>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 px-2" data-testid="button-user-menu">
                  <Avatar className="w-7 h-7">
                    <AvatarImage src={user?.profileImageUrl || undefined} />
                    <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline text-sm font-medium" data-testid="text-username">
                    {user?.firstName || "User"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => setLocation("/settings")} data-testid="menu-settings">
                  <Settings className="w-4 h-4 mr-2" />
                  {t('common.settings')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLocation("/bookmarks")} data-testid="menu-bookmarks">
                  <Bookmark className="w-4 h-4 mr-2" />
                  {t('common.savedPosts')}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => logout()} data-testid="menu-logout">
                  <LogOut className="w-4 h-4 mr-2" />
                  {t('common.signOut')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-serif font-bold tracking-tight" data-testid="text-dashboard-title">
              {t('dashboard.welcomeBack', { name: user?.firstName || "there" })}
            </h1>
            <p className="text-muted-foreground mt-1">{t('dashboard.managePortfolios')}</p>
          </div>
          <Button
            onClick={() => setShowTemplateDialog(true)}
            disabled={createMutation.isPending}
            data-testid="button-create-portfolio"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t('dashboard.newPortfolio')}
          </Button>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-6 space-y-4">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-8 w-20" />
                </div>
              </Card>
            ))}
          </div>
        ) : portfolios && portfolios.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {portfolios.map((portfolio) => (
              <Card key={portfolio.id} className="p-6 space-y-4 hover-elevate" data-testid={`card-portfolio-${portfolio.id}`}>
                <div className="space-y-1">
                  <h3 className="font-semibold text-lg truncate" data-testid={`text-portfolio-title-${portfolio.id}`}>
                    {portfolio.title}
                  </h3>
                  {portfolio.tagline && (
                    <p className="text-sm text-muted-foreground truncate">{portfolio.tagline}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {t('dashboard.viewCount', { count: portfolio.viewCount || 0 })}
                  </span>
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 bg-muted text-muted-foreground text-[10px] font-medium uppercase tracking-wide">
                    {portfolio.visibility === "public" ? t('dashboard.public') : portfolio.visibility === "private" ? t('dashboard.private') : t('dashboard.linkOnly')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={() => setLocation(`/editor/${portfolio.id}`)}
                    data-testid={`button-edit-${portfolio.id}`}
                  >
                    {t('common.edit')}
                  </Button>
                  <a href={`/p/${portfolio.slug}`} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" data-testid={`button-view-${portfolio.id}`}>
                      <ExternalLink className="w-3 h-3 mr-1" />
                      {t('dashboard.viewSite')}
                    </Button>
                  </a>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLocation(`/analytics/${portfolio.id}`)}
                    data-testid={`button-analytics-${portfolio.id}`}
                  >
                    <BarChart3 className="w-3 h-3 mr-1" />
                    {t('dashboard.analytics')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLocation(`/qr/${portfolio.id}`)}
                    data-testid={`button-qr-${portfolio.id}`}
                  >
                    <QrCode className="w-3 h-3 mr-1" />
                    {t('dashboard.qrCode')}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => {
                      if (confirm(t('dashboard.confirmDelete'))) {
                        deleteMutation.mutate(portfolio.id);
                      }
                    }}
                    data-testid={`button-delete-${portfolio.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 space-y-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
              <Briefcase className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">{t('dashboard.noPortfolios')}</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              {t('dashboard.createFirst')}
            </p>
            <Button onClick={() => setShowTemplateDialog(true)} disabled={createMutation.isPending} data-testid="button-create-first">
              <Plus className="w-4 h-4 mr-2" />
              {t('dashboard.createPortfolio')}
            </Button>
          </div>
        )}

        {referralData && (
          <Card className="mt-10 p-6" data-testid="card-referrals">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Gift className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="font-semibold text-lg" data-testid="text-referrals-title">Referrals</h2>
                  <p className="text-sm text-muted-foreground">
                    Share your referral link and earn rewards when friends sign up.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                <span data-testid="text-referral-count">{referralData.referralCount} referral{referralData.referralCount !== 1 ? "s" : ""}</span>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">Your code:</span>
                <span className="text-sm font-mono font-medium bg-muted px-2 py-0.5 rounded" data-testid="text-referral-code">
                  {referralData.referralCode}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0 text-xs font-mono bg-muted px-3 py-2 rounded truncate" data-testid="text-referral-url">
                  {referralData.referralUrl}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(referralData.referralUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  data-testid="button-copy-referral"
                >
                  {copied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </main>

      <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl" data-testid="text-template-dialog-title">{t('dashboard.chooseTemplate')}</DialogTitle>
            <DialogDescription>
              {t('dashboard.selectTemplateDesc')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid sm:grid-cols-2 gap-4 pt-4">
            {templates.map((template) => (
              <Card
                key={template.id}
                className="p-4 space-y-2 cursor-pointer hover-elevate"
                onClick={() => !createMutation.isPending && createMutation.mutate(template.id)}
                data-testid={`card-template-${template.id}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <template.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm">{template.title}</h3>
                    <p className="text-xs text-muted-foreground">{template.description}</p>
                  </div>
                </div>
                {template.sections.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {template.sections.map((s, i) => (
                      <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {s.title}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
