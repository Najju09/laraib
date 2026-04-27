import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/theme-toggle";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useToast } from "@/hooks/use-toast";
import {
  SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel,
  SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard, Users, ShieldCheck, Flag, ToggleLeft, LifeBuoy,
  MessageSquare, ClipboardList, ArrowLeft, Shield, Ban, CheckCircle,
  XCircle, AlertTriangle, Eye, Briefcase, Trash2, Search, Send,
} from "lucide-react";
import { useState } from "react";
import type { User } from "@shared/models/auth";

type AdminSection = "dashboard" | "users" | "verifications" | "moderation" | "features" | "tickets" | "feedback" | "audit";

function StatCard({ title, value, icon: Icon, variant }: { title: string; value: number; icon: any; variant?: string }) {
  return (
    <Card className="p-5 space-y-2" data-testid={`card-stat-${title.toLowerCase().replace(/\s/g, "-")}`}>
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="w-4 h-4" />
        <span className="text-sm font-medium">{title}</span>
      </div>
      <p className="text-3xl font-bold">{value}</p>
    </Card>
  );
}

function DashboardView() {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useQuery<{
    totalUsers: number;
    totalPortfolios: number;
    totalViews: number;
    pendingVerifications: number;
    pendingFlags: number;
    openTickets: number;
    newFeedback: number;
  }>({ queryKey: ["/api/admin/stats"] });

  if (isLoading) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7].map(i => (
          <Card key={i} className="p-5 space-y-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-16" />
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold" data-testid="text-dashboard-title">{t('admin.dashboard')}</h2>
        <p className="text-sm text-muted-foreground mt-1">{t('admin.platformOverview')}</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t('admin.totalUsers')} value={stats.totalUsers} icon={Users} />
        <StatCard title={t('admin.totalPortfolios')} value={stats.totalPortfolios} icon={Briefcase} />
        <StatCard title={t('admin.totalViews')} value={stats.totalViews} icon={Eye} />
        <StatCard title={t('admin.pendingVerifications')} value={stats.pendingVerifications} icon={ShieldCheck} />
        <StatCard title={t('admin.pendingFlags')} value={stats.pendingFlags} icon={Flag} />
        <StatCard title={t('admin.openTickets')} value={stats.openTickets} icon={LifeBuoy} />
        <StatCard title={t('admin.newFeedback')} value={stats.newFeedback} icon={MessageSquare} />
      </div>
    </div>
  );
}

