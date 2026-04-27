
import { useState } from "react";

const data = {
  categories: [
    {
      id: "visual",
      icon: "✦",
      label: "Visual Experience",
      color: "#FF4D6D",
      accent: "#FF8FA3",
      features: [
        {
          priority: "🔥 Critical",
          title: "Animated Portfolio Themes",
          desc: "Full-page animated themes with particle systems, morphing backgrounds, scroll-triggered reveals. Not just templates — living canvases.",
          gap: "Canva uses static templates. No competitor offers motion-first portfolio themes.",
          effort: "High",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🔥 Critical",
          title: "3D Project Showcases",
          desc: "Three.js-powered 3D card flips, depth parallax on scroll, and hover tilt effects for project previews. Makes work literally pop off the screen.",
          gap: "No portfolio platform offers true 3D interaction without code.",
          effort: "High",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Cursor Customization",
          desc: "Custom animated cursors per portfolio section — spotlight, trail, magnetic snap. Instantly premium feel.",
          gap: "Zero competitors offer this as a no-code option.",
          effort: "Low",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Video Hero Backgrounds",
          desc: "Looping video headers with text overlay, blur transitions, and autoplay. Cinematic first impressions.",
          gap: "Behance and Adobe Portfolio don't support video backgrounds.",
          effort: "Medium",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "📌 Medium",
          title: "Color Palette DNA",
          desc: "Auto-extract brand colors from uploaded work and apply them across the portfolio. One-click brand cohesion.",
          gap: "Canva requires manual color matching. LaRaib can automate it.",
          effort: "Medium",
          impact: "⚡⚡⚡",
        },
      ],
    },
    {
      id: "ai",
      icon: "◈",
      label: "AI-Powered Tools",
      color: "#7C3AED",
      accent: "#A78BFA",
      features: [
        {
          priority: "🔥 Critical",
          title: "AI Portfolio Builder",
          desc: "Upload your work, describe yourself in 3 sentences → AI generates a complete, styled portfolio. Competitor-killing onboarding.",
          gap: "Canva's AI creates graphics, not whole portfolio sites. No one does this.",
          effort: "High",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🔥 Critical",
          title: "AI Case Study Generator",
          desc: "Input project screenshots + brief → AI writes structured case study with problem, process, outcome. Design thinkers' dream.",
          gap: "No portfolio platform auto-writes case studies. Huge friction point for users.",
          effort: "High",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Smart Layout Suggestions",
          desc: "As user adds projects, AI recommends layout adjustments, section ordering, and visual hierarchy improvements in real-time.",
          gap: "Canva offers design tips but not portfolio-specific structural intelligence.",
          effort: "Medium",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "AI Bio Writer",
          desc: "Input your skills, experience, and tone preference → AI writes a compelling bio. Multiple styles: formal, creative, punchy.",
          gap: "Standard across some tools but none tailored to portfolio context.",
          effort: "Low",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "📌 Medium",
          title: "SEO Score & Optimizer",
          desc: "Real-time SEO score for the portfolio with actionable suggestions — keywords, meta descriptions, alt text automation.",
          gap: "No portfolio platform has built-in SEO intelligence.",
          effort: "Medium",
          impact: "⚡⚡⚡",
        },
      ],
    },
    {
      id: "engagement",
      icon: "◉",
      label: "Engagement & Growth",
      color: "#059669",
      accent: "#34D399",
      features: [
        {
          priority: "🔥 Critical",
          title: "Portfolio Analytics Dashboard",
          desc: "See who viewed your portfolio, which projects got the most time, heatmaps of interaction, referral sources. Know your audience.",
          gap: "Behance shows views but no deep analytics. Canva has zero portfolio analytics.",
          effort: "Medium",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🔥 Critical",
          title: "Hire Me / Book a Call CTA",
          desc: "Embedded Calendly-style booking widget, contact forms with project brief templates, instant WhatsApp/email routing.",
          gap: "Most platforms make contact an afterthought. LaRaib makes it a conversion engine.",
          effort: "Low",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Social Proof Wall",
          desc: "Import LinkedIn recommendations, Fiverr reviews, Twitter praise. Auto-displays as animated testimonials with verified badges.",
          gap: "No competitor aggregates cross-platform social proof.",
          effort: "Medium",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Public Portfolio Discovery Feed",
          desc: "Curated public gallery of top LaRaib portfolios. Users get organic traffic, platform gets network effects.",
          gap: "Behance does this but it's cluttered. LaRaib can do it beautifully.",
          effort: "High",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "📌 Medium",
          title: "Password-Protected Work",
          desc: "NDA-friendly section locking with expiring share links. Essential for agency and corporate creatives.",
          gap: "Only premium Adobe Portfolio offers this. LaRaib can democratize it.",
          effort: "Low",
          impact: "⚡⚡⚡",
        },
      ],
    },
    {
      id: "monetization",
      icon: "◆",
      label: "Monetization",
      color: "#D97706",
      accent: "#FCD34D",
      features: [
        {
          priority: "🔥 Critical",
          title: "Sell Services Directly",
          desc: "Integrated service packages (like Fiverr but on your own brand). Set packages, take payments via Stripe — no middleman.",
          gap: "No portfolio platform lets you sell services without leaving the page.",
          effort: "High",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Digital Product Store",
          desc: "Sell templates, presets, brushes, fonts, mockups directly from your portfolio. Auto-delivery via email.",
          gap: "Canva sells templates on their marketplace, not yours. Take back ownership.",
          effort: "Medium",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Referral & Affiliate System",
          desc: "Users earn credits or cash by referring new creators. Viral growth loop built into the product.",
          gap: "No portfolio platform has a referral engine. Huge growth hack.",
          effort: "Medium",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "📌 Medium",
          title: "Pro Badges & Verified Creator",
          desc: "Verified creator program with badging, featured placement in the discovery feed, and trust signals for clients.",
          gap: "Behance has Pro but it's not meaningful. LaRaib can make verification a status symbol.",
          effort: "Low",
          impact: "⚡⚡⚡",
        },
      ],
    },
    {
      id: "collaboration",
      icon: "◎",
      label: "Collaboration & Teams",
      color: "#0284C7",
      accent: "#38BDF8",
      features: [
        {
          priority: "🔥 Critical",
          title: "Agency / Team Portfolios",
          desc: "Multi-user portfolios where teams share a branded agency page while each member has their own sub-portfolio. Perfect for studios.",
          gap: "Canva Teams is for design, not portfolio presentation. No competitor nails this.",
          effort: "High",
          impact: "⚡⚡⚡⚡⚡",
        },
        {
          priority: "🚀 High",
          title: "Client Feedback Mode",
          desc: "Share a review link where clients can leave timestamped, pinned comments on specific design elements — like Loom but for portfolios.",
          gap: "Figma has this for design files. Nobody has it for portfolio presentation.",
          effort: "Medium",
          impact: "⚡⚡⚡⚡",
        },
        {
          priority: "📌 Medium",
          title: "Collab Projects",
          desc: "Tag co-creators on projects with split credit. Show the full team behind a work. Great for group freelancers and studios.",
          gap: "Behance allows credits but not real collaboration ownership.",
          effort: "Low",
          impact: "⚡⚡⚡",
        },
      ],
    },
  ],
};

