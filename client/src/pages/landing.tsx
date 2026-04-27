import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  Briefcase, Share2, BarChart3, QrCode, MapPin, Shield, ArrowRight, Users, HardHat, Camera, Rocket,
  Stethoscope, Scale, GraduationCap, Palette, Music, Utensils, Wrench, Mic2, PenTool, Code,
  Building2, Plane, Dumbbell, Scissors, Heart, BookOpen, FlaskConical, Megaphone, Film,
  Landmark, Truck, ShieldCheck, Leaf, Glasses, Gem, Headphones, Monitor, Hammer, Newspaper, Wheat
} from "lucide-react";

const showcasePortfolios = [
  {
    slug: "ahmad-rashid-construction",
    name: "Ahmad Rashid",
    title: "Master Builder & Civil Engineer",
    bio: "15+ years building luxury homes and commercial properties. Licensed, insured, and committed to excellence.",
    icon: HardHat,
    tags: ["Construction", "Civil Engineering", "Project Management"],
    location: "Dubai, UAE",
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
  },
  {
    slug: "sophia-chen-photography",
    name: "Sophia Chen",
    title: "Visual Storyteller & Creative Photographer",
    bio: "Award-winning photographer featured in Vogue, Elle, and National Geographic. Capturing emotion through every frame.",
    icon: Camera,
    tags: ["Photography", "Fashion", "Editorial"],
    location: "New York, NY",
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
  },
  {
    slug: "james-okonkwo-tech",
    name: "James Okonkwo",
    title: "Startup Founder & Software Architect",
    bio: "Serial entrepreneur with 3 exits. Forbes 30 Under 30. Building AI-powered productivity tools at NeuralFlow AI.",
    icon: Rocket,
    tags: ["AI/ML", "Startups", "Engineering"],
    location: "San Francisco, CA",
    color: "text-sky-500",
    bgColor: "bg-sky-500/10",
  },
];

