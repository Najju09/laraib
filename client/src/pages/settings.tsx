import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ArrowLeft, Save, Lock, User, Award, Star, Eye, Users, CheckCircle, Flame, Target, Trophy, Zap, BookOpen } from "lucide-react";
import type { Badge as BadgeType, UserBadge } from "@shared/schema";

const badgeIcons: Record<string, any> = {
  first_portfolio: Star,
  "5_portfolios": Target,
  "100_views": Eye,
  "500_views": Eye,
  "1000_views": Flame,
  verified: CheckCircle,
  "10_followers": Users,
  "50_followers": Trophy,
  community_contributor: BookOpen,
  early_adopter: Zap,
};

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [, setLocation] = useLocation();

  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const initials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U"
    : "U";

  const { data: allBadges, isLoading: badgesLoading } = useQuery<BadgeType[]>({
    queryKey: ["/api/badges"],
  });

  const { data: userBadges } = useQuery<(UserBadge & { badge: BadgeType })[]>({
    queryKey: [`/api/users/${user?.id}/badges`],
    enabled: !!user?.id,
  });

  const profileMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string }) => {
      const res = await apiRequest("PATCH", "/api/profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({ title: t('settings.profileUpdated') });
    },
    onError: () => {
      toast({ title: t('common.error'), description: t('settings.failedUpdate'), variant: "destructive" });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const res = await apiRequest("POST", "/api/profile/change-password", data);
      return res.json();
    },
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: t('settings.passwordChanged') });
    },
    onError: (error: Error) => {
      toast({ title: t('common.error'), description: error.message || t('settings.failedPassword'), variant: "destructive" });
    },
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    profileMutation.mutate({ firstName, lastName });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ title: t('common.error'), description: t('settings.passwordsNoMatch'), variant: "destructive" });
      return;
    }
    passwordMutation.mutate({ currentPassword, newPassword });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-back-dashboard">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="font-serif text-xl font-bold" data-testid="text-settings-title">{t('settings.title')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">{t('settings.profileInfo')}</h2>
          </div>

          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback className="text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{user?.firstName} {user?.lastName}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">{t('auth.firstName')}</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  data-testid="input-first-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">{t('auth.lastName')}</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  data-testid="input-last-name"
                />
              </div>
            </div>
            <Button type="submit" disabled={profileMutation.isPending} data-testid="button-save-profile">
              <Save className="w-4 h-4 mr-2" />
              {profileMutation.isPending ? t('settings.saving') : t('settings.saveChanges')}
            </Button>
          </form>
        </Card>

        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">{t('settings.changePassword')}</h2>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">{t('settings.currentPassword')}</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                data-testid="input-current-password"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="newPassword">{t('settings.newPassword')}</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  data-testid="input-new-password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">{t('settings.confirmNewPassword')}</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  data-testid="input-confirm-password"
                />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={passwordMutation.isPending || !currentPassword || !newPassword} data-testid="button-change-password">
              <Lock className="w-4 h-4 mr-2" />
              {passwordMutation.isPending ? t('settings.changingPassword') : t('settings.changePassword')}
            </Button>
          </form>
        </Card>

        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">{t('settings.yourBadges')}</h2>
            {userBadges && userBadges.length > 0 && (
              <Badge variant="secondary" className="text-xs">{userBadges.length} {t('settings.earned')}</Badge>
            )}
          </div>

          {badgesLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-20 rounded-md" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(allBadges || []).map((badge) => {
                const earned = userBadges?.find(ub => ub.badgeId === badge.id);
                const IconComp = badgeIcons[badge.key] || Award;
                return (
                  <div
                    key={badge.id}
                    className={`flex flex-col items-center gap-2 p-4 rounded-md border text-center transition-opacity ${
                      earned ? "opacity-100" : "opacity-40"
                    }`}
                    data-testid={`badge-${badge.key}`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      earned ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                    }`}>
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium leading-tight">{badge.name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{badge.description}</p>
                    </div>
                    {earned?.awardedAt && (
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(earned.awardedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                );
              })}
              {(!allBadges || allBadges.length === 0) && (
                <p className="text-sm text-muted-foreground col-span-full">{t('settings.noBadgesYet')}</p>
              )}
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-semibold">{t('settings.accountInfo')}</h2>
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-muted-foreground">{t('settings.emailLabel')}</span>
              <span data-testid="text-email">{user?.email}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-muted-foreground">{t('settings.emailVerified')}</span>
              <span data-testid="text-email-verified">{user?.emailVerified ? t('common.yes') : t('common.no')}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-muted-foreground">{t('settings.role')}</span>
              <span className="capitalize" data-testid="text-role">{user?.role}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-muted-foreground">{t('settings.memberSince')}</span>
              <span data-testid="text-member-since">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}</span>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