const priorityColors = {
  "🔥 Critical": "#FF4D6D",
  "🚀 High": "#7C3AED",
  "📌 Medium": "#059669",
};

export default function LaRaibStrategy() {
  const [activeCategory, setActiveCategory] = useState("visual");
  const [expandedFeature, setExpandedFeature] = useState(null);

  const cat = data.categories.find((c) => c.id === activeCategory);

  return (
    <div
      style={{
        fontFamily: "'Syne', 'Space Grotesk', sans-serif",
        background: "#050508",
        minHeight: "100vh",
        color: "#fff",
        padding: "0",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0a0a10; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        .cat-btn { transition: all 0.25s ease; cursor: pointer; }
        .cat-btn:hover { transform: translateY(-2px); }
        .feature-card { transition: all 0.2s ease; cursor: pointer; }
        .feature-card:hover { transform: translateX(4px); }
        .glow { animation: pulse 4s ease-in-out infinite; }
        @keyframes pulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 0.9; } }
        .slide-in { animation: slideIn 0.4s ease; }
        @keyframes slideIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      {/* Ambient background */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
        <div className="glow" style={{
          position: "absolute", top: "-20%", left: "-10%",
          width: "500px", height: "500px", borderRadius: "50%",
          background: `radial-gradient(circle, ${cat.color}22 0%, transparent 70%)`,
          transition: "background 0.6s ease",
        }} />
        <div className="glow" style={{
          position: "absolute", bottom: "-20%", right: "-10%",
          width: "400px", height: "400px", borderRadius: "50%",
          background: `radial-gradient(circle, ${cat.accent}18 0%, transparent 70%)`,
          transition: "background 0.6s ease",
        }} />
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ padding: "48px 40px 32px", borderBottom: "1px solid #1a1a24" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
            <div style={{
              width: "36px", height: "36px", borderRadius: "8px",
              background: `linear-gradient(135deg, ${cat.color}, ${cat.accent})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "18px", transition: "background 0.4s ease",
            }}>{cat.icon}</div>
            <span style={{ color: "#555", fontSize: "13px", letterSpacing: "3px", textTransform: "uppercase" }}>laraibah.com</span>
          </div>
          <h1 style={{ fontSize: "clamp(28px, 5vw, 48px)", fontWeight: 800, lineHeight: 1.1, marginBottom: "12px" }}>
            Feature Strategy<br />
            <span style={{ color: cat.color, transition: "color 0.4s ease" }}>to Outperform Canva</span>
          </h1>
          <p style={{ color: "#666", maxWidth: "560px", lineHeight: 1.6, fontSize: "15px" }}>
            Deep competitive analysis across 5 strategic pillars — 23 features with gap analysis, effort ratings, and competitive moat assessment.
          </p>
        </div>

        {/* Category Nav */}
        <div style={{ padding: "24px 40px", display: "flex", gap: "10px", flexWrap: "wrap", borderBottom: "1px solid #1a1a24" }}>
          {data.categories.map((c) => (
            <button
              key={c.id}
              className="cat-btn"
              onClick={() => { setActiveCategory(c.id); setExpandedFeature(null); }}
              style={{
                padding: "10px 18px",
                borderRadius: "100px",
                border: activeCategory === c.id ? `1px solid ${c.color}` : "1px solid #222",
                background: activeCategory === c.id ? `${c.color}18` : "transparent",
                color: activeCategory === c.id ? c.color : "#555",
                fontSize: "13px", fontWeight: 600, cursor: "pointer",
                display: "flex", alignItems: "center", gap: "7px",
              }}
            >
              <span>{c.icon}</span>
              {c.label}
              <span style={{
                background: activeCategory === c.id ? c.color : "#1a1a24",
                color: activeCategory === c.id ? "#fff" : "#444",
                borderRadius: "100px", padding: "1px 7px", fontSize: "11px",
              }}>{c.features.length}</span>
            </button>
          ))}
        </div>

        {/* Main Content */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0", minHeight: "calc(100vh - 280px)" }}>
          {/* Feature List */}
          <div style={{ padding: "32px 40px", borderRight: "1px solid #1a1a24" }}>
            <div style={{ marginBottom: "24px" }}>
              <div style={{ fontSize: "11px", color: "#444", letterSpacing: "2px", textTransform: "uppercase", marginBottom: "6px" }}>
                {cat.features.length} features · {cat.label}
              </div>
              <div style={{ width: "40px", height: "2px", background: cat.color }} />
            </div>
            <div className="slide-in" key={activeCategory}>
              {cat.features.map((f, i) => (
                <div
                  key={i}
                  className="feature-card"
                  onClick={() => setExpandedFeature(expandedFeature === i ? null : i)}
                  style={{
                    padding: "20px",
                    marginBottom: "10px",
                    borderRadius: "12px",
                    border: expandedFeature === i ? `1px solid ${cat.color}60` : "1px solid #1a1a24",
                    background: expandedFeature === i ? `${cat.color}0a` : "#0c0c12",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", flexWrap: "wrap" }}>
                        <span style={{
                          fontSize: "10px", fontWeight: 700, letterSpacing: "1px",
                          color: priorityColors[f.priority], textTransform: "uppercase",
                        }}>{f.priority}</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: "15px", marginBottom: "4px" }}>{f.title}</div>
                      {expandedFeature !== i && (
                        <div style={{ color: "#555", fontSize: "13px", lineHeight: 1.5 }}>
                          {f.desc.substring(0, 80)}...
                        </div>
                      )}
                    </div>
                    <div style={{
                      color: expandedFeature === i ? cat.color : "#333",
                      fontSize: "18px", flexShrink: 0, marginTop: "2px",
                      transition: "transform 0.2s ease, color 0.2s ease",
                      transform: expandedFeature === i ? "rotate(90deg)" : "rotate(0deg)",
                    }}>›</div>
                  </div>

                  {expandedFeature === i && (
                    <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: `1px solid ${cat.color}25` }}>
                      <p style={{ color: "#aaa", fontSize: "14px", lineHeight: 1.7, marginBottom: "16px" }}>{f.desc}</p>
                      <div style={{
                        background: "#0a0a0f", borderRadius: "8px", padding: "14px",
                        borderLeft: `3px solid ${cat.color}`,
                      }}>
                        <div style={{ fontSize: "11px", color: "#444", letterSpacing: "1px", textTransform: "uppercase", marginBottom: "6px" }}>
                          Competitive Gap
                        </div>
                        <p style={{ color: "#888", fontSize: "13px", lineHeight: 1.6 }}>{f.gap}</p>
                      </div>
                      <div style={{ display: "flex", gap: "20px", marginTop: "14px" }}>
                        <div>
                          <div style={{ fontSize: "11px", color: "#444", letterSpacing: "1px", textTransform: "uppercase", marginBottom: "4px" }}>Dev Effort</div>
                          <span style={{
                            fontSize: "12px", fontWeight: 600,
                            color: f.effort === "High" ? "#FF4D6D" : f.effort === "Medium" ? "#D97706" : "#059669",
                          }}>{f.effort}</span>
                        </div>
                        <div>
                          <div style={{ fontSize: "11px", color: "#444", letterSpacing: "1px", textTransform: "uppercase", marginBottom: "4px" }}>Market Impact</div>
                          <span style={{ fontSize: "13px", color: cat.color }}>{f.impact}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right Panel - Overview */}
          <div style={{ padding: "32px 40px" }}>
            <div style={{ marginBottom: "24px" }}>
              <div style={{ fontSize: "11px", color: "#444", letterSpacing: "2px", textTransform: "uppercase", marginBottom: "6px" }}>Strategic Overview</div>
              <div style={{ width: "40px", height: "2px", background: cat.color }} />
            </div>

            {/* Canva Weakness Callout */}
            <div style={{
              background: `linear-gradient(135deg, ${cat.color}12, transparent)`,
              border: `1px solid ${cat.color}30`,
              borderRadius: "16px", padding: "24px", marginBottom: "24px",
            }}>
              <div style={{ fontSize: "11px", color: cat.color, letterSpacing: "2px", textTransform: "uppercase", marginBottom: "10px" }}>
                {cat.icon} Canva's Blind Spot
              </div>
              {activeCategory === "visual" && <p style={{ color: "#aaa", lineHeight: 1.7, fontSize: "14px" }}>Canva owns graphic design but <strong style={{ color: "#fff" }}>portfolio presentation is an afterthought</strong>. Their templates are static, one-size-fits-all, and require manual work. Nobody does animated, motion-first portfolio themes. That white space is yours.</p>}
              {activeCategory === "ai" && <p style={{ color: "#aaa", lineHeight: 1.7, fontSize: "14px" }}>Canva's AI generates <strong style={{ color: "#fff" }}>assets inside a canvas</strong>, not whole portfolios. No competitor auto-generates case studies or offers portfolio-level structural AI. The friction from "I have work" to "I have a portfolio" is enormous — AI can eliminate it entirely.</p>}
              {activeCategory === "engagement" && <p style={{ color: "#aaa", lineHeight: 1.7, fontSize: "14px" }}>Behance shows view counts. That's it. <strong style={{ color: "#fff" }}>Deep analytics — heatmaps, session time, referral sources — don't exist</strong> in any portfolio platform. Professionals want to know if their portfolio is converting. Give them that intelligence.</p>}
              {activeCategory === "monetization" && <p style={{ color: "#aaa", lineHeight: 1.7, fontSize: "14px" }}>Canva's marketplace keeps your templates on <strong style={{ color: "#fff" }}>their platform under their brand</strong>. LaRaib can be the platform that gives creators full ownership — sell services, products, and expertise under their own domain.</p>}
              {activeCategory === "collaboration" && <p style={{ color: "#aaa", lineHeight: 1.7, fontSize: "14px" }}>Figma has real-time collab for design files. Canva Teams is for content creation. <strong style={{ color: "#fff" }}>Nobody has built collaboration for portfolio presentation</strong> — agency pages, client feedback, team credits. Wide open territory.</p>}
            </div>

            {/* Priority Breakdown */}
            <div style={{ marginBottom: "24px" }}>
              <div style={{ fontSize: "13px", color: "#555", marginBottom: "14px", fontWeight: 600 }}>Priority Breakdown</div>
              {["🔥 Critical", "🚀 High", "📌 Medium"].map((p) => {
                const count = cat.features.filter((f) => f.priority === p).length;
                const pct = (count / cat.features.length) * 100;
                return (
                  <div key={p} style={{ marginBottom: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <span style={{ fontSize: "12px", color: priorityColors[p], fontWeight: 600 }}>{p}</span>
                      <span style={{ fontSize: "12px", color: "#444" }}>{count} feature{count !== 1 ? "s" : ""}</span>
                    </div>
                    <div style={{ height: "4px", background: "#1a1a24", borderRadius: "2px" }}>
                      <div style={{
                        height: "100%", width: `${pct}%`, borderRadius: "2px",
                        background: priorityColors[p], transition: "width 0.5s ease",
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* The Big Picture */}
            <div style={{ background: "#0c0c12", border: "1px solid #1a1a24", borderRadius: "16px", padding: "24px" }}>
              <div style={{ fontSize: "11px", color: "#444", letterSpacing: "2px", textTransform: "uppercase", marginBottom: "14px" }}>
                The Winning Formula
              </div>
              {[
                { n: "01", t: "Motion-first design", d: "Every portfolio breathes, moves, reacts. Not flat templates." },
                { n: "02", t: "AI removes friction", d: "From 'I have work' to 'I have a portfolio' in under 5 minutes." },
                { n: "03", t: "Conversion over vanity", d: "Analytics, booking, selling — portfolios that work for you." },
                { n: "04", t: "Creator ownership", d: "Your brand, your domain, your store, your data." },
              ].map((item) => (
                <div key={item.n} style={{ display: "flex", gap: "14px", marginBottom: "16px", alignItems: "flex-start" }}>
                  <span style={{ fontSize: "11px", color: cat.color, fontWeight: 800, flexShrink: 0, marginTop: "2px" }}>{item.n}</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "13px", marginBottom: "2px" }}>{item.t}</div>
                    <div style={{ color: "#555", fontSize: "12px", lineHeight: 1.5 }}>{item.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: "20px 40px", borderTop: "1px solid #1a1a24",
          display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px",
        }}>
          <span style={{ fontSize: "12px", color: "#333" }}>laraibah.com · Feature Strategy 2025</span>
          <div style={{ display: "flex", gap: "20px" }}>
            {[
              { label: "23 Features", val: "Total" },
              { label: "5 Pillars", val: "Strategic" },
              { label: "10 Critical", val: "Priority" },
            ].map((s) => (
              <div key={s.label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: "16px", fontWeight: 800, color: cat.color }}>{s.label}</div>
                <div style={{ fontSize: "10px", color: "#444", textTransform: "uppercase", letterSpacing: "1px" }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