export default function Landing() {
  const { t } = useTranslation();

  const professionalTypes = [
    { label: t('landing.photographer'), icon: Camera },
    { label: t('landing.softwareDeveloper'), icon: Code },
    { label: t('landing.doctor'), icon: Stethoscope },
    { label: t('landing.lawyer'), icon: Scale },
    { label: t('landing.teacher'), icon: GraduationCap },
    { label: t('landing.graphicDesigner'), icon: Palette },
    { label: t('landing.musician'), icon: Music },
    { label: t('landing.chef'), icon: Utensils },
    { label: t('landing.engineer'), icon: Wrench },
    { label: t('landing.podcaster'), icon: Mic2 },
    { label: t('landing.writer'), icon: PenTool },
    { label: t('landing.architect'), icon: Building2 },
    { label: t('landing.travelAgent'), icon: Plane },
    { label: t('landing.fitnessTrainer'), icon: Dumbbell },
    { label: t('landing.hairstylist'), icon: Scissors },
    { label: t('landing.nurse'), icon: Heart },
    { label: t('landing.tutor'), icon: BookOpen },
    { label: t('landing.scientist'), icon: FlaskConical },
    { label: t('landing.marketingManager'), icon: Megaphone },
    { label: t('landing.filmmaker'), icon: Film },
    { label: t('landing.constructionWorker'), icon: HardHat },
    { label: t('landing.realEstateAgent'), icon: Landmark },
    { label: t('landing.truckDriver'), icon: Truck },
    { label: t('landing.securityConsultant'), icon: ShieldCheck },
    { label: t('landing.landscaper'), icon: Leaf },
    { label: t('landing.optometrist'), icon: Glasses },
    { label: t('landing.jeweler'), icon: Gem },
    { label: t('landing.djProducer'), icon: Headphones },
    { label: t('landing.itSpecialist'), icon: Monitor },
    { label: t('landing.carpenter'), icon: Hammer },
    { label: t('landing.journalist'), icon: Newspaper },
    { label: t('landing.farmer'), icon: Wheat },
    { label: t('landing.startupFounder'), icon: Rocket },
    { label: t('landing.businessConsultant'), icon: Briefcase },
    { label: t('landing.socialWorker'), icon: Users },
    { label: t('landing.eventPlanner'), icon: Share2 },
    { label: t('landing.dataAnalyst'), icon: BarChart3 },
    { label: t('landing.pharmacist'), icon: Shield },
    { label: t('landing.interiorDesigner'), icon: Palette },
    { label: t('landing.electrician'), icon: Wrench },
  ];

  const features = [
    {
      icon: Briefcase,
      title: t('landing.portfolioBuilder'),
      description: t('landing.portfolioBuilderDesc'),
    },
    {
      icon: Share2,
      title: t('landing.shareableLinks'),
      description: t('landing.shareableLinksDesc'),
    },
    {
      icon: QrCode,
      title: t('landing.qrCodeGeneration'),
      description: t('landing.qrCodeGenerationDesc'),
    },
    {
      icon: MapPin,
      title: t('landing.locationMaps'),
      description: t('landing.locationMapsDesc'),
    },
    {
      icon: BarChart3,
      title: t('landing.viewAnalytics'),
      description: t('landing.viewAnalyticsDesc'),
    },
    {
      icon: Shield,
      title: t('landing.privacyControls'),
      description: t('landing.privacyControlsDesc'),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <Link href="/" className="flex items-center gap-2 no-underline" data-testid="link-logo">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">L</span>
            </div>
            <span className="font-serif text-xl font-bold tracking-tight" data-testid="text-logo">LaRaib</span>
          </Link>
          <div className="hidden md:flex items-center gap-6">
            <a href="#features" className="text-sm text-muted-foreground hover-elevate rounded-md px-3 py-2 transition-colors" data-testid="link-features">{t('common.features')}</a>
            <a href="#examples" className="text-sm text-muted-foreground hover-elevate rounded-md px-3 py-2 transition-colors" data-testid="link-examples">{t('common.examples')}</a>
            <a href="#about" className="text-sm text-muted-foreground hover-elevate rounded-md px-3 py-2 transition-colors" data-testid="link-about">{t('common.about')}</a>
            <Link href="/community" className="text-sm text-muted-foreground hover-elevate rounded-md px-3 py-2 transition-colors flex items-center gap-1.5" data-testid="link-community">
              <Users className="w-3.5 h-3.5" />{t('common.community')}
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/community" className="md:hidden">
              <Button variant="ghost" size="icon" data-testid="button-community-mobile">
                <Users className="w-4 h-4" />
              </Button>
            </Link>
            <LanguageSwitcher />
            <ThemeToggle />
            <Link href="/signin">
              <Button data-testid="button-login">{t('common.signIn')}</Button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <span className="inline-block text-xs font-medium tracking-widest uppercase text-primary bg-primary/10 px-3 py-1.5 rounded-md" data-testid="badge-tagline">
                  {t('landing.tagline')}
                </span>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight" data-testid="text-hero-title">
                  {t('landing.heroTitle1')}{" "}
                  <span className="text-primary">{t('landing.heroHighlight')}</span>{" "}
                  {t('landing.heroTitle2')}
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg leading-relaxed" data-testid="text-hero-description">
                  {t('landing.heroDescription')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/signup">
                  <Button size="lg" data-testid="button-get-started">
                    {t('landing.getStarted')}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button variant="outline" size="lg" data-testid="button-learn-more">
                    {t('landing.learnMore')}
                  </Button>
                </a>
              </div>
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-chart-2" />
                  {t('landing.freePlan')}
                </span>
                <span className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-chart-2" />
                  {t('landing.noCreditCard')}
                </span>
              </div>
            </div>
            <div className="relative hidden lg:block">
              <div className="absolute -inset-4 bg-gradient-to-br from-primary/20 via-transparent to-accent/30 rounded-2xl blur-3xl opacity-50" />
              <div className="relative bg-card border border-card-border rounded-xl overflow-hidden">
                <div className="h-24 bg-gradient-to-r from-primary/30 via-primary/20 to-accent/20" />
                <div className="px-8 pb-8 -mt-10 space-y-5">
                  <div className="flex items-end gap-4">
                    <div className="w-20 h-20 rounded-full bg-primary/10 border-4 border-card flex items-center justify-center shrink-0">
                      <Briefcase className="w-8 h-8 text-primary" />
                    </div>
                    <div className="pb-1">
                      <h3 className="font-semibold text-base">{t('landing.sampleName')}</h3>
                      <p className="text-xs text-muted-foreground">{t('landing.sampleTitle')}</p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t('landing.sampleBio')}
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="text-center p-3 rounded-md bg-muted/30">
                      <p className="text-lg font-bold">42</p>
                      <p className="text-xs text-muted-foreground">{t('common.projects')}</p>
                    </div>
                    <div className="text-center p-3 rounded-md bg-muted/30">
                      <p className="text-lg font-bold">1.2k</p>
                      <p className="text-xs text-muted-foreground">{t('common.views')}</p>
                    </div>
                    <div className="text-center p-3 rounded-md bg-muted/30">
                      <p className="text-lg font-bold">15</p>
                      <p className="text-xs text-muted-foreground">{t('common.endorsements')}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs px-2.5 py-1 rounded-md bg-primary/10 text-primary font-medium">UI/UX</span>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-primary/10 text-primary font-medium">Figma</span>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-primary/10 text-primary font-medium">Branding</span>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-primary/10 text-primary font-medium">Research</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" />
                      San Francisco, CA
                    </div>
                    <span className="text-muted-foreground/40">|</span>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Share2 className="w-3.5 h-3.5" />
                      laraib.com/sarah
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 border-t overflow-hidden" data-testid="section-marquee">
        <div className="text-center mb-10 px-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight" data-testid="text-marquee-title">
            {t('landing.builtForEvery')}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            {t('landing.builtForEveryDesc')}
          </p>
        </div>
        {/* Desktop: horizontal marquee rows */}
        <div className="relative hidden sm:block">
          <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
          <div className="animate-marquee flex w-max gap-4 py-2" data-testid="marquee-row-1">
            {[...professionalTypes.slice(0, 20), ...professionalTypes.slice(0, 20)].map((p, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 px-5 py-2.5 rounded-md border bg-card whitespace-nowrap shrink-0"
                data-testid={`marquee-item-${i}`}
              >
                <p.icon className="w-4 h-4 text-primary shrink-0" />
                <span className="text-sm font-medium">{p.label}</span>
              </div>
            ))}
          </div>
          <div className="animate-marquee flex w-max gap-4 py-2 mt-3" style={{ animationDirection: "reverse", animationDuration: "50s" }} data-testid="marquee-row-2">
            {[...professionalTypes.slice(20), ...professionalTypes.slice(20)].map((p, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 px-5 py-2.5 rounded-md border bg-card whitespace-nowrap shrink-0"
                data-testid={`marquee-item-r2-${i}`}
              >
                <p.icon className="w-4 h-4 text-primary shrink-0" />
                <span className="text-sm font-medium">{p.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile: vertical marquee columns */}
        <div className="relative sm:hidden h-[400px] overflow-hidden px-4">
          <div className="absolute left-0 right-0 top-0 h-16 bg-gradient-to-b from-background to-transparent z-10 pointer-events-none" />
          <div className="absolute left-0 right-0 bottom-0 h-16 bg-gradient-to-t from-background to-transparent z-10 pointer-events-none" />
          <div className="flex gap-3 h-full">
            <div className="animate-marquee-vertical flex flex-col gap-3 shrink-0 w-1/2" data-testid="marquee-col-1">
              {[...professionalTypes.slice(0, 20), ...professionalTypes.slice(0, 20)].map((p, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-md border bg-card whitespace-nowrap shrink-0"
                >
                  <p.icon className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-xs font-medium">{p.label}</span>
                </div>
              ))}
            </div>
            <div className="animate-marquee-vertical flex flex-col gap-3 shrink-0 w-1/2" style={{ animationDirection: "reverse", animationDuration: "20s" }} data-testid="marquee-col-2">
              {[...professionalTypes.slice(20), ...professionalTypes.slice(20)].map((p, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-md border bg-card whitespace-nowrap shrink-0"
                >
                  <p.icon className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-xs font-medium">{p.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 border-t">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight" data-testid="text-features-title">
              {t('landing.everythingYouNeed')}
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              {t('landing.everythingYouNeedDesc')}
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="p-6 space-y-4 hover-elevate"
                data-testid={`card-feature-${index}`}
              >
                <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="examples" className="py-20 px-4 sm:px-6 lg:px-8 border-t">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <span className="inline-block text-xs font-medium tracking-widest uppercase text-primary bg-primary/10 px-3 py-1.5 rounded-md">
              {t('landing.realExamples')}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight" data-testid="text-showcase-title">
              {t('landing.seeWhatYouCanBuild')}
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              {t('landing.seeWhatYouCanBuildDesc')}
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {showcasePortfolios.map((portfolio, index) => (
              <Link
                key={portfolio.slug}
                href={`/p/${portfolio.slug}`}
                className="block no-underline group"
                data-testid={`card-showcase-${index}`}
              >
                <Card className="h-full p-6 space-y-4 hover-elevate transition-all">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-md ${portfolio.bgColor} flex items-center justify-center shrink-0`}>
                      <portfolio.icon className={`w-6 h-6 ${portfolio.color}`} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-base leading-snug" data-testid={`text-showcase-name-${index}`}>
                        {portfolio.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{portfolio.title}</p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {portfolio.bio}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {portfolio.tags.map(tag => (
                      <Badge key={tag} variant="secondary" className="text-xs no-default-active-elevate">{tag}</Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 pt-2 border-t text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {portfolio.location}
                    </span>
                    <span className="flex items-center gap-1 ml-auto text-primary font-medium group-hover:underline">
                      {t('common.viewPortfolio')} <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="py-20 px-4 sm:px-6 lg:px-8 border-t">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h2 className="font-serif text-3xl font-bold tracking-tight">{t('landing.readyToStandOut')}</h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            {t('landing.readyToStandOutDesc')}
          </p>
          <Link href="/signup">
            <Button size="lg" data-testid="button-cta-bottom">
              {t('landing.createYourPortfolio')}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-xs">L</span>
            </div>
            <span className="text-sm text-muted-foreground">LaRaib &copy; {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <a href="#features" className="transition-colors">{t('common.features')}</a>
            <a href="#examples" className="transition-colors">{t('common.examples')}</a>
            <a href="#about" className="transition-colors">{t('common.about')}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
