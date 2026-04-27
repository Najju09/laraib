import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Bell, BellOff, CheckCheck, MessageSquare, ThumbsUp, Award, Flag } from "lucide-react";

const typeIcons: Record<string, any> = {
  comment: MessageSquare,
  vote: ThumbsUp,
  endorsement: Award,
  flag: Flag,
};

export default function NotificationsPage() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();

  const { data: notifs, isLoading } = useQuery<any[]>({
    queryKey: ["/api/notifications"],
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("PATCH", `/api/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/notifications/mark-all-read");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
    },
  });

  const unreadCount = notifs?.filter(n => !n.read).length || 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="font-serif text-xl font-bold" data-testid="text-notifications-title">{t('notifications.title')}</h1>
            {unreadCount > 0 && (
              <span className="text-sm text-muted-foreground">({unreadCount} unread)</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button size="sm" variant="outline" onClick={() => markAllReadMutation.mutate()} disabled={markAllReadMutation.isPending} data-testid="button-mark-all-read">
                <CheckCheck className="w-4 h-4 mr-1" />
                {t('notifications.markAllRead')}
              </Button>
            )}
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Card key={i} className="p-4">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full mt-2" />
              </Card>
            ))}
          </div>
        ) : notifs && notifs.length > 0 ? (
          <div className="space-y-2">
            {notifs.map((n: any) => {
              const Icon = typeIcons[n.type] || Bell;
              return (
                <Card
                  key={n.id}
                  className={`p-4 flex items-start gap-3 cursor-pointer hover-elevate ${!n.read ? "border-primary/30 bg-primary/5" : ""}`}
                  onClick={() => {
                    if (!n.read) markReadMutation.mutate(n.id);
                    if (n.link) setLocation(n.link);
                  }}
                  data-testid={`notification-${n.id}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${!n.read ? "bg-primary/10" : "bg-muted"}`}>
                    <Icon className={`w-4 h-4 ${!n.read ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${!n.read ? "font-medium" : ""}`}>{n.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {n.createdAt ? new Date(n.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : ""}
                    </p>
                  </div>
                  {!n.read && (
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2" />
                  )}
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 space-y-3">
            <BellOff className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="text-lg font-medium">{t('notifications.noNotifications')}</h3>
            <p className="text-muted-foreground">{t('notifications.notificationsDesc')}</p>
          </div>
        )}
      </main>
    </div>
  );
}
