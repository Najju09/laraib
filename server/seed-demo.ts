import { db } from "./db";
import { users, portfolios, sections, media, badges, communityCategories } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const DEMO_USER_ID = "demo-user-laraib-platform";
const ADMIN_EMAIL = "admin@laraib.com";
const ADMIN_PASSWORD = "Mafaz@9";

export async function seedDemoData() {
  try {
    const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    const [existing] = await db.select().from(users).where(eq(users.email, ADMIN_EMAIL)).limit(1);
    if (existing) {
      await db.update(users).set({ passwordHash: adminHash }).where(eq(users.email, ADMIN_EMAIL));
    } else {
      await db.insert(users).values({
        email: ADMIN_EMAIL,
        passwordHash: adminHash,
        firstName: "Admin",
        lastName: "User",
        role: "admin",
        status: "active",
        emailVerified: true,
      });
    }

    const hashedPassword = await bcrypt.hash("demo-no-login-allowed", 10);
    await db.insert(users).values({
      id: DEMO_USER_ID,
      email: "demo@laraibah.com",
      passwordHash: hashedPassword,
      firstName: "Demo",
      lastName: "User",
      role: "user",
      status: "active",
      emailVerified: true,
    }).onConflictDoNothing();

    const portfolioValues = [
      {
        id: "demo-portfolio-builder",
        userId: DEMO_USER_ID,
        title: "Ahmad Rashid Construction",
        slug: "ahmad-rashid-construction",
        tagline: "Master Builder & Civil Engineer",
        bio: "With over 15 years of experience in residential and commercial construction, I bring precision, quality, and innovation to every project. From custom luxury homes to large-scale renovations, my team delivers exceptional results on time and within budget. Licensed, insured, and committed to building your vision.",
        theme: "bold",
        primaryColor: "#d97706",
        visibility: "public" as const,
        locationName: "Dubai, UAE",
        contactEmail: "ahmad@construction.com",
        fontFamily: "sans",
        template: "business",
        viewCount: 853,
      },
      {
        id: "demo-portfolio-founder",
        userId: DEMO_USER_ID,
        title: "James Okonkwo - Tech Innovator",
        slug: "james-okonkwo-tech",
        tagline: "Startup Founder & Software Architect",
        bio: "Serial entrepreneur with 3 successful exits. Currently building the next generation of AI-powered productivity tools. Former lead engineer at Google and Microsoft. Stanford CS graduate. Passionate about leveraging technology to solve real-world problems at scale.",
        theme: "modern",
        primaryColor: "#0ea5e9",
        visibility: "public" as const,
        locationName: "San Francisco, CA",
        contactEmail: "james@okonkwo.tech",
        fontFamily: "mono",
        template: "custom",
        viewCount: 1568,
      },
      {
        id: "demo-portfolio-photographer",
        userId: DEMO_USER_ID,
        title: "Sophia Chen Photography",
        slug: "sophia-chen-photography",
        tagline: "Visual Storyteller & Creative Photographer",
        bio: "Award-winning photographer specializing in portrait, fashion, and brand photography. My work has been featured in Vogue, Elle, and National Geographic. I believe every image should tell a story that resonates and inspires. Available for editorial, commercial, and personal projects worldwide.",
        theme: "elegant",
        primaryColor: "#9333ea",
        visibility: "public" as const,
        locationName: "New York, NY",
        contactEmail: "sophia@chenphoto.com",
        fontFamily: "serif",
        template: "creative",
        viewCount: 2346,
      },
    ];

    for (const p of portfolioValues) {
      await db.insert(portfolios).values(p).onConflictDoNothing();
    }

    const sectionValues = [
      {
        id: "sec-builder-about",
        portfolioId: "demo-portfolio-builder",
        type: "about",
        title: "About Me",
        content: `I am Ahmad Rashid, a licensed civil engineer and master builder with over 15 years of experience in the construction industry. Starting as a site supervisor, I worked my way up to founding Rashid Construction LLC, now one of the most trusted names in residential and commercial building in the region.

My philosophy is simple: build with integrity, deliver with excellence. Every project we take on receives the same level of dedication whether it is a family home or a commercial complex. We use only premium materials and employ skilled craftsmen who share our commitment to quality.

I hold a BSc in Civil Engineering from the University of Sharjah and multiple certifications in green building practices, structural safety, and project management.`,
        sortOrder: 0,
        visibility: "public" as const,
      },
      {
        id: "sec-builder-services",
        portfolioId: "demo-portfolio-builder",
        type: "experience",
        title: "Our Services",
        content: `Custom Home Construction - Full design-to-delivery residential construction. We build luxury villas, family homes, and townhouses tailored to your vision. Every detail from foundation to finish is handled with meticulous care.

Commercial Construction - Office buildings, retail spaces, warehouses, and mixed-use developments. We manage projects from concept through completion with strict adherence to timelines and budgets.

Renovation & Remodeling - Transform your existing space with our expert renovation services. Kitchen and bathroom remodels, structural modifications, additions, and full property makeovers.

Project Management - Professional oversight of your construction project. We coordinate all contractors, manage timelines, ensure code compliance, and keep your project on track.

Green Building Solutions - Sustainable construction practices including solar integration, energy-efficient designs, recycled materials, and LEED certification support.`,
        metadata: { items: ["250+ Projects Completed", "15+ Years Experience", "Licensed & Insured", "On-Time Delivery", "Premium Materials Only"] },
        sortOrder: 1,
        visibility: "public" as const,
      },
      {
        id: "sec-builder-projects",
        portfolioId: "demo-portfolio-builder",
        type: "projects",
        title: "Featured Projects",
        content: `Al Noor Villa Complex - A stunning 12-unit luxury villa development in Dubai Marina. Each villa features 5 bedrooms, private pool, smart home automation, and premium Italian marble throughout. Completed 3 months ahead of schedule.

Sunrise Office Tower - A 15-story commercial office building with LEED Gold certification. Features include floor-to-ceiling glass facades, energy-efficient HVAC systems, and underground parking for 200 vehicles.

Heritage Home Restoration - Complete restoration of a 1920s heritage property. Preserved original architectural details while modernizing all systems. Won the 2023 Regional Heritage Preservation Award.

Palm Gardens Community - A 48-unit residential community with shared amenities including swimming pool, gym, playground, and landscaped gardens. Sold out within 6 months of completion.

Marina Bay Retail Center - A 50,000 sq ft retail and dining complex on the waterfront. Features open-air courtyards, sustainable design elements, and premium tenant spaces.`,
        sortOrder: 2,
        visibility: "public" as const,
      },
      {
        id: "sec-builder-skills",
        portfolioId: "demo-portfolio-builder",
        type: "skills",
        title: "Expertise & Certifications",
        content: "Structural Engineering, Project Management, AutoCAD & BIM, Cost Estimation, LEED Green Building, Concrete & Steel Construction, Interior Finishing, Safety Compliance, Sustainable Design, Team Leadership",
        metadata: { items: ["PMP Certified", "LEED AP BD+C", "Licensed General Contractor", "OSHA 30-Hour Certified", "AutoCAD Professional"] },
        sortOrder: 3,
        visibility: "public" as const,
      },
      {
        id: "sec-builder-testimonials",
        portfolioId: "demo-portfolio-builder",
        type: "testimonials",
        title: "Client Reviews",
        content: `Ahmad and his team built our dream home and exceeded every expectation. The attention to detail, quality of materials, and professionalism were outstanding. We moved in on time and on budget. I cannot recommend them highly enough.

Working with Rashid Construction on our office tower was a pleasure. They handled a complex project with skill and efficiency. The building was completed ahead of schedule and the quality is exceptional.

We hired Ahmad for a complete renovation of our retail space. His team transformed it beyond what we imagined. The craftsmanship is superb and the project came in under budget. A truly trustworthy builder.`,
        sortOrder: 4,
        visibility: "public" as const,
      },
      {
        id: "sec-photo-about",
        portfolioId: "demo-portfolio-photographer",
        type: "about",
        title: "About Me",
        content: `I am Sophia Chen, a visual storyteller based in New York City. For over a decade, I have captured the essence of people, places, and moments through my lens. My work spans editorial, commercial, fashion, and fine art photography.

My images have appeared in publications including Vogue, Elle, Harper's Bazaar, and National Geographic. I have worked with brands like Nike, Dior, Apple, and Patagonia, creating campaigns that connect with audiences on an emotional level.

I hold an MFA in Photography from the School of Visual Arts and have exhibited my work in galleries across New York, London, Paris, and Tokyo. When I am not behind the camera, I mentor emerging photographers and teach workshops on visual storytelling.

My approach is rooted in authenticity. I believe the best photographs are not posed but discovered in genuine moments of connection.`,
        sortOrder: 0,
        visibility: "public" as const,
      },
      {
        id: "sec-photo-gallery",
        portfolioId: "demo-portfolio-photographer",
        type: "gallery",
        title: "Portfolio Gallery",
        content: `A curated selection of my finest work across fashion editorials, brand campaigns, portrait sessions, and documentary projects. Each image represents a unique story and creative collaboration.

From high-fashion shoots in Manhattan studios to candid documentary work in remote villages, my portfolio reflects the range and depth of my artistic vision. I specialize in natural lighting and create images that feel both timeless and contemporary.`,
        metadata: { categories: ["Fashion", "Portraits", "Editorial", "Commercial", "Fine Art"] },
        sortOrder: 1,
        visibility: "public" as const,
      },
      {
        id: "sec-photo-experience",
        portfolioId: "demo-portfolio-photographer",
        type: "experience",
        title: "Experience & Clients",
        content: `Senior Photographer, Vogue Magazine (2020 - Present) - Lead photographer for seasonal editorials and cover shoots. Collaborate with top stylists, models, and creative directors.

Freelance Commercial Photographer (2015 - Present) - Major clients include Nike, Apple, Dior, Patagonia, Airbnb, and Samsung. Campaign work spanning print, digital, and outdoor advertising.

Staff Photographer, National Geographic (2017 - 2019) - Documentary photography assignments across 12 countries. Published 8 feature stories covering culture, environment, and human interest topics.

Photography Instructor, School of Visual Arts (2019 - Present) - Teaching advanced studio lighting and visual storytelling courses. Mentoring MFA candidates.

Gallery Exhibitions - Solo shows at Aperture Foundation NYC, Saatchi Gallery London, and Photo Museum Tokyo. Group exhibitions at MoMA PS1 and the International Center of Photography.`,
        sortOrder: 2,
        visibility: "public" as const,
      },
      {
        id: "sec-photo-skills",
        portfolioId: "demo-portfolio-photographer",
        type: "skills",
        title: "Skills & Equipment",
        content: "Portrait Photography, Fashion Editorial, Commercial Campaign, Documentary, Fine Art, Studio Lighting, Natural Light, Post-Production, Art Direction, Creative Storytelling",
        metadata: { items: ["Canon R5 System", "Profoto Lighting", "Phase One Medium Format", "Adobe Creative Suite", "Capture One Pro"] },
        sortOrder: 3,
        visibility: "public" as const,
      },
      {
        id: "sec-photo-testimonials",
        portfolioId: "demo-portfolio-photographer",
        type: "testimonials",
        title: "What Clients Say",
        content: `Sophia has an extraordinary ability to capture emotion and authenticity. Her editorial work for our spring collection exceeded all expectations. She is truly one of the most talented photographers we have worked with.

Working with Sophia on our global campaign was incredible. She brought a creative vision that perfectly aligned with our brand while pushing boundaries. The results drove our highest engagement rates ever.

Sophia is not just a photographer, she is a visual poet. Her documentary work in our magazine told stories that moved readers deeply. An absolute pleasure to collaborate with on every level.`,
        sortOrder: 4,
        visibility: "public" as const,
      },
      {
        id: "sec-tech-about",
        portfolioId: "demo-portfolio-founder",
        type: "about",
        title: "About Me",
        content: `I am James Okonkwo, a technologist, entrepreneur, and builder at heart. With a Computer Science degree from Stanford and over 12 years in the tech industry, I have dedicated my career to creating products that make people more productive and connected.

Before founding my current venture, NeuralFlow AI, I served as a lead engineer at Google where I worked on Search infrastructure, and at Microsoft where I helped build Azure cloud services. These experiences gave me deep expertise in distributed systems, machine learning, and product development at scale.

I have founded three companies, two of which were successfully acquired. My current focus is on building AI-powered productivity tools that help teams work smarter, not harder. We have raised $12M in Series A funding and serve over 50,000 users globally.

I am passionate about mentoring the next generation of founders and regularly speak at conferences including TechCrunch Disrupt, Web Summit, and YC Demo Day.`,
        sortOrder: 0,
        visibility: "public" as const,
      },
      {
        id: "sec-tech-experience",
        portfolioId: "demo-portfolio-founder",
        type: "experience",
        title: "Career Journey",
        content: `Founder & CEO, NeuralFlow AI (2022 - Present) - Building AI-powered productivity tools. Raised $12M Series A. 50,000+ active users. Team of 35 across 3 offices. Named in Forbes 30 Under 30 Technology list.

Co-Founder & CTO, DataSync (2019 - 2022) - Built a real-time data synchronization platform for enterprise. Grew to $5M ARR. Successfully acquired by Salesforce in 2022 for an undisclosed sum.

Founder, CodeMentor Pro (2017 - 2019) - Online platform connecting junior developers with senior mentors. Reached 100,000 users. Acquired by Pluralsight in 2019.

Senior Software Engineer, Google (2015 - 2017) - Worked on Google Search ranking algorithms and infrastructure. Led a team of 8 engineers. Shipped features reaching 1 billion+ users.

Software Engineer, Microsoft (2013 - 2015) - Azure Cloud Services team. Developed core APIs and microservices architecture. Filed 3 patents for distributed caching systems.`,
        sortOrder: 1,
        visibility: "public" as const,
      },
      {
        id: "sec-tech-projects",
        portfolioId: "demo-portfolio-founder",
        type: "projects",
        title: "Products & Ventures",
        content: `NeuralFlow AI - An intelligent workspace that uses AI to automate repetitive tasks, summarize meetings, and prioritize your workflow. Integrates with Slack, Notion, Gmail, and 50+ other tools. Currently serving 50,000+ users with 95% retention rate.

DataSync Platform - Enterprise-grade real-time data synchronization across databases, APIs, and cloud services. Handled 10 billion events per day at peak. Technology now powers Salesforce data integration suite.

CodeMentor Pro - A marketplace connecting aspiring developers with experienced mentors for 1-on-1 coaching. Featured over 5,000 mentors across 40+ programming languages. Helped 100,000+ developers level up their skills.

Open Source: FastCache - A high-performance distributed caching library with 15,000+ GitHub stars. Used by companies including Uber, Stripe, and Shopify for low-latency data access.

AI Research: Published 4 papers on transformer architectures and attention mechanisms at NeurIPS and ICML conferences.`,
        sortOrder: 2,
        visibility: "public" as const,
      },
      {
        id: "sec-tech-skills",
        portfolioId: "demo-portfolio-founder",
        type: "skills",
        title: "Technical Skills",
        content: "Python, TypeScript, Go, Rust, Machine Learning, Deep Learning, System Design, Cloud Architecture, Product Management, Team Leadership, Fundraising, Public Speaking",
        metadata: { items: ["Stanford CS", "3 Successful Exits", "Forbes 30 Under 30", "4 Patents Filed", "15K+ GitHub Stars"] },
        sortOrder: 3,
        visibility: "public" as const,
      },
      {
        id: "sec-tech-education",
        portfolioId: "demo-portfolio-founder",
        type: "education",
        title: "Education & Recognition",
        content: `Stanford University - B.S. Computer Science, Magna Cum Laude (2009 - 2013). Focus on Artificial Intelligence and Distributed Systems. Thesis on efficient transformer architectures for real-time NLP.

Y Combinator - W22 Batch with NeuralFlow AI. Selected from 16,000+ applicants.

Forbes 30 Under 30 - Technology category (2023). Recognized for innovation in AI-powered productivity.

TechCrunch Disrupt - Startup Battlefield finalist (2022). Presented NeuralFlow AI to panel of top VCs.

Google Engineering Award - Excellence in Search Infrastructure (2016). Recognized for contributions to ranking algorithm improvements.`,
        sortOrder: 4,
        visibility: "public" as const,
      },
    ];

    for (const s of sectionValues) {
      await db.insert(sections).values(s).onConflictDoNothing();
    }

    const mediaValues = [
      { id: "media-builder-1", sectionId: "sec-builder-projects", type: "image", url: "/demo/construction-project-1.jpg", title: "Al Barsha Luxury Villa" },
      { id: "media-builder-2", sectionId: "sec-builder-projects", type: "image", url: "/demo/construction-project-2.jpg", title: "Downtown Commercial Tower" },
      { id: "media-builder-3", sectionId: "sec-builder-services", type: "image", url: "/demo/construction-project-3.jpg", title: "Custom Kitchen Renovation" },
      { id: "media-photo-1", sectionId: "sec-photo-gallery", type: "image", url: "/demo/photo-gallery-1.jpg", title: "Vogue Editorial Shoot" },
      { id: "media-photo-2", sectionId: "sec-photo-gallery", type: "image", url: "/demo/photo-gallery-2.jpg", title: "Patagonia Golden Hour" },
      { id: "media-photo-3", sectionId: "sec-photo-gallery", type: "image", url: "/demo/photo-gallery-3.jpg", title: "Tokyo After Dark" },
      { id: "media-photo-4", sectionId: "sec-photo-gallery", type: "image", url: "/demo/photo-gallery-4.jpg", title: "The Andersons Wedding" },
      { id: "media-tech-1", sectionId: "sec-tech-projects", type: "image", url: "/demo/tech-project-1.jpg", title: "NeuralFlow AI HQ" },
      { id: "media-tech-2", sectionId: "sec-tech-projects", type: "image", url: "/demo/tech-project-2.jpg", title: "NeuralFlow Dashboard" },
      { id: "media-tech-3", sectionId: "sec-tech-experience", type: "image", url: "/demo/tech-project-3.jpg", title: "TechCrunch Disrupt 2024" },
    ];

    for (const m of mediaValues) {
      await db.insert(media).values(m).onConflictDoNothing();
    }

    const badgeValues = [
      { key: "early_adopter", name: "Early Adopter", description: "Joined the platform early", icon: "Sparkles" },
      { key: "verified", name: "Verified", description: "Identity verified by admin", icon: "BadgeCheck" },
      { key: "100_views", name: "Rising Star", description: "Portfolio reached 100 views", icon: "TrendingUp" },
      { key: "500_views", name: "Popular", description: "Portfolio reached 500 views", icon: "Flame" },
      { key: "1000_views", name: "Trending", description: "Portfolio reached 1,000 views", icon: "Zap" },
      { key: "first_portfolio", name: "Creator", description: "Created first portfolio", icon: "FileText" },
      { key: "5_portfolios", name: "Prolific", description: "Created 5 portfolios", icon: "FolderOpen" },
      { key: "community_contributor", name: "Contributor", description: "Active community member", icon: "MessageSquare" },
      { key: "10_followers", name: "Networker", description: "Gained 10 followers", icon: "Users" },
      { key: "50_followers", name: "Influencer", description: "Gained 50 followers", icon: "Star" },
    ];

    for (const b of badgeValues) {
      await db.insert(badges).values(b).onConflictDoNothing();
    }

    const categoryValues = [
      { name: "General", slug: "general", description: "General discussion about portfolios and careers", sortOrder: 0 },
      { name: "Showcase", slug: "showcase", description: "Share and get feedback on your portfolio", sortOrder: 1 },
      { name: "Tips & Advice", slug: "tips-advice", description: "Career tips, portfolio advice, and best practices", sortOrder: 2 },
      { name: "Networking", slug: "networking", description: "Connect with other professionals", sortOrder: 3 },
      { name: "Help & Support", slug: "help-support", description: "Get help with the platform or your portfolio", sortOrder: 4 },
    ];

    for (const c of categoryValues) {
      await db.insert(communityCategories).values(c).onConflictDoNothing();
    }

    console.log("Demo data seeded successfully.");
  } catch (error: any) {
    console.error("Error seeding demo data:", error);
  }
}
