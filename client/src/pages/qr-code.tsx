import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ArrowLeft, Download, Copy, Check } from "lucide-react";
import { useLocation, useParams } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { QRCodeSVG } from "qrcode.react";
import { useState, useRef, useCallback } from "react";
import type { Portfolio } from "@shared/schema";

export default function QRCodePage() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const svgRef = useRef<HTMLDivElement>(null);

  const { data: portfolio, isLoading } = useQuery<Portfolio>({
    queryKey: ["/api/portfolios", params.id],
  });

  const portfolioUrl = portfolio
    ? `${window.location.origin}/p/${portfolio.slug}`
    : "";

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(portfolioUrl);
    setCopied(true);
    toast({ title: t('qrCode.copied'), description: t('qrCode.copyLink') });
    setTimeout(() => setCopied(false), 2000);
  }, [portfolioUrl, toast, t]);

  const handleDownload = useCallback(() => {
    if (!svgRef.current) return;
    const svgElement = svgRef.current.querySelector("svg");
    if (!svgElement) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const img = new Image();
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      canvas.width = 1024;
      canvas.height = 1024;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.drawImage(img, 0, 0, 1024, 1024);
      URL.revokeObjectURL(url);

      const link = document.createElement("a");
      link.download = `${portfolio?.slug || "portfolio"}-qr.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = url;
  }, [portfolio?.slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b h-16 flex items-center px-6 gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-5 w-40" />
        </header>
        <div className="max-w-lg mx-auto p-8 space-y-6">
          <Skeleton className="h-64 w-64 mx-auto" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-serif font-bold">Portfolio Not Found</h1>
          <Button variant="outline" onClick={() => setLocation("/")}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <span className="font-serif font-bold text-lg">{t('qrCode.title')}</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-12">
        <div className="text-center space-y-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-serif font-bold" data-testid="text-qr-title">
              {portfolio.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t('qrCode.description')}
            </p>
          </div>

          <Card className="p-8 inline-block mx-auto">
            <div ref={svgRef} data-testid="qr-code-container">
              <QRCodeSVG
                value={portfolioUrl}
                size={256}
                bgColor="#ffffff"
                fgColor="#000000"
                level="H"
                includeMargin={false}
              />
            </div>
          </Card>

          <div className="space-y-3">
            <div className="flex items-center gap-2 max-w-sm mx-auto">
              <div className="flex-1 bg-muted rounded-md px-3 py-2 text-sm truncate text-left" data-testid="text-portfolio-url">
                {portfolioUrl}
              </div>
              <Button
                size="icon"
                variant="outline"
                onClick={handleCopy}
                data-testid="button-copy-link"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>

            <Button onClick={handleDownload} data-testid="button-download-qr">
              <Download className="w-4 h-4 mr-2" />
              {t('qrCode.downloadPng')}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
