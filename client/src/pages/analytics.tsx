import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ArrowLeft, Eye, TrendingUp, Calendar, BarChart3 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { Portfolio } from "@shared/schema";
import { useState } from "react";

interface AnalyticsData {
  totalViews: number;
  last7Days: number;
  last30Days: number;
  dailyViews: { date: string; count: number }[];
}

export default function Analytics() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [days, setDays] = useState(30);

  const { data: portfolio, isLoading: portfolioLoading } = useQuery<Portfolio>({
    queryKey: ["/api/portfolios", params.id],
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery<AnalyticsData>({
    queryKey: [`/api/portfolios/${params.id}/analytics?days=${days}`],
    enabled: !!params.id,
  });

  const isLoading = portfolioLoading || analyticsLoading;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <span className="font-serif font-bold text-lg truncate" data-testid="text-analytics-title">
              {portfolio?.title || t('analytics.title')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-serif font-bold tracking-tight" data-testid="text-page-title">{t('analytics.title')}</h1>
          <p className="text-muted-foreground mt-1">{t('analytics.summary')}</p>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-6 space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
              </Card>
            ))}
          </div>
        ) : analytics ? (
          <>
            <div className="grid sm:grid-cols-3 gap-6">
              <Card className="p-6 space-y-2" data-testid="card-total-views">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Eye className="w-4 h-4" />
                  <span className="text-sm font-medium">{t('analytics.totalViews')}</span>
                </div>
                <p className="text-3xl font-bold" data-testid="text-total-views">{analytics.totalViews}</p>
              </Card>
              <Card className="p-6 space-y-2" data-testid="card-7day-views">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-medium">{t('analytics.last7Days')}</span>
                </div>
                <p className="text-3xl font-bold" data-testid="text-7day-views">{analytics.last7Days}</p>
              </Card>
              <Card className="p-6 space-y-2" data-testid="card-30day-views">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm font-medium">{t('analytics.last30Days')}</span>
                </div>
                <p className="text-3xl font-bold" data-testid="text-30day-views">{analytics.last30Days}</p>
              </Card>
            </div>

            <Card className="p-6 space-y-4" data-testid="card-chart">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                  <h2 className="font-semibold">{t('analytics.viewsOverTime')}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={days === 7 ? "default" : "outline"}
                    size="sm"
                    onClick={() => setDays(7)}
                    data-testid="button-7days"
                  >
                    {t('analytics.last7Days')}
                  </Button>
                  <Button
                    variant={days === 30 ? "default" : "outline"}
                    size="sm"
                    onClick={() => setDays(30)}
                    data-testid="button-30days"
                  >
                    {t('analytics.last30Days')}
                  </Button>
                  <Button
                    variant={days === 90 ? "default" : "outline"}
                    size="sm"
                    onClick={() => setDays(90)}
                    data-testid="button-90days"
                  >
                    {t('analytics.last90Days')}
                  </Button>
                </div>
              </div>
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.dailyViews}>
                    <defs>
                      <linearGradient id="viewGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatDate}
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      labelFormatter={formatDate}
                      formatter={(value: number) => [value, "Views"]}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                        fontSize: "13px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      fill="url(#viewGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </>
        ) : (
          <Card className="p-8 text-center space-y-3">
            <BarChart3 className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground">{t('analytics.noData')}</p>
          </Card>
        )}
      </main>
    </div>
  );
}