function UsersView() {
  const { t } = useTranslation();
  const { data: allUsers, isLoading } = useQuery<User[]>({ queryKey: ["/api/admin/users"] });
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [banReason, setBanReason] = useState("");

  const roleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      await apiRequest("PATCH", `/api/admin/users/${id}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: t('admin.roleUpdated') });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status, banReason }: { id: string; status: string; banReason?: string }) => {
      await apiRequest("PATCH", `/api/admin/users/${id}/status`, { status, banReason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setSelectedUser(null);
      setBanReason("");
      toast({ title: t('admin.statusUpdated') });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("PATCH", `/api/admin/users/${id}/verify`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: t('admin.userVerified') });
    },
  });

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>;

  const filtered = allUsers?.filter(u =>
    (u.email || "").toLowerCase().includes(search.toLowerCase()) ||
    (u.firstName || "").toLowerCase().includes(search.toLowerCase()) ||
    (u.lastName || "").toLowerCase().includes(search.toLowerCase())
  ) || [];

  const statusBadge = (status: string | null) => {
    const s = status || "active";
    if (s === "active") return <Badge variant="outline" className="text-green-600 border-green-300" data-testid="badge-status-active">{t('admin.active')}</Badge>;
    if (s === "restricted") return <Badge variant="outline" className="text-yellow-600 border-yellow-300" data-testid="badge-status-restricted">{t('admin.restricted')}</Badge>;
    if (s === "banned") return <Badge variant="destructive" data-testid="badge-status-banned">{t('admin.banned')}</Badge>;
    return <Badge variant="outline">{s}</Badge>;
  };

  const roleBadge = (role: string | null) => {
    const r = role || "user";
    if (r === "admin") return <Badge data-testid="badge-role-admin">{t('admin.roleAdmin')}</Badge>;
    if (r === "moderator") return <Badge variant="secondary" data-testid="badge-role-moderator">{t('admin.roleModerator')}</Badge>;
    return <Badge variant="outline" data-testid="badge-role-user">{t('admin.roleUser')}</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold" data-testid="text-users-title">{t('admin.users')}</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('admin.searchUsers')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-64"
            data-testid="input-search-users"
          />
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((user) => (
          <Card key={user.id} className="p-4" data-testid={`card-user-${user.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium truncate" data-testid={`text-user-name-${user.id}`}>
                    {user.firstName} {user.lastName}
                  </span>
                  {roleBadge(user.role)}
                  {statusBadge(user.status)}
                  {user.verifiedAt && (
                    <Badge variant="outline" className="text-blue-600 border-blue-300" data-testid={`badge-verified-${user.id}`}>
                      <CheckCircle className="w-3 h-3 mr-1" /> {t('admin.verify')}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground truncate" data-testid={`text-user-email-${user.id}`}>{user.email || "No email"}</p>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={user.role || "user"}
                  onValueChange={(v) => roleMutation.mutate({ id: user.id, role: v })}
                >
                  <SelectTrigger className="w-32" data-testid={`select-role-${user.id}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">{t('admin.users')}</SelectItem>
                    <SelectItem value="moderator">{t('admin.moderation')}</SelectItem>
                    <SelectItem value="admin">{t('common.admin')}</SelectItem>
                  </SelectContent>
                </Select>
                {!user.verifiedAt && (
                  <Button size="sm" variant="outline" onClick={() => verifyMutation.mutate(user.id)} data-testid={`button-verify-${user.id}`}>
                    <CheckCircle className="w-3 h-3 mr-1" /> {t('admin.verify')}
                  </Button>
                )}
                {(user.status || "active") !== "banned" ? (
                  <Button size="sm" variant="destructive" onClick={() => setSelectedUser(user)} data-testid={`button-ban-${user.id}`}>
                    <Ban className="w-3 h-3 mr-1" /> {t('admin.ban')}
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: user.id, status: "active" })} data-testid={`button-unban-${user.id}`}>
                    {t('admin.unban')}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground py-8">{t('common.noResults')}</p>
        )}
      </div>

      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.ban')}: {selectedUser?.firstName} {selectedUser?.lastName}</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Reason for banning..."
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
            data-testid="input-ban-reason"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedUser(null)} data-testid="button-cancel-ban">{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              onClick={() => selectedUser && statusMutation.mutate({ id: selectedUser.id, status: "banned", banReason })}
              disabled={statusMutation.isPending}
              data-testid="button-confirm-ban"
            >
              <Ban className="w-4 h-4 mr-1" /> {t('admin.ban')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VerificationsView() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("pending");
  const { data: items, isLoading } = useQuery<any[]>({
    queryKey: [`/api/admin/verifications?status=${filter}`],
  });
  const { data: allUsers } = useQuery<User[]>({ queryKey: ["/api/admin/users"] });
  const { toast } = useToast();

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PATCH", `/api/admin/verifications/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/verifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Verification reviewed" });
    },
  });

  const getUserName = (userId: string) => {
    const u = allUsers?.find(u => u.id === userId);
    return u ? `${u.firstName} ${u.lastName}` : userId;
  };

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold" data-testid="text-verifications-title">{t('admin.verification')}</h2>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="pending" data-testid="tab-verif-pending">{t('admin.pendingVerifications')}</TabsTrigger>
            <TabsTrigger value="approved" data-testid="tab-verif-approved">{t('admin.approve')}</TabsTrigger>
            <TabsTrigger value="rejected" data-testid="tab-verif-rejected">{t('admin.reject')}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-2">
        {items?.map((item: any) => (
          <Card key={item.id} className="p-4" data-testid={`card-verification-${item.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-medium">{getUserName(item.userId)}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <Badge variant="outline">{item.type === "id" ? "ID Verification" : "Business License"}</Badge>
                  {item.notes && <span className="text-sm text-muted-foreground">{item.notes}</span>}
                </div>
              </div>
              {filter === "pending" && (
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => reviewMutation.mutate({ id: item.id, status: "approved" })} data-testid={`button-approve-${item.id}`}>
                    <CheckCircle className="w-3 h-3 mr-1" /> {t('admin.approve')}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => reviewMutation.mutate({ id: item.id, status: "rejected" })} data-testid={`button-reject-${item.id}`}>
                    <XCircle className="w-3 h-3 mr-1" /> {t('admin.reject')}
                  </Button>
                </div>
              )}
              {filter !== "pending" && (
                <Badge variant={item.status === "approved" ? "default" : "destructive"}>
                  {item.status}
                </Badge>
              )}
            </div>
          </Card>
        ))}
        {(!items || items.length === 0) && (
          <Card className="p-8 text-center">
            <ShieldCheck className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">{t('common.noResults')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function ModerationView() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("pending");
  const { data: flags, isLoading } = useQuery<any[]>({
    queryKey: [`/api/admin/flags?status=${filter}`],
  });
  const { toast } = useToast();
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolution, setResolution] = useState("");

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, resolution }: { id: string; status: string; resolution: string }) => {
      await apiRequest("PATCH", `/api/admin/flags/${id}`, { status, resolution });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/flags"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setResolving(null);
      setResolution("");
      toast({ title: "Flag reviewed" });
    },
  });

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold" data-testid="text-moderation-title">{t('admin.moderation')}</h2>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="pending" data-testid="tab-mod-pending">{t('admin.pendingFlags')}</TabsTrigger>
            <TabsTrigger value="resolved" data-testid="tab-mod-resolved">{t('admin.resolve')}</TabsTrigger>
            <TabsTrigger value="dismissed" data-testid="tab-mod-dismissed">{t('admin.dismiss')}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-2">
        {flags?.map((flag: any) => (
          <Card key={flag.id} className="p-4" data-testid={`card-flag-${flag.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{flag.targetType}</Badge>
                  <span className="font-medium">{flag.reason}</span>
                </div>
                {flag.description && <p className="text-sm text-muted-foreground mt-1">{flag.description}</p>}
                {flag.resolution && <p className="text-sm mt-1">{t('admin.resolve')}: {flag.resolution}</p>}
              </div>
              {filter === "pending" && (
                <div className="flex items-center gap-2">
                  {resolving === flag.id ? (
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Resolution note..."
                        value={resolution}
                        onChange={(e) => setResolution(e.target.value)}
                        className="w-48"
                        data-testid={`input-resolution-${flag.id}`}
                      />
                      <Button size="sm" onClick={() => reviewMutation.mutate({ id: flag.id, status: "resolved", resolution })} disabled={!resolution} data-testid={`button-resolve-${flag.id}`}>
                        {t('admin.resolve')}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => reviewMutation.mutate({ id: flag.id, status: "dismissed", resolution: resolution || "Dismissed" })} data-testid={`button-dismiss-${flag.id}`}>
                        {t('admin.dismiss')}
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setResolving(flag.id)} data-testid={`button-review-${flag.id}`}>
                      Review
                    </Button>
                  )}
                </div>
              )}
            </div>
          </Card>
        ))}
        {(!flags || flags.length === 0) && (
          <Card className="p-8 text-center">
            <Flag className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">{t('common.noResults')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function FeaturesView() {
  const { t } = useTranslation();
  const { data: features, isLoading } = useQuery<any[]>({ queryKey: ["/api/admin/features"] });
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const toggleMutation = useMutation({
    mutationFn: async ({ key, enabled, description }: { key: string; enabled: boolean; description?: string }) => {
      await apiRequest("POST", "/api/admin/features", { key, enabled, description });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/features"] });
      setShowAdd(false);
      setNewKey("");
      setNewDesc("");
      toast({ title: "Feature updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/features/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/features"] });
      toast({ title: "Feature deleted" });
    },
  });

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold" data-testid="text-features-title">{t('admin.featureToggles')}</h2>
        <Button size="sm" onClick={() => setShowAdd(true)} data-testid="button-add-feature">
          {t('admin.featureToggles')}
        </Button>
      </div>

      {showAdd && (
        <Card className="p-4 space-y-3">
          <Input placeholder="Feature key (e.g. premium_exports)" value={newKey} onChange={(e) => setNewKey(e.target.value)} data-testid="input-feature-key" />
          <Input placeholder="Description" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} data-testid="input-feature-desc" />
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => toggleMutation.mutate({ key: newKey, enabled: true, description: newDesc })} disabled={!newKey} data-testid="button-save-feature">
              {t('common.save')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)} data-testid="button-cancel-feature">{t('common.cancel')}</Button>
          </div>
        </Card>
      )}

      <div className="space-y-2">
        {features?.map((f: any) => (
          <Card key={f.id} className="p-4" data-testid={`card-feature-${f.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-medium font-mono text-sm" data-testid={`text-feature-key-${f.id}`}>{f.key}</p>
                {f.description && <p className="text-sm text-muted-foreground">{f.description}</p>}
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={f.enabled}
                  onCheckedChange={(checked) => toggleMutation.mutate({ key: f.key, enabled: checked, description: f.description })}
                  data-testid={`switch-feature-${f.id}`}
                />
                <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(f.id)} data-testid={`button-delete-feature-${f.id}`}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
        {(!features || features.length === 0) && !showAdd && (
          <Card className="p-8 text-center">
            <ToggleLeft className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">{t('common.noResults')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function TicketsView() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("open");
  const { data: tickets, isLoading } = useQuery<any[]>({
    queryKey: [`/api/admin/tickets?status=${filter}`],
  });
  const { data: allUsers } = useQuery<User[]>({ queryKey: ["/api/admin/users"] });
  const { toast } = useToast();
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [response, setResponse] = useState("");

  const respondMutation = useMutation({
    mutationFn: async ({ id, response }: { id: string; response: string }) => {
      await apiRequest("PATCH", `/api/admin/tickets/${id}/respond`, { response });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tickets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setRespondingTo(null);
      setResponse("");
      toast({ title: "Response sent" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PATCH", `/api/admin/tickets/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tickets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Status updated" });
    },
  });

  const getUserName = (userId: string) => {
    const u = allUsers?.find(u => u.id === userId);
    return u ? `${u.firstName} ${u.lastName}` : userId;
  };

  const priorityBadge = (priority: string) => {
    if (priority === "urgent") return <Badge variant="destructive">Urgent</Badge>;
    if (priority === "high") return <Badge className="bg-orange-500 text-white">High</Badge>;
    if (priority === "low") return <Badge variant="outline">Low</Badge>;
    return <Badge variant="secondary">Normal</Badge>;
  };

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold" data-testid="text-tickets-title">{t('admin.support')}</h2>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="open" data-testid="tab-ticket-open">{t('admin.openTickets')}</TabsTrigger>
            <TabsTrigger value="responded" data-testid="tab-ticket-responded">{t('admin.respond')}</TabsTrigger>
            <TabsTrigger value="closed" data-testid="tab-ticket-closed">{t('common.close')}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-2">
        {tickets?.map((t_ticket: any) => (
          <Card key={t_ticket.id} className="p-4 space-y-3" data-testid={`card-ticket-${t_ticket.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium" data-testid={`text-ticket-subject-${t_ticket.id}`}>{t_ticket.subject}</span>
                  {priorityBadge(t_ticket.priority || "normal")}
                </div>
                <p className="text-sm text-muted-foreground mt-1">From: {getUserName(t_ticket.userId)}</p>
                <p className="text-sm mt-1">{t_ticket.message}</p>
                {t_ticket.adminResponse && (
                  <div className="mt-2 p-2 rounded-md bg-muted">
                    <p className="text-xs text-muted-foreground mb-1">{t('admin.respond')}:</p>
                    <p className="text-sm">{t_ticket.adminResponse}</p>
                  </div>
                )}
              </div>
              {filter === "open" && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setRespondingTo(t_ticket.id)} data-testid={`button-respond-${t_ticket.id}`}>
                    <Send className="w-3 h-3 mr-1" /> {t('admin.respond')}
                  </Button>
                </div>
              )}
              {filter === "responded" && (
                <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: t_ticket.id, status: "closed" })} data-testid={`button-close-${t_ticket.id}`}>
                  {t('common.close')}
                </Button>
              )}
            </div>
            {respondingTo === t_ticket.id && (
              <div className="space-y-2 pt-2 border-t">
                <Textarea
                  placeholder="Type your response..."
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  data-testid={`input-response-${t_ticket.id}`}
                />
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => respondMutation.mutate({ id: t_ticket.id, response })} disabled={!response || respondMutation.isPending} data-testid={`button-send-response-${t_ticket.id}`}>
                    {t('admin.respond')}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setRespondingTo(null); setResponse(""); }} data-testid={`button-cancel-response-${t_ticket.id}`}>
                    {t('common.cancel')}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        ))}
        {(!tickets || tickets.length === 0) && (
          <Card className="p-8 text-center">
            <LifeBuoy className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">{t('common.noResults')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function FeedbackView() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("new");
  const { data: items, isLoading } = useQuery<any[]>({
    queryKey: [`/api/admin/feedback?status=${filter}`],
  });
  const { data: allUsers } = useQuery<User[]>({ queryKey: ["/api/admin/users"] });
  const { toast } = useToast();

  const updateMutation = useMutation({
    mutationFn: async ({ id, status, adminNotes }: { id: string; status: string; adminNotes?: string }) => {
      await apiRequest("PATCH", `/api/admin/feedback/${id}`, { status, adminNotes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feedback"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Feedback updated" });
    },
  });

  const getUserName = (userId: string) => {
    const u = allUsers?.find(u => u.id === userId);
    return u ? `${u.firstName} ${u.lastName}` : userId;
  };

  const categoryBadge = (cat: string) => {
    const colors: Record<string, string> = {
      bug: "text-red-600 border-red-300",
      feature: "text-blue-600 border-blue-300",
      improvement: "text-green-600 border-green-300",
      other: "",
    };
    return <Badge variant="outline" className={colors[cat] || ""}>{cat}</Badge>;
  };

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold" data-testid="text-feedback-title">{t('admin.feedback')}</h2>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="new" data-testid="tab-fb-new">{t('admin.newFeedback')}</TabsTrigger>
            <TabsTrigger value="reviewed" data-testid="tab-fb-reviewed">Reviewed</TabsTrigger>
            <TabsTrigger value="planned" data-testid="tab-fb-planned">Planned</TabsTrigger>
            <TabsTrigger value="completed" data-testid="tab-fb-completed">Done</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-2">
        {items?.map((item: any) => (
          <Card key={item.id} className="p-4" data-testid={`card-feedback-${item.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {categoryBadge(item.category)}
                  <span className="text-sm text-muted-foreground">by {getUserName(item.userId)}</span>
                </div>
                <p className="text-sm mt-1">{item.message}</p>
                {item.adminNotes && <p className="text-xs text-muted-foreground mt-1">Notes: {item.adminNotes}</p>}
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={item.status || "new"}
                  onValueChange={(v) => updateMutation.mutate({ id: item.id, status: v })}
                >
                  <SelectTrigger className="w-28" data-testid={`select-feedback-status-${item.id}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">{t('admin.newFeedback')}</SelectItem>
                    <SelectItem value="reviewed">Reviewed</SelectItem>
                    <SelectItem value="planned">Planned</SelectItem>
                    <SelectItem value="completed">Done</SelectItem>
                    <SelectItem value="dismissed">{t('admin.dismiss')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        ))}
        {(!items || items.length === 0) && (
          <Card className="p-8 text-center">
            <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">{t('common.noResults')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function AuditView() {
  const { t } = useTranslation();
  const { data: logs, isLoading } = useQuery<any[]>({ queryKey: ["/api/admin/audit-log"] });
  const { data: allUsers } = useQuery<User[]>({ queryKey: ["/api/admin/users"] });

  const getUserName = (userId: string) => {
    const u = allUsers?.find(u => u.id === userId);
    return u ? `${u.firstName} ${u.lastName}` : userId.substring(0, 8) + "...";
  };

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold" data-testid="text-audit-title">{t('admin.auditLog')}</h2>

      <div className="space-y-2">
        {logs?.map((log: any) => (
          <Card key={log.id} className="p-3" data-testid={`card-audit-${log.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="font-mono text-xs">{log.action}</Badge>
              <span className="text-sm">by {getUserName(log.actorId)}</span>
              {log.targetType && (
                <span className="text-sm text-muted-foreground">
                  on {log.targetType} {log.targetId?.substring(0, 8)}
                </span>
              )}
              <span className="text-xs text-muted-foreground ml-auto">
                {log.createdAt ? new Date(log.createdAt).toLocaleString() : ""}
              </span>
            </div>
          </Card>
        ))}
        {(!logs || logs.length === 0) && (
          <Card className="p-8 text-center">
            <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">{t('common.noResults')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function AdminSidebar({ active, onNavigate }: { active: AdminSection; onNavigate: (s: AdminSection) => void }) {
  const { t } = useTranslation();

  const navItems: { title: string; icon: any; section: AdminSection }[] = [
    { title: t('admin.dashboard'), icon: LayoutDashboard, section: "dashboard" },
    { title: t('admin.users'), icon: Users, section: "users" },
    { title: t('admin.verification'), icon: ShieldCheck, section: "verifications" },
    { title: t('admin.moderation'), icon: Flag, section: "moderation" },
    { title: t('admin.featureToggles'), icon: ToggleLeft, section: "features" },
    { title: t('admin.support'), icon: LifeBuoy, section: "tickets" },
    { title: t('admin.feedback'), icon: MessageSquare, section: "feedback" },
    { title: t('admin.auditLog'), icon: ClipboardList, section: "audit" },
  ];

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          <span className="font-bold text-sm">{t('admin.title')}</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t('admin.title')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.section}>
                  <SidebarMenuButton
                    onClick={() => onNavigate(item.section)}
                    data-active={active === item.section}
                    className="data-[active=true]:bg-sidebar-accent"
                    data-testid={`nav-${item.section}`}
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export default function AdminPanel() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [activeSection, setActiveSection] = useState<AdminSection>("dashboard");

  const { data: adminCheck, isLoading } = useQuery<{ isAdmin: boolean; role: string }>({
    queryKey: ["/api/admin/me"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center animate-pulse">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!adminCheck?.isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center max-w-md">
          <Shield className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">{t('admin.accessDenied')}</h2>
          <p className="text-muted-foreground mb-4">{t('admin.accessDeniedDesc')}</p>
          <Button onClick={() => setLocation("/")} data-testid="button-go-home">{t('admin.goBack')}</Button>
        </Card>
      </div>
    );
  }

  const sidebarStyle = {
    "--sidebar-width": "15rem",
    "--sidebar-width-icon": "3rem",
  };

  const renderSection = () => {
    switch (activeSection) {
      case "dashboard": return <DashboardView />;
      case "users": return <UsersView />;
      case "verifications": return <VerificationsView />;
      case "moderation": return <ModerationView />;
      case "features": return <FeaturesView />;
      case "tickets": return <TicketsView />;
      case "feedback": return <FeedbackView />;
      case "audit": return <AuditView />;
    }
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AdminSidebar active={activeSection} onNavigate={setActiveSection} />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 p-3 border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
            <div className="flex items-center gap-3">
              <SidebarTrigger data-testid="button-admin-sidebar-toggle" />
              <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-admin-back">
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <span className="font-semibold text-sm capitalize" data-testid="text-admin-section">{activeSection}</span>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6">
            {renderSection()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
