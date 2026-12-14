import { useEffect, useRef, useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { MotionConfig, motion } from 'framer-motion';
import { Route, Switch, Link, Redirect, useLocation, Router as WouterRouter } from 'wouter';
import {
  Activity, ArrowRight, ArrowUpRight, BookOpen, CalendarCheck2, Check, ClipboardCheck,
  Clock3, Compass, ExternalLink, FolderKanban, Globe, Globe2, GraduationCap, HandHeart, HeartHandshake,
  Languages, LayoutDashboard, Lightbulb, Linkedin, LogOut, Mail, MapPin, Menu, MessageCircle,
  Plus, RefreshCw, Scale, Search, Send, Sparkles, UsersRound, Video, WandSparkles, Wrench, X,
  CheckCircle2, CircleAlert, LoaderCircle,
} from 'lucide-react';
import {
  getGetCommunityImpactQueryKey, getGetCommunityInboxQueryKey,
  getGetCommunitySessionQueryKey, getGetNeedMatchesQueryKey, getListExpertsQueryKey,
  getListNeedsQueryKey, useCreateNeed, useGetCommunityImpact, useGetCommunityInbox,
  useGetCommunitySession, useGetNeedMatches, useInviteExpert, useListExperts,
  useListNeeds, useLogMatchHours, useRespondToMatch, useSaveExpertProfile,
  useStructureNeed,
} from '@workspace/api-client-react';
import type { ExpertInput, NeedBrief, NeedInput } from '@workspace/api-client-react';
import NotFound from '@/pages/not-found';
import { MissionPage } from '@/pages/MissionPage';
import { ProblemsPage } from '@/pages/ProblemsPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ProjectDetailPage } from '@/pages/ProjectDetailPage';
import { TrackerPage } from '@/pages/TrackerPage';
import { ActivityPage } from '@/pages/ActivityPage';
import { CaseStudiesPage } from '@/pages/CaseStudiesPage';
import { CaseStudyDetailPage } from '@/pages/CaseStudyDetailPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { OrgHomePage } from '@/pages/OrgHomePage';
import { ExpertHomePage } from '@/pages/ExpertHomePage';
import { CommunityPage } from '@/pages/CommunityPage';
import { WorkshopsPage } from '@/pages/WorkshopsPage';
import { MentorshipPage } from '@/pages/MentorshipPage';
import { ToolsPage, ToolCard } from '@/pages/ToolsPage';
import { DirectoryPage } from '@/pages/DirectoryPage';
import { StatusPage } from '@/pages/StatusPage';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { ArabicVerseCard, PageTransition, ScrollReveal, editorialEase } from '@/components/MotionPrimitives';
import { AiBriefSequence, RankedMatchCard } from '@/components/AiMatchingExperience';
import { ImpactCategoryChart, LiveActivityFeed } from '@/components/ImpactVisuals';
import { ConnectLinks } from '@/components/ConnectLinks';
import { EditorialImageCard } from '@/components/EditorialImageCard';
import { SkillsByFieldChart } from '@/components/Infographics';
import { NotificationsBell } from '@/components/NotificationsBell';
import { DemoPersonaPanel } from '@/components/DemoPersonaPanel';
import { ToolLogo } from '@/components/ToolLogo';
import { SITE_LINKS } from '@/data/links';
import { SCRIPTURE } from '@/data/scripture';
import { useToast } from '@/hooks/use-toast';
import {
  useAiTools,
  useCaseStudies,
  useFeedPosts,
  useHelpOffers,
  useMyProfile,
  usePlatformOverview,
  useProblems,
  useProjects,
  usePublicActivity,
  useSystemStatus,
  useUpcomingMeetings,
  useUpdateHelpOfferStatus,
  useWorkshops,
} from '@/lib/platform-api';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 25_000, retry: 1 } } });
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const topNavItems = [
  { href: '/', label: 'Home' },
  { href: '/projects', label: 'Needs & Projects' },
  { href: '/community', label: 'Community' },
  { href: '/workshops', label: 'Workshops' },
  { href: '/case-studies', label: 'Case Studies' },
  { href: '/tools', label: 'AI Tools' },
  { href: '/directory', label: 'Resources' },
  { href: '/mission', label: 'Mission' },
];

type SidebarItem = { href: string; label: string; subtitle: string; icon: typeof LayoutDashboard };

const SIDEBAR_BY_ROLE: Record<string, SidebarItem[]> = {
  organization: [
    { href: '/org', label: 'Organization', subtitle: 'Needs, matches & team', icon: LayoutDashboard },
    { href: '/projects', label: 'Needs & Projects', subtitle: 'Browse & post community briefs', icon: FolderKanban },
    { href: '/experts', label: 'Experts', subtitle: 'Muslim professionals by skill', icon: UsersRound },
    { href: '/requests', label: 'Requests', subtitle: 'Invites & incoming offers', icon: MessageCircle },
    { href: '/tracker', label: 'Tracker', subtitle: 'Meetings & private updates', icon: ClipboardCheck },
    { href: '/workshops', label: 'Workshops', subtitle: 'Free AI courses & local events', icon: GraduationCap },
    { href: '/case-studies', label: 'Case Studies', subtitle: 'Completed community playbooks', icon: BookOpen },
    { href: '/tools', label: 'AI Tools', subtitle: '54 curated builder tools', icon: Wrench },
    { href: '/directory', label: 'Resources', subtitle: 'Verified public directory', icon: Globe2 },
    { href: '/activity', label: 'Live Activity', subtitle: 'Recent platform milestones', icon: Activity },
  ],
  expert: [
    { href: '/expert', label: 'Expert', subtitle: 'Matched needs, invites & team', icon: LayoutDashboard },
    { href: '/projects', label: 'Needs & Projects', subtitle: 'Community briefs needing help', icon: FolderKanban },
    { href: '/requests', label: 'Requests', subtitle: 'Accept invites & track offers', icon: MessageCircle },
    { href: '/tracker', label: 'Tracker', subtitle: 'Meetings & progress notes', icon: ClipboardCheck },
    { href: '/community', label: 'Community', subtitle: 'Builder feed & volunteer roles', icon: HeartHandshake },
    { href: '/workshops', label: 'Workshops', subtitle: 'Free AI courses & events', icon: GraduationCap },
    { href: '/experts', label: 'Experts', subtitle: 'Find collaborators by skill', icon: UsersRound },
    { href: '/case-studies', label: 'Case Studies', subtitle: 'Published community outcomes', icon: BookOpen },
    { href: '/tools', label: 'AI Tools', subtitle: '54 curated builder tools', icon: Wrench },
    { href: '/directory', label: 'Resources', subtitle: 'Verified public directory', icon: Globe2 },
    { href: '/activity', label: 'Live Activity', subtitle: 'Recent platform milestones', icon: Activity },
  ],
  student: [
    { href: '/community', label: 'Community', subtitle: 'Feed & open volunteer roles', icon: HeartHandshake },
    { href: '/workshops', label: 'Workshops', subtitle: 'Free AI courses & local events', icon: GraduationCap },
    { href: '/projects', label: 'Needs & Projects', subtitle: 'Real community AI builds', icon: FolderKanban },
    { href: '/case-studies', label: 'Case Studies', subtitle: 'Learn from finished builds', icon: BookOpen },
    { href: '/tools', label: 'AI Tools', subtitle: '54 curated builder tools', icon: Wrench },
    { href: '/directory', label: 'Resources', subtitle: 'Verified public directory', icon: Globe2 },
    { href: '/mentorship', label: 'Mentorship', subtitle: 'Guided Muslim builder circles', icon: Compass },
    { href: '/activity', label: 'Live Activity', subtitle: 'Recent platform milestones', icon: Activity },
  ],
  default: [
    { href: '/dashboard', label: 'Dashboard', subtitle: 'Full platform overview', icon: LayoutDashboard },
    { href: '/org', label: 'Organization', subtitle: 'Organization / community centre', icon: Scale },
    { href: '/expert', label: 'Expert', subtitle: 'Matched needs & team view', icon: UsersRound },
    { href: '/community', label: 'Student', subtitle: 'Feed & volunteer roles', icon: HeartHandshake },
    { href: '/workshops', label: 'Workshops', subtitle: '16 free courses & local events', icon: GraduationCap },
    { href: '/projects', label: 'Needs & Projects', subtitle: 'Unified needs & projects', icon: FolderKanban },
    { href: '/requests', label: 'Requests', subtitle: 'Invites & offers inbox', icon: MessageCircle },
    { href: '/tracker', label: 'Tracker', subtitle: 'Private engagements & meetings', icon: ClipboardCheck },
    { href: '/experts', label: 'Experts', subtitle: 'Muslim professionals directory', icon: Lightbulb },
    { href: '/case-studies', label: 'Case Studies', subtitle: 'Published impact stories', icon: BookOpen },
    { href: '/tools', label: 'AI Tools', subtitle: '54 curated builder tools', icon: Wrench },
    { href: '/directory', label: 'Resources', subtitle: 'Verified public directory', icon: Globe2 },
    { href: '/activity', label: 'Live Activity', subtitle: 'Public milestone stream', icon: Activity },
  ],
};

const categories = [
  'Design & Technology',
  'Health & Medicine',
  'Business & Finance',
  'Education & Mentorship',
  'Legal & Advocacy',
  'Communications & Media',
  'Research & Impact',
  'Faith & Community',
  'Engineering & Operations',
];

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

function Button({ children, className = '', variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' | 'outline' }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

function Brand({ light = false }: { light?: boolean }) {
  return <Link href="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="AI for Islam home">
    <span className="brand-mark" aria-hidden="true"><img src="/brand/ai-for-islam-icon.png" alt="" /></span>
    <span className="brand-words"><b>AI for Islam</b><small>KNOWLEDGE · SERVICE · AI</small></span>
  </Link>;
}

function LoadingBlock({ label = 'Gathering the community…' }: { label?: string }) {
  return <div className="loading-block" role="status" aria-live="polite"><span className="skeleton-line w-28" /><span className="skeleton-line w-52" /><span className="sr-only">{label}</span></div>;
}

function QueryError({ retry }: { retry: () => void }) {
  return <div className="notice notice-error" role="alert"><CircleAlert size={18} /><span>We couldn’t load this just now.</span><button className="text-link" onClick={retry}>Try again</button></div>;
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><HandHeart size={24} /></span><h3>{title}</h3><p>{body}</p>{action}</div>;
}

function PublicHeader() {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { isSignedIn } = useUser();
  const profile = useMyProfile(Boolean(isSignedIn));
  const homeHref = profile.data?.landingPath || '/dashboard';

  return <header className="public-header wrap">
    <Brand />
    <nav aria-label="Main navigation" className={`public-nav ${menuOpen ? 'public-nav-open' : ''}`}>
      {topNavItems.map(item => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMenuOpen(false)}
          className={location === item.href || (item.href !== '/' && location.startsWith(`${item.href}/`)) ? 'public-nav-active' : ''}
        >
          {item.label}
        </Link>
      ))}
    </nav>
    <div className="public-actions">
      {isSignedIn ? (
        <>
          <NotificationsBell enabled={Boolean(isSignedIn)} />
          <Link href={homeHref} className="button button-primary">
            Workspace <ArrowRight size={15} />
          </Link>
        </>
      ) : (
        <>
          <Link href="/sign-in" className="text-link">Sign in</Link>
          <Link href="/sign-in#demo" className="button button-primary">Try the demo <ArrowRight size={15} /></Link>
        </>
      )}
      <button
        type="button"
        className="icon-button public-menu-toggle"
        aria-label="Toggle navigation"
        onClick={() => setMenuOpen(o => !o)}
      >
        {menuOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
    </div>
  </header>;
}

function PublicFooter() {
  return <footer className="public-footer">
    <div className="wrap footer-inner">
      <img className="footer-logo" src="/brand/ai-for-islam-lockup.png" alt="AI for Islam" />
      <div className="footer-center">
        <span>Every Muslim a builder. Serving the Ummah with AI.</span>
        <div className="footer-links">
          <Link href="/mission">Mission</Link>
          <Link href="/status">Status</Link>
          <Link href="/case-studies">Case Studies</Link>
          <Link href="/tools">AI Tools</Link>
          <Link href="/workshops">Workshops</Link>
          <Link href="/directory">Resources</Link>
        </div>
      </div>
      <a
        href={SITE_LINKS.website}
        target="_blank"
        rel="noopener noreferrer"
        className="footer-back-link"
      >
        Back to aiforislam.com <ArrowUpRight size={14} />
      </a>
    </div>
  </footer>;
}

function Landing() {
  const { isSignedIn } = useUser();
  const profile = useMyProfile(Boolean(isSignedIn));
  const status = useSystemStatus();
  const caseStudies = useCaseStudies();
  const feed = useFeedPosts();
  const workshops = useWorkshops();
  const tools = useAiTools({ limit: 8 });
  const counts = !status.isError ? status.data?.counts : undefined;
  const dashboardHref = profile.data?.landingPath || '/dashboard';

  const portalCards = [
    {
      role: 'Organization',
      subtitle: 'Community centres, masjids, nonprofits, and MSAs',
      benefits: [
        'Post a need with a short, structured brief',
        'See closest expert matches ranked by skills and location',
        'Invite experts and run multiple community projects in one workspace',
      ],
      cta: 'Get started as an organization',
      href: '/sign-up',
      secondaryCta: 'Try the demo',
      secondaryHref: '/sign-in#demo',
    },
    {
      role: 'Expert',
      subtitle: 'Engineers, lawyers, clinicians, educators, and designers',
      benefits: [
        'Find real community needs matched to your skills and city',
        'Accept invites, lead the project, and invite teammates',
        'Track meetings, milestones, and outcomes in one private tracker',
      ],
      cta: 'Join as an expert',
      href: '/sign-up',
      secondaryCta: 'Try the demo',
      secondaryHref: '/sign-in#demo',
    },
    {
      role: 'Student',
      subtitle: 'University MSAs, youth builders, and volunteers',
      benefits: [
        'Join the community builder feed and share what you are building',
        'Apply to hands-on volunteer roles on real community AI projects',
        'Learn from curated free AI courses and local workshops',
      ],
      cta: 'Join as a student',
      href: '/sign-up',
      secondaryCta: 'Explore community',
      secondaryHref: '/community',
    },
  ];

  const howSteps = [
    {
      n: '01',
      title: 'Post a short brief',
      body: 'Organizations describe the real community need, required skills, and preferred meeting format.',
    },
    {
      n: '02',
      title: 'Closest expert matches',
      body: 'Transparent ranking surfaces Muslim professionals by direct skill overlap, profession, and city.',
    },
    {
      n: '03',
      title: 'Meet online or in person',
      body: 'Propose and confirm sessions, bring in fellow experts, and open volunteer roles for students.',
    },
    {
      n: '04',
      title: 'Track to a published case study',
      body: 'Log progress privately in Tracker, then publish a reusable case study so other communities benefit.',
    },
  ];

  const freeCourses = (workshops.data ?? []).filter((w) => !w.isDemo && w.selfPaced).slice(0, 4);
  const feedPreview = (feed.data ?? []).slice(0, 3);
  const workshopPeek = (workshops.data ?? []).slice(0, 3);
  const featuredCases = (caseStudies.data ?? []).slice(0, 2);

  return <main className="landing">
    <PublicHeader />

    {/* 1. Hero */}
    <section className="hero wrap landing-hero">
      <motion.div
        className="hero-copy"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: editorialEase }}
      >
        <div className="eyebrow">AI for Islam · Knowledge · Skills · Service</div>
        <h1>Muslims who build with AI.</h1>
        <p className="hero-lede">
          From consumers to builders, serving the Ummah. Connect community organizations with matched Muslim experts, student volunteers, and practical AI resources.
        </p>
        <div className="hero-actions">
          <Link href="/sign-up" className="button button-primary button-large">
            Get started <ArrowRight size={17} />
          </Link>
          {isSignedIn ? (
            <Link href={dashboardHref} className="button button-outline button-large">
              Go to your dashboard
            </Link>
          ) : (
            <Link href="/sign-in#demo" className="button button-outline button-large">
              Try the demo
            </Link>
          )}
        </div>
        <p className="hero-trust">
          Empowering Muslim organizations, professionals, scholars, and students to ship ethical AI tools for real community needs.
        </p>
      </motion.div>

      <div className="landing-hero-media">
        <EditorialImageCard
          src="/images/builders-studio.jpg"
          alt="Muslim engineers, designers, and community leaders collaborating on ethical AI projects"
          eyebrow="Ummah Builders Network"
          caption="Organizations, matched Muslim experts, and student builders working together from brief to published case study."
          aspect="16 / 11"
        />
      </div>
    </section>

    {/* 2. Who it's for: 3 portal cards */}
    <section className="featured-band wrap" aria-labelledby="who-heading">
      <div className="section-intro">
        <span className="eyebrow">Who it&apos;s for</span>
        <h2 id="who-heading">Three portals, one shared mission.</h2>
        <p>Every role has a focused workspace designed for how Muslim organizations, professionals, and students actually collaborate.</p>
      </div>
      <div className="landing-three-grid">
        {portalCards.map((card) => (
          <article className="panel landing-portal-card" key={card.role}>
            <span className="category-label">{card.role}</span>
            <h3>{card.role}</h3>
            <p className="landing-portal-sub">{card.subtitle}</p>
            <ul className="landing-benefit-list">
              {card.benefits.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="landing-portal-actions">
              <Link href={card.href} className="button button-primary button-compact">
                {card.cta} <ArrowRight size={14} />
              </Link>
              <Link href={card.secondaryHref} className="text-link" style={{ fontSize: 13 }}>
                {card.secondaryCta}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>

    {/* 3. How it works: 4 numbered steps */}
    <section className="how-section wrap" id="how-it-works" aria-labelledby="how-heading">
      <div className="section-intro">
        <span className="eyebrow">How it works</span>
        <h2 id="how-heading">From a short brief to a published case study.</h2>
        <p>Four clear steps keep every project accountable from first match to measurable community impact.</p>
      </div>
      <div className="how-four-grid">
        {howSteps.map((step) => (
          <article className="panel how-four-card" key={step.n}>
            <span className="how-step-num">{step.n}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </article>
        ))}
      </div>
    </section>

    {/* 4. Live proof: Real counts from /api/status (hidden if API fails) */}
    {counts && (
      <section className="impact-strip" id="impact" aria-labelledby="live-stats-heading">
        <div className="wrap">
          <div className="impact-strip-inner">
            <div>
              <span className="eyebrow">Live platform counts</span>
              <h2 id="live-stats-heading">Real numbers, straight from the database.</h2>
              <p className="impact-subtitle">Live counts pulled directly from /api/status across registered experts, active needs and projects, verified directory links, and curated AI tools.</p>
            </div>
            <div className="impact-metrics landing-metrics-four">
              <Metric value={counts.experts} label="experts" />
              <Metric value={counts.projects + counts.problems} label="needs & projects" />
              <Metric value={counts.directoryVerified} label="verified directory links" />
              <Metric value={counts.tools} label="curated AI tools" />
            </div>
          </div>
        </div>
      </section>
    )}

    {/* 4b. Featured Case Studies from /api/case-studies */}
    {featuredCases.length > 0 && (
      <section className="featured-band wrap" aria-labelledby="featured-cases-heading">
        <div className="section-header-inline">
          <div>
            <span className="eyebrow">Published outcomes</span>
            <h2 id="featured-cases-heading">Featured case studies.</h2>
          </div>
          <Link href="/case-studies" className="text-link">
            Browse all case studies <ArrowRight size={15} />
          </Link>
        </div>
        <div className="landing-two-grid">
          {featuredCases.map((cs) => (
            <article className="panel landing-case-card" key={cs.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="category-label">{cs.projectCategory}</span>
                {cs.isDemo && <span className="demo-pill">Demo data</span>}
              </div>
              <h3 style={{ marginTop: 10 }}>{cs.projectTitle}</h3>
              <p className="landing-muted">{cs.problem}</p>
              <div className="landing-case-outcome">
                <span className="overline overline-cyan">Community impact</span>
                <p>{cs.communityImpact}</p>
              </div>
              <Link href={`/case-studies/${cs.projectId}`} className="card-action">
                Read full case study <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </div>
      </section>
    )}

    {/* 4c. Community Feed & Workshops Peek */}
    {(feedPreview.length > 0 || workshopPeek.length > 0) && (
      <section className="featured-band wrap" aria-labelledby="community-peek-heading">
        <div className="section-intro">
          <span className="eyebrow">Active community</span>
          <h2 id="community-peek-heading">Inside the builder feed and workshops.</h2>
          <p>See what Muslim builders are sharing right now and explore upcoming sessions.</p>
        </div>
        <div className="landing-two-grid">
          {feedPreview.length > 0 && (
            <div className="panel landing-peek-panel">
              <div className="panel-heading" style={{ marginBottom: 14 }}>
                <h3>Latest from the community feed</h3>
                <Link href="/community" className="text-link" style={{ fontSize: 13 }}>
                  Open feed <ArrowRight size={13} />
                </Link>
              </div>
              <div className="landing-peek-list">
                {feedPreview.map((post) => (
                  <div className="landing-peek-row" key={post.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <b>{post.authorName}</b>
                      <span className="category-label" style={{ fontSize: 10.5 }}>{post.authorRole}</span>
                      {post.isDemo && <span className="demo-pill">Demo</span>}
                    </div>
                    <p>{post.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {workshopPeek.length > 0 && (
            <div className="panel landing-peek-panel">
              <div className="panel-heading" style={{ marginBottom: 14 }}>
                <h3>Workshops &amp; events</h3>
                <Link href="/workshops" className="text-link" style={{ fontSize: 13 }}>
                  All workshops <ArrowRight size={13} />
                </Link>
              </div>
              <div className="landing-peek-list">
                {workshopPeek.map((w) => (
                  <div className="landing-peek-row" key={w.id}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <b>{w.title}</b>
                      {w.isDemo ? (
                        <span className="demo-pill">Demo event</span>
                      ) : (
                        <span className="category-label" style={{ fontSize: 10.5 }}>Free · Self-paced</span>
                      )}
                    </div>
                    <small className="landing-muted">{w.provider}{w.city ? ` · ${w.city}` : ' · Online'}</small>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    )}

    {/* 5a. AI Tools Teaser */}
    <section className="featured-band wrap" id="tools" aria-labelledby="tools-strip-heading">
      <div className="section-header-inline">
        <div>
          <span className="eyebrow">AI Builder Stack</span>
          <h2 id="tools-strip-heading">Best AI tools for builders: curated and regularly updated</h2>
          <p className="landing-muted" style={{ marginTop: 6 }}>
            {tools.data?.total ? `${tools.data.total} verified tools` : 'Curated tools'} · Last updated Dec 13, 2026
          </p>
        </div>
        <Link href="/tools" className="button button-outline button-compact">
          Explore all {tools.data?.total ?? ''} tools <ArrowRight size={14} />
        </Link>
      </div>
      <div className="landing-tools-logo-grid">
        {(tools.data?.tools ?? []).slice(0, 8).map((tool) => (
          <Link href="/tools" className="panel landing-tool-tile" key={tool.id}>
            <ToolLogo name={tool.name} logoSlug={tool.logoSlug} />
            <div>
              <b>{tool.name}</b>
              <small>{tool.category}</small>
            </div>
          </Link>
        ))}
      </div>
    </section>

    {/* 5b. Free AI Courses Teaser */}
    {freeCourses.length > 0 && (
      <section className="featured-band wrap" aria-labelledby="workshops-teaser-heading">
        <div className="section-header-inline">
          <div>
            <span className="eyebrow">Free AI Learning</span>
            <h2 id="workshops-teaser-heading">Start learning with verified free AI courses.</h2>
          </div>
          <Link href="/workshops" className="text-link">
            See all free courses &amp; workshops <ArrowRight size={15} />
          </Link>
        </div>
        <div className="how-four-grid">
          {freeCourses.map((course) => (
            <article className="panel how-four-card" key={course.id}>
              <span className="category-label">Free · Online</span>
              <h3 style={{ marginTop: 10 }}>{course.title}</h3>
              <small style={{ color: '#7FEFF2', display: 'block', marginBottom: 6 }}>{course.provider}</small>
              <p>{course.description}</p>
              <a
                href={course.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
                style={{ fontSize: 13, marginTop: 'auto', paddingTop: 10, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                Open course <ArrowUpRight size={13} />
              </a>
            </article>
          ))}
        </div>
      </section>
    )}

    {/* Interactive Try the Demo Panel (3 buttons + judges bar intact) */}
    <section className="demo-band" id="demo-access" aria-labelledby="try-demo-heading">
      <div className="wrap">
        <div className="section-intro" style={{ marginBottom: 28 }}>
          <span className="eyebrow">Interactive Proof of Concept</span>
          <h2 id="try-demo-heading">Try the live demo accounts.</h2>
          <p>Sign in with one click as an Organization, Expert, or Student to test matching, invites, meetings, and volunteer roles.</p>
        </div>
        <DemoPersonaPanel />
      </div>
    </section>

    {/* Scripture Anchor (untouched scripture text) */}
    <section className="roadmap-teaser wrap">
      <ScrollReveal>
        <div className="roadmap-mark">
          <img src="/brand/ai-for-islam-icon.png" alt="" className="roadmap-mark-icon" />
          <span>KHILAFAH<br />ON THIS EARTH</span>
        </div>
      </ScrollReveal>
      <ScrollReveal delay={0.08}>
        <div>
          <span className="eyebrow">Grounded in Islamic values</span>
          <h2>Plant the sapling. <em>Build what endures.</em></h2>
          <p>Our mission is to empower Muslims to build with AI in service of the Ummah—guided by knowledge, stewardship, cooperation, excellence, and justice.</p>
          <ArabicVerseCard
            compact
            arabic={SCRIPTURE.q4_135.arabic}
            translation={SCRIPTURE.q4_135.translation}
            source={SCRIPTURE.q4_135.reference}
          />
          <div style={{ marginTop: 14 }}>
            <ArabicVerseCard
              compact
              arabic={SCRIPTURE.h_adab_479.arabic}
              translation={SCRIPTURE.h_adab_479.translation}
              source={SCRIPTURE.h_adab_479.reference}
            />
          </div>
        </div>
      </ScrollReveal>
    </section>

    {/* 6. Closing CTA Band */}
    <section className="connect-band wrap" aria-labelledby="final-cta-heading">
      <div className="connect-panel">
        <div>
          <span className="eyebrow">Get involved</span>
          <h2 id="final-cta-heading">Start building with your community.</h2>
          <p>Create an account for your organization, expert profile, or student workspace—or explore the live demo first.</p>
        </div>
        <div className="hero-actions" style={{ margin: 0 }}>
          <Link href="/sign-up" className="button button-primary button-large">
            Get started <ArrowRight size={16} />
          </Link>
          <Link href={isSignedIn ? dashboardHref : '/sign-in#demo'} className="button button-outline button-large">
            {isSignedIn ? 'Go to your dashboard' : 'Try the demo'}
          </Link>
        </div>
      </div>
    </section>

    <PublicFooter />
  </main>;
}

function Metric({ value, label }: { value: number; label: string }) {
  return <div className="metric"><strong><AnimatedCounter value={value} /></strong><span>{label}</span></div>;
}

function Protected({ children, allowOnboarding = false }: { children: ReactNode; allowOnboarding?: boolean }) {
  const { isSignedIn, isLoaded } = useUser();
  const [location] = useLocation();
  const profile = useMyProfile(Boolean(isSignedIn));
  if (!isLoaded) return <div className="auth-loading"><LoadingBlock label="Checking your session" /></div>;
  if (!isSignedIn) return <Redirect to="/sign-in#demo" />;
  if (!allowOnboarding && location !== '/onboarding' && profile.data?.needsOnboarding) {
    return <Redirect to="/onboarding" />;
  }
  return <AppShell>{children}</AppShell>;
}

function PublicOrAuthedPage({ children }: { children: ReactNode }) {
  const { isSignedIn, isLoaded } = useUser();
  if (!isLoaded) return <div className="auth-loading"><LoadingBlock label="Loading…" /></div>;
  if (isSignedIn) return <AppShell>{children}</AppShell>;
  return <div className="landing">
    <PublicHeader />
    <div className="wrap public-roadmap-wrap"><PageTransition>{children}</PageTransition></div>
    <PublicFooter />
  </div>;
}

function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { signOut } = useClerk();
  const [location, setLocation] = useLocation();
  const session = useGetCommunitySession();
  const profile = useMyProfile(true);
  const offers = useHelpOffers(true);
  const pendingCount = offers.data?.pendingIncomingCount ?? 0;
  const name = session.data?.name || 'Community member';
  const isDemo = Boolean(session.data?.isDemo);
  const roleKey =
    profile.data?.isJudge
      ? 'default'
      : profile.data?.role && SIDEBAR_BY_ROLE[profile.data.role]
        ? profile.data.role
        : 'default';
  const sidebarNavItems = SIDEBAR_BY_ROLE[roleKey];
  const sidebarRoleLabel =
    profile.data?.isJudge
      ? 'FULL ACCESS · JUDGE'
      : profile.data?.role === 'organization'
        ? 'ORGANIZATION'
        : profile.data?.role === 'expert'
          ? 'EXPERT'
          : profile.data?.role === 'student'
            ? 'STUDENT'
            : 'PLATFORM';

  const handleSwitchDemo = async () => {
    await signOut({ redirectUrl: undefined });
    setLocation('/sign-in#demo');
  };

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Brand light /><button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
      <div className="sidebar-label">{sidebarRoleLabel}</div>
      <nav className="sidebar-nav" aria-label="Workspace">
        {sidebarNavItems.map(item => {
          const isActive =
            location === item.href ||
            (item.href === '/projects' && location.startsWith('/projects/')) ||
            (location === '/impact' && item.href === '/dashboard');
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.subtitle}
              onClick={() => setMobileOpen(false)}
              className={`sidebar-link ${isActive ? 'sidebar-active' : ''}`}
            >
              <item.icon size={17} strokeWidth={1.8} />
              <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                <span>{item.label}</span>
                <small style={{ fontSize: 10.5, color: '#9FB0D0', fontWeight: 400 }}>{item.subtitle}</small>
              </span>
              {item.href === '/requests' && pendingCount > 0 && (
                <span className="sidebar-count-badge" aria-label={`${pendingCount} pending requests`}>
                  {pendingCount}
                </span>
              )}
              {isActive && <span className="nav-marker" />}
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-invite">
          <b>Offer your skills</b>
          <span>Open any project and send a structured offer to join the team.</span>
          <Link href="/projects" className="invite-link" onClick={() => setMobileOpen(false)}>
            Browse Projects <ArrowRight size={14} />
          </Link>
        </div>
        {isDemo && (
          <button
            type="button"
            className="button button-outline button-compact"
            style={{ width: '100%', marginBottom: 10 }}
            onClick={handleSwitchDemo}
          >
            <RefreshCw size={13} /> Switch demo account
          </button>
        )}
        <div className="member-row">
          <span className="member-avatar">{name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span>
          <span className="member-info">
            <span className="demo-persona-name-row">
              <b>{name}</b>
              {isDemo && <span className="demo-pill">DEMO</span>}
            </span>
            <small>{session.data?.email}</small>
          </span>
          <button className="icon-button signout-button" aria-label="Sign out" title="Sign out" onClick={() => signOut({ redirectUrl: basePath || '/' })}><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
    {mobileOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
    <div className="app-main">
      <header className="app-topbar">
        <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
        <div className="breadcrumb">
          <Link href="/" className="text-link">AI for Islam</Link>
          <ArrowRight size={13} />
          <b>
            {location.startsWith('/projects/')
              ? 'Project Detail'
              : sidebarNavItems.find(item => item.href === location)?.label || (location === '/impact' ? 'Dashboard' : 'Workspace')}
          </b>
        </div>
        <div className="topbar-right">
          {isDemo && (
            <button type="button" className="button button-outline button-compact" onClick={handleSwitchDemo}>
              <RefreshCw size={13} /> Switch demo
            </button>
          )}
          <NotificationsBell enabled />
          <span className="topbar-avatar" title={name}>{name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span>
        </div>
      </header>
      <PageTransition key={location} className="workspace-content">{children}</PageTransition>
    </div>
  </div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function DashboardPage() {
  const { isSignedIn } = useUser();
  const overview = usePlatformOverview();
  const experts = useListExperts();
  const needs = useListNeeds();
  const problems = useProblems();
  const projects = useProjects();
  const helpOffers = useHelpOffers(Boolean(isSignedIn));
  const upcomingMeetings = useUpcomingMeetings(Boolean(isSignedIn));
  const pendingIncoming = helpOffers.data?.pendingIncomingCount ?? 0;

  const skillsByField = (() => {
    const counts = new Map<string, number>();
    for (const exp of experts.data ?? []) {
      counts.set(exp.category, (counts.get(exp.category) ?? 0) + 1);
    }
    const entries = [...counts.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
    return entries.length > 0 ? entries : (overview.data?.categories ?? []);
  })();

  return <div>
    <PageHeading eyebrow="Impact Dashboard" title="Service & impact in numbers." description="Real-time metrics across problems solved, active Muslim AI projects, help offers accepted, and mentorship circles." action={<div className="hero-actions" style={{ margin: 0 }}><Link href="/projects" className="button button-primary"><FolderKanban size={16} /> Explore projects</Link><Link href="/requests" className="button button-outline">Requests{pendingIncoming > 0 ? ` (${pendingIncoming})` : ''}</Link></div>} />

    {pendingIncoming > 0 && (
      <div className="panel pending-requests-banner" style={{ marginBottom: 24 }}>
        <div>
          <span className="overline overline-cyan">Action needed</span>
          <h3 style={{ marginTop: 4 }}>You have {pendingIncoming} pending help {pendingIncoming === 1 ? 'offer' : 'offers'} waiting for review</h3>
          <p style={{ margin: '4px 0 0', color: '#9FB0D0', fontSize: 14 }}>Review helper skills and messages, then accept to add them straight to your project team.</p>
        </div>
        <Link href="/requests" className="button button-primary">Review requests <ArrowRight size={15} /></Link>
      </div>
    )}

    {isSignedIn && (upcomingMeetings.data ?? []).length > 0 && (
      <section className="panel" style={{ padding: 22, marginBottom: 24 }}>
        <div className="panel-heading" style={{ marginBottom: 14 }}>
          <div>
            <span className="overline overline-cyan">Confirmed Sessions</span>
            <h2>Upcoming meetings</h2>
          </div>
          <Link href="/tracker" className="subtle-link">Open Tracker <ArrowRight size={14} /></Link>
        </div>
        <div className="upcoming-meetings-grid">
          {(upcomingMeetings.data ?? []).map((m) => {
            let formatted = new Date(m.startsAt).toLocaleString();
            try {
              formatted = new Intl.DateTimeFormat('en-US', {
                timeZone: m.timezone || 'America/Toronto',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                timeZoneName: 'short',
              }).format(new Date(m.startsAt));
            } catch {
              // fallback
            }
            return (
              <div className="upcoming-meeting-card" key={m.id}>
                <div className="tracker-entry-head">
                  <span className="tracker-entry-type">
                    {m.meetingType === 'online' ? <Video size={14} /> : <MapPin size={14} />}
                    <b>{m.meetingType === 'online' ? 'Online' : 'In person'}</b>
                  </span>
                  <span className="status-pill status-in_progress">
                    <CalendarCheck2 size={11} /> Confirmed
                  </span>
                </div>
                <Link href={m.targetLink} className="project-title-link" style={{ fontWeight: 600, display: 'block', marginTop: 6 }}>
                  {m.targetTitle}
                </Link>
                <small style={{ color: '#9FB0D0', display: 'block', marginTop: 4 }}>
                  {formatted} · with {m.counterpartyName}
                </small>
                {m.meetingType === 'online' && m.meetingLink && (
                  <a
                    href={m.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                    style={{ fontSize: 13, marginTop: 6, display: 'inline-flex', gap: 5, alignItems: 'center' }}
                  >
                    Join meeting link <ExternalLink size={12} />
                  </a>
                )}
                {m.meetingType === 'in_person' && m.place && (
                  <small style={{ color: '#7FEFF2', display: 'block', marginTop: 6 }}>
                    {m.place}{m.city ? ` · ${m.city}` : ''}
                  </small>
                )}
              </div>
            );
          })}
        </div>
      </section>
    )}

    {overview.isLoading ? <LoadingBlock /> : overview.isError ? <QueryError retry={() => overview.refetch()} /> : <div className="stats-grid stats-grid-six">
      <StatCard label="Problems solved" value={overview.data?.problemsSolved ?? 0} note={`${overview.data?.problemsInProgress ?? 0} in progress · ${overview.data?.problemsTotal ?? 0} total`} icon={<Scale />} />
      <StatCard label="Active projects" value={overview.data?.activeProjects ?? 0} note="Muslim AI & civic teams" icon={<FolderKanban />} />
      <StatCard label="Mentorship matches" value={overview.data?.mentorshipMatches ?? 0} note={`${overview.data?.mentorshipCircles ?? 6} active circles`} icon={<GraduationCap />} />
      <StatCard label="Experts joined" value={overview.data?.expertsJoined ?? 0} note="verified professionals" icon={<UsersRound />} />
      <StatCard label="Hours pledged" value={overview.data?.hoursPledged ?? 0} suffix="hrs" note="Ramadan skills sadaqah" icon={<Clock3 />} />
      <StatCard label="Hours given" value={overview.data?.hoursGiven ?? 0} suffix="hrs" note="verified work delivered" icon={<HandHeart />} />
    </div>}

    <div className="dashboard-columns">
      <section className="panel category-panel">
        <div className="panel-heading">
          <div><span className="overline">Where the Ummah shows up</span><h2>Challenges by discipline</h2></div>
          <span className="live-indicator"><i /> Live</span>
        </div>
        <ImpactCategoryChart categories={overview.data?.categories ?? []} />
        <Link href="/problems" className="text-link category-cta">Explore Problems Board <ArrowRight size={15} /></Link>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div><span className="overline">Expert distribution</span><h2>Skills by field</h2></div>
          <span className="live-indicator"><i /> {experts.data?.length ?? 0} experts</span>
        </div>
        <SkillsByFieldChart data={skillsByField} />
      </section>
    </div>

    <div className="dashboard-columns" style={{ marginTop: 24 }}>
      <section className="panel">
        <div className="panel-heading">
          <div><span className="overline">Community pulse</span><h2>Live activity feed</h2></div>
          <span className="live-indicator"><i /> Active</span>
        </div>
        <LiveActivityFeed experts={experts.data ?? []} needs={needs.data ?? []} limit={6} />
      </section>

      <section className="panel">
        <div className="panel-heading"><div><span className="overline">Problems Board</span><h2>Urgent community problems</h2></div><Link href="/problems" className="subtle-link">All problems <ArrowRight size={14} /></Link></div>
        <div className="mini-list">
          {(problems.data ?? []).slice(0, 4).map(p => (
            <Link href="/problems" className="mini-row" key={p.id}>
              <span className="mini-category">{p.category.slice(0, 1)}</span>
              <span className="mini-main"><b>{p.title}</b><small>{p.organization} · {p.solvers.length} solvers</small></span>
              <span className={`status-pill status-${p.status === 'solved' ? 'completed' : p.status}`}>{p.status.replace('_', ' ')}</span>
              <ArrowUpRight size={15} className="row-arrow" />
            </Link>
          ))}
        </div>
      </section>
    </div>

    <div style={{ marginTop: 24 }}>
      <section className="panel">
        <div className="panel-heading"><div><span className="overline">Projects Showcase</span><h2>Top Muslim AI projects</h2></div><Link href="/projects" className="subtle-link">All projects <ArrowRight size={14} /></Link></div>
        <div className="mini-list">
          {(projects.data ?? []).slice(0, 4).map(proj => (
            <Link href={`/projects/${proj.id}`} className="mini-row" key={proj.id}>
              <span className="mini-category">{proj.progress}%</span>
              <span className="mini-main"><b>{proj.title}</b><small>{proj.teamName} · Needs: {proj.needs[0]}</small></span>
              <span className="status-pill status-in_progress">{proj.followersCount} following</span>
              <ArrowUpRight size={15} className="row-arrow" />
            </Link>
          ))}
        </div>
      </section>
    </div>

    <ArabicVerseCard
      compact
      arabic={SCRIPTURE.q5_8.arabic}
      translation={SCRIPTURE.q5_8.translation}
      source={SCRIPTURE.q5_8.reference}
    />
  </div>;
}

function StatCard({ label, value, suffix, note, icon }: { label: string; value: number; suffix?: string; note: string; icon: ReactNode }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong><AnimatedCounter value={value} suffix={suffix} /></strong><span className="stat-note">{note}</span><span className="stat-decoration" /></article>;
}

function NeedsPage() {
  const list = useListNeeds();
  const create = useCreateNeed();
  const structure = useStructureNeed();
  const client = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('All needs');
  const [query, setQuery] = useState('');
  const [description, setDescription] = useState('');
  const [brief, setBrief] = useState<NeedBrief | null>(null);
  const [org, setOrg] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Design & Technology');
  const [skills, setSkills] = useState('');
  const [urgency, setUrgency] = useState<'urgent' | 'soon' | 'flexible'>('soon');
  const [hours, setHours] = useState('4');
  const [firstStep, setFirstStep] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const needMatches = useGetNeedMatches(selectedId ?? 0, { query: { enabled: selectedId !== null, queryKey: getGetNeedMatchesQueryKey(selectedId ?? 0) } });
  const invite = useInviteExpert();

  const applyBrief = (data: NeedBrief) => {
    setBrief(data);
    setTitle(data.title);
    setCategory(categories.includes(data.category) ? data.category : 'Design & Technology');
    setSkills(data.skillsRequired.join(', '));
    setUrgency(data.urgency);
    setHours(String(data.estimatedHours));
    setFirstStep(data.firstStep);
  };

  const onCreate = (event: FormEvent) => {
    event.preventDefault();
    const data: NeedInput = {
      organization: org.trim(),
      description: description.trim(),
      title: title.trim(),
      category,
      skillsRequired: skills.split(',').map(s => s.trim()).filter(Boolean),
      urgency,
      estimatedHours: Number(hours),
      firstStep: firstStep.trim(),
    };
    create.mutate({ data }, {
      onSuccess: (created) => {
        client.invalidateQueries({ queryKey: getListNeedsQueryKey() });
        client.invalidateQueries({ queryKey: getGetCommunityImpactQueryKey() });
        setShowForm(false);
        setDescription('');
        setOrg('');
        setTitle('');
        setSkills('');
        setFirstStep('');
        setBrief(null);
        if (created?.id) setSelectedId(created.id);
      },
    });
  };

  const filtered = (list.data ?? []).filter(need => {
    const statusMatch = filter === 'All needs' || need.status.replace('_', ' ') === filter.toLowerCase();
    return statusMatch && `${need.title} ${need.organization} ${need.category} ${need.skillsRequired.join(' ')}`.toLowerCase().includes(query.toLowerCase());
  });

  return <div>
    <PageHeading eyebrow="Ramadan Skills Sadaqah" title="Community needs" description="Describe a need in plain words. AI turns it into a structured brief and ranks the best-fit Muslim experts." action={<Button variant="primary" onClick={() => setShowForm(true)}><Plus size={16} /> Post a need</Button>} />
    <div className="toolbar"><label className="search-field"><Search size={17} /><input aria-label="Search community needs" placeholder="Search needs, skills, organisations…" value={query} onChange={e => setQuery(e.target.value)} /></label><div className="filter-pills">{['All needs', 'Open', 'Matched', 'In progress', 'Completed'].map(item => <button key={item} className={`filter-pill ${filter === item ? 'filter-selected' : ''}`} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
    {list.isLoading ? <LoadingBlock /> : list.isError ? <QueryError retry={() => list.refetch()} /> : filtered.length ? <div className="need-grid">{filtered.map(need => <article className="need-card" key={need.id}><div className="need-card-top"><span className="category-label">{need.category}</span><span className={`urgency urgency-${need.urgency}`}>{need.urgency}</span></div><h2>{need.title}</h2><p className="need-org">{need.organization} <span>·</span> posted by {need.requesterName}</p><p className="need-description">{need.description}</p><div className="skill-tags">{need.skillsRequired.map(skill => <span key={skill}>{skill}</span>)}</div><div className="need-card-bottom"><span><Clock3 size={14} /> About {need.estimatedHours} hours</span><span className={`status-pill status-${need.status}`}>{need.status.replace('_', ' ')}</span></div><button className="card-action" onClick={() => setSelectedId(need.id)}>View AI expert matches <ArrowRight size={15} /></button></article>)}</div> : <EmptyState title={query || filter !== 'All needs' ? 'No needs found' : 'The first need starts here'} body={query || filter !== 'All needs' ? 'Try another search or clear your filters.' : 'Share a challenge your community is facing.'} action={<Button variant="primary" onClick={() => setShowForm(true)}><Plus size={15} /> Post a need</Button>} />}

    {showForm && <Modal title="Share a community need" eyebrow="AI brief & matching engine" onClose={() => setShowForm(false)}>
      <form className="form-stack" onSubmit={onCreate}>
        <label className="form-label">Organisation or person<input required minLength={2} className="field" placeholder="Masjid, Islamic school, charity, or student" value={org} onChange={e => setOrg(e.target.value)} /></label>
        <label className="form-label">Describe what’s needed in plain words<textarea required minLength={10} rows={4} className="field" placeholder="e.g. Our masjid needs a mobile-friendly donation page before the last 10 nights…" value={description} onChange={e => setDescription(e.target.value)} /></label>
        <div className="ai-structure">
          <div><WandSparkles size={17} /><span><b>Let AI structure your brief</b><small>Extracts title, skills, urgency, hours, and a suggested first step.</small></span></div>
          <Button type="button" variant="primary" disabled={structure.isPending || description.trim().length < 10} onClick={() => structure.mutate({ data: { description: description.trim() } }, { onSuccess: applyBrief })}>
            {structure.isPending ? <LoaderCircle className="spin" size={15} /> : <Sparkles size={15} />} Structure with AI
          </Button>
        </div>
        <AiBriefSequence isPending={structure.isPending} brief={brief} />
        {structure.isError && <div className="form-error" role="alert">We couldn’t structure this just now. You can fill in the details below.</div>}
        <div className="form-grid"><label className="form-label">Need title<input required className="field" value={title} onChange={e => setTitle(e.target.value)} placeholder="A clear, short title" /></label><label className="form-label">Category<select className="field" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label></div>
        <label className="form-label">Skills that could help<input required className="field" placeholder="e.g. web design, copywriting" value={skills} onChange={e => setSkills(e.target.value)} /></label>
        <div className="form-grid"><label className="form-label">Urgency<select className="field" value={urgency} onChange={e => setUrgency(e.target.value as typeof urgency)}><option value="urgent">Urgent</option><option value="soon">Soon</option><option value="flexible">Flexible</option></select></label><label className="form-label">Estimated hours<input type="number" min="1" required className="field" value={hours} onChange={e => setHours(e.target.value)} /></label></div>
        <label className="form-label">Suggested first step<input required className="field" value={firstStep} onChange={e => setFirstStep(e.target.value)} placeholder="What could an expert do first?" /></label>
        {create.isError && <div className="form-error" role="alert">Your need couldn’t be posted. Please try again.</div>}
        <div className="modal-actions"><Button type="button" variant="quiet" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" variant="primary" disabled={create.isPending}>{create.isPending ? <LoaderCircle className="spin" size={16} /> : <Send size={15} />} Post & find matches</Button></div>
      </form>
    </Modal>}

    {selectedId !== null && <Modal title="AI-ranked expert matches" eyebrow="Matched by skills, context & availability" onClose={() => setSelectedId(null)}>
      <div className="match-list">
        {needMatches.isLoading ? (
          <div className="ai-live-sequence" role="status" aria-live="polite"><div className="ai-live-header"><span className="ai-pulse-dot" /><b>Ranking best-fit Muslim experts…</b><span className="ai-live-tag">AI MATCHING</span></div><LoadingBlock label="Finding aligned skills" /></div>
        ) : needMatches.isError ? <QueryError retry={() => needMatches.refetch()} /> : needMatches.data?.length ? needMatches.data.map((match, idx) => (
          <RankedMatchCard key={match.id} match={match} index={idx} isPending={invite.isPending} onInvite={() => invite.mutate({ id: match.id }, { onSuccess: () => { client.invalidateQueries({ queryKey: getGetNeedMatchesQueryKey(selectedId) }); client.invalidateQueries({ queryKey: getGetCommunityInboxQueryKey() }); } })} />
        )) : <EmptyState title="Good matches are on their way" body="This need may not have matching profiles yet." />}
      </div>
    </Modal>}
  </div>;
}

function Modal({ title, eyebrow, children, onClose }: { title: string; eyebrow: string; children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <div className="modal-scrim" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <motion.section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.28, ease: editorialEase }}>
      <div className="modal-heading"><div><span className="eyebrow">{eyebrow}</span><h2 id="modal-title">{title}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></div>
      {children}
    </motion.section>
  </div>;
}

function ExpertsPage() {
  const { isSignedIn } = useUser();
  const list = useListExperts();
  const session = useGetCommunitySession();
  const save = useSaveExpertProfile();
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [profession, setProfession] = useState('');
  const [skills, setSkills] = useState('');
  const [languages, setLanguages] = useState('English');
  const [location, setLocation] = useState('');
  const [timezone, setTimezone] = useState('');
  const [availability, setAvailability] = useState('');
  const [pledgedHours, setPledgedHours] = useState('4');
  const [bio, setBio] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const currentExpert = list.data?.find(expert => expert.id === session.data?.expertId);
  const beginEdit = () => { setName(currentExpert?.name || session.data?.name || ''); setProfession(currentExpert?.profession || ''); setSkills(currentExpert?.skills.join(', ') || ''); setLanguages(currentExpert?.languages.join(', ') || 'English'); setLocation(currentExpert?.location || ''); setTimezone(currentExpert?.timezone || ''); setAvailability(currentExpert?.availability || ''); setPledgedHours(String(currentExpert?.pledgedHours || 4)); setBio(currentExpert?.bio || ''); setLinkedinUrl(currentExpert?.linkedinUrl || ''); setWebsiteUrl(currentExpert?.websiteUrl || ''); setContactEmail(currentExpert?.contactEmail || ''); setEditing(true); };
  const submit = (event: FormEvent) => { event.preventDefault(); const data: ExpertInput = { name, profession, skills: skills.split(',').map(v => v.trim()).filter(Boolean), languages: languages.split(',').map(v => v.trim()).filter(Boolean), location, timezone, availability, pledgedHours: Number(pledgedHours), bio, linkedinUrl: linkedinUrl.trim() || null, websiteUrl: websiteUrl.trim() || null, contactEmail: contactEmail.trim() || null }; save.mutate({ data }, { onSuccess: () => { client.invalidateQueries({ queryKey: getListExpertsQueryKey() }); client.invalidateQueries({ queryKey: getGetCommunitySessionQueryKey() }); client.invalidateQueries({ queryKey: getGetCommunityImpactQueryKey() }); setEditing(false); } }); };
  const experts = (list.data ?? []).filter(expert => `${expert.name} ${expert.profession} ${expert.skills.join(' ')} ${expert.category} ${expert.location}`.toLowerCase().includes(search.toLowerCase()));
  return <div>
    <PageHeading eyebrow="Knowledge in service" title="Expert Directory" description="Meet the Muslim professionals, scholars, doctors, lawyers, and engineers pledging their time as sadaqah." action={isSignedIn ? <Button variant="primary" onClick={beginEdit}><Plus size={16} />{currentExpert ? 'Edit your profile' : 'Offer your skills'}</Button> : <Link href="/sign-in#demo" className="button button-primary"><Plus size={16} /> Sign in to join directory</Link>} />
    <div className="directory-callout"><span className="callout-star">۞</span><div><b>Your expertise is an amanah.</b><span>Create a profile so AI can connect you with community problems, projects, and youth mentees.</span></div>{isSignedIn ? <Button variant="primary" onClick={beginEdit}>{currentExpert ? 'Update profile' : 'Create your profile'} <ArrowRight size={15} /></Button> : <Link href="/sign-up" className="button button-primary">Join as an expert <ArrowRight size={15} /></Link>}</div>
    <div className="toolbar"><label className="search-field"><Search size={17} /><input aria-label="Search experts" placeholder="Search a skill, profession, or place…" value={search} onChange={e => setSearch(e.target.value)} /></label><span className="result-count">{experts.length} {experts.length === 1 ? 'expert' : 'experts'} sharing</span></div>
    {list.isLoading ? <LoadingBlock /> : list.isError ? <QueryError retry={() => list.refetch()} /> : experts.length ? <div className="expert-grid">{experts.map(expert => <article className="expert-card" key={expert.id}><div className="expert-top"><span className="expert-avatar">{expert.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}</span><span className="expert-category">{expert.category}</span></div><h2>{expert.name}</h2><p className="expert-profession">{expert.profession}</p><p className="expert-bio">{expert.bio}</p><div className="skill-tags">{expert.skills.slice(0, 5).map(skill => <span key={skill}>{skill}</span>)}</div>{(expert.linkedinUrl || expert.websiteUrl || expert.contactEmail) && <div className="expert-social-links">{expert.linkedinUrl && <a href={expert.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`${expert.name} on LinkedIn`} className="expert-social-btn"><Linkedin size={12} /> LinkedIn</a>}{expert.websiteUrl && <a href={expert.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={`${expert.name} website`} className="expert-social-btn"><Globe size={12} /> Website</a>}{expert.contactEmail && <a href={`mailto:${expert.contactEmail}`} aria-label={`Email ${expert.name}`} className="expert-social-btn"><Mail size={12} /> Email</a>}</div>}<div className="expert-meta"><span><MapPin size={14} />{expert.location || 'Location flexible'}</span><span><Languages size={14} />{expert.languages.join(', ')}</span></div><div className="expert-footer"><span><Clock3 size={14} />{expert.pledgedHours} hrs pledged</span><span>{expert.availability || 'Open to connect'}</span></div></article>)}</div> : <EmptyState title="No profiles found" body="Try another search, or be the first to share your expertise." />}
    {editing && <Modal title={currentExpert ? 'Update your profile' : 'Share your skills'} eyebrow="A profile that opens doors" onClose={() => setEditing(false)}><form className="form-stack" onSubmit={submit}><div className="form-grid"><label className="form-label">Your name<input required minLength={2} className="field" value={name} onChange={e => setName(e.target.value)} /></label><label className="form-label">Profession<input required minLength={2} className="field" placeholder="Product designer" value={profession} onChange={e => setProfession(e.target.value)} /></label></div><label className="form-label">Skills<input required className="field" placeholder="Research, UX, facilitation" value={skills} onChange={e => setSkills(e.target.value)} /><small>Separate skills with commas.</small></label><div className="form-grid"><label className="form-label">Languages<input required className="field" value={languages} onChange={e => setLanguages(e.target.value)} /></label><label className="form-label">Location<input className="field" placeholder="City or remote" value={location} onChange={e => setLocation(e.target.value)} /></label></div><div className="form-grid"><label className="form-label">Timezone<input className="field" placeholder="e.g. America/Toronto" value={timezone} onChange={e => setTimezone(e.target.value)} /></label><label className="form-label">Hours you can pledge<input required type="number" min="1" className="field" value={pledgedHours} onChange={e => setPledgedHours(e.target.value)} /></label></div><div className="form-grid"><label className="form-label">Availability<input className="field" placeholder="Evenings, weekends…" value={availability} onChange={e => setAvailability(e.target.value)} /></label><div className="form-label">Area of work<div className="field field-readonly">{currentExpert?.category || 'Based on your profession and skills'}</div><small>Your category is aligned with the skills you share.</small></div></div><div className="form-grid"><label className="form-label">LinkedIn URL (optional)<input type="url" className="field" placeholder="https://www.linkedin.com/in/your-handle" value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} /></label><label className="form-label">Website URL (optional)<input type="url" className="field" placeholder="https://your-site.com" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} /></label></div><label className="form-label">Contact email (optional)<input type="email" className="field" placeholder="you@example.com" value={contactEmail} onChange={e => setContactEmail(e.target.value)} /></label><label className="form-label">A little about how you can help<textarea required minLength={10} rows={3} className="field" value={bio} onChange={e => setBio(e.target.value)} placeholder="What do you enjoy helping with?" /></label>{save.isError && <div role="alert" className="form-error">We couldn’t save your profile. Please try again.</div>}<div className="modal-actions"><Button type="button" variant="quiet" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={16} /> : <Check size={15} />} Save profile</Button></div></form></Modal>}
  </div>;
}

function RequestsPage() {
  const offersQuery = useHelpOffers(true);
  const updateOffer = useUpdateHelpOfferStatus();
  const inbox = useGetCommunityInbox();
  const respond = useRespondToMatch();
  const logHours = useLogMatchHours();
  const client = useQueryClient();
  const { toast } = useToast();

  const [tab, setTab] = useState<'incoming' | 'my_offers' | 'matches'>('incoming');
  const [logId, setLogId] = useState<number | null>(null);
  const [hours, setHours] = useState('1');
  const [note, setNote] = useState('');

  const incoming = offersQuery.data?.incoming ?? [];
  const outgoing = offersQuery.data?.outgoing ?? [];
  const pendingIncomingCount = offersQuery.data?.pendingIncomingCount ?? 0;
  const matches = inbox.data ?? [];

  const refreshMatches = () => {
    client.invalidateQueries({ queryKey: getGetCommunityInboxQueryKey() });
    client.invalidateQueries({ queryKey: getGetCommunityImpactQueryKey() });
    client.invalidateQueries({ queryKey: getListNeedsQueryKey() });
  };

  const handleOfferDecision = (
    id: number,
    status: 'accepted' | 'declined' | 'withdrawn',
    targetTitle: string,
  ) => {
    updateOffer.mutate(
      { id, status },
      {
        onSuccess: () => {
          toast({
            title:
              status === 'accepted'
                ? 'Offer accepted'
                : status === 'declined'
                  ? 'Offer declined'
                  : 'Offer withdrawn',
            description:
              status === 'accepted'
                ? `Helper added to ${targetTitle} and notified.`
                : status === 'declined'
                  ? `Helper notified about ${targetTitle}.`
                  : `Your pending offer on ${targetTitle} was withdrawn.`,
          });
        },
        onError: (err) => {
          toast({ title: 'Could not update offer', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  const respondTo = (id: number, decision: 'accept' | 'decline') =>
    respond.mutate({ id, data: { decision } }, { onSuccess: refreshMatches });

  const submitHours = (event: FormEvent) => {
    event.preventDefault();
    if (logId === null) return;
    logHours.mutate(
      { id: logId, data: { hours: Number(hours), note } },
      {
        onSuccess: () => {
          refreshMatches();
          setLogId(null);
          setHours('1');
          setNote('');
          toast({ title: 'Sadaqah hours recorded' });
        },
      },
    );
  };

  return <div>
    <PageHeading
      eyebrow="Collaboration Inbox"
      title="Requests & offers"
      description="Accept or decline help offers on your projects and problems, track offers you sent, and manage skill matches."
      action={<Link href="/projects" className="button button-outline">Browse projects <ArrowRight size={15} /></Link>}
    />

    <div className="tabs" role="tablist" aria-label="Requests view">
      <button role="tab" aria-selected={tab === 'incoming'} className={tab === 'incoming' ? 'tab-active' : ''} onClick={() => setTab('incoming')}>
        Incoming requests <span>{pendingIncomingCount}</span>
      </button>
      <button role="tab" aria-selected={tab === 'my_offers'} className={tab === 'my_offers' ? 'tab-active' : ''} onClick={() => setTab('my_offers')}>
        My offers <span>{outgoing.length}</span>
      </button>
      <button role="tab" aria-selected={tab === 'matches'} className={tab === 'matches' ? 'tab-active' : ''} onClick={() => setTab('matches')}>
        Skill matches <span>{matches.length}</span>
      </button>
    </div>

    {tab === 'incoming' && (
      offersQuery.isLoading ? <LoadingBlock /> : offersQuery.isError ? <QueryError retry={() => offersQuery.refetch()} /> : incoming.length ? (
        <div className="request-list">
          {incoming.map((offer) => (
            <article className="request-card" key={offer.id}>
              <div className="request-person">
                <span className="match-avatar">
                  {(offer.direction === 'invite' ? offer.ownerName : offer.helperName)
                    .split(' ')
                    .map(n => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
                <div>
                  <div className="demo-persona-name-row">
                    <b>{offer.direction === 'invite' ? offer.ownerName : offer.helperName}</b>
                    {(offer.direction === 'invite' ? offer.ownerIsDemo : offer.helperIsDemo) && <span className="demo-pill">DEMO</span>}
                  </div>
                  <small>
                    {offer.direction === 'invite'
                      ? 'Project Lead · Invited you'
                      : `${offer.helperProfession}${offer.hoursPerWeek ? ` · ${offer.hoursPerWeek} hrs/wk` : ''}`}
                  </small>
                </div>
              </div>
              <div className="request-need">
                <span className="overline">
                  {offer.direction === 'invite' ? `Invite · ${offer.targetType}` : offer.targetType}
                </span>
                <Link href={offer.targetLink} className="project-title-link" style={{ fontWeight: 600 }}>
                  {offer.targetTitle}
                </Link>
                {offer.skills && <small style={{ display: 'block', marginTop: 4 }}>Skills: {offer.skills}</small>}
                <p style={{ marginTop: 6 }}>{offer.message}</p>
              </div>
              <div className="request-status">
                <span className={`status-pill status-${offer.status === 'accepted' ? 'completed' : offer.status === 'pending' ? 'invited' : offer.status}`}>
                  {offer.status}
                </span>
              </div>
              <div className="request-actions">
                {offer.status === 'pending' ? (
                  <>
                    <Button
                      variant="outline"
                      disabled={updateOffer.isPending}
                      onClick={() => handleOfferDecision(offer.id, 'declined', offer.targetTitle)}
                    >
                      Decline
                    </Button>
                    <Button
                      variant="primary"
                      disabled={updateOffer.isPending}
                      onClick={() => handleOfferDecision(offer.id, 'accepted', offer.targetTitle)}
                    >
                      <Check size={15} /> Accept
                    </Button>
                  </>
                ) : (
                  <Link href={offer.targetLink} className="text-link" style={{ fontSize: 13 }}>
                    View {offer.targetType} <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No incoming help offers yet"
          body="When experts or students offer to help on your projects, problems, or mentorship circles, their requests appear here."
          action={<Link href="/projects" className="button button-primary">Explore projects <ArrowRight size={15} /></Link>}
        />
      )
    )}

    {tab === 'my_offers' && (
      offersQuery.isLoading ? <LoadingBlock /> : offersQuery.isError ? <QueryError retry={() => offersQuery.refetch()} /> : outgoing.length ? (
        <div className="request-list">
          {outgoing.map((offer) => (
            <article className="request-card" key={offer.id}>
              <div className="request-need" style={{ gridColumn: 'span 2' }}>
                <span className="overline">{offer.targetType} · Owner: {offer.ownerName}</span>
                <Link href={offer.targetLink} className="project-title-link" style={{ fontWeight: 600 }}>
                  {offer.targetTitle}
                </Link>
                {offer.skills && <small style={{ display: 'block', marginTop: 4 }}>Skills offered: {offer.skills}{offer.hoursPerWeek ? ` · ${offer.hoursPerWeek} hrs/wk` : ''}</small>}
                <p style={{ marginTop: 6 }}>{offer.message}</p>
              </div>
              <div className="request-status">
                <span className={`status-pill status-${offer.status === 'accepted' ? 'completed' : offer.status === 'pending' ? 'invited' : offer.status}`}>
                  {offer.status}
                </span>
              </div>
              <div className="request-actions">
                {offer.status === 'pending' ? (
                  <Button
                    variant="outline"
                    disabled={updateOffer.isPending}
                    onClick={() => handleOfferDecision(offer.id, 'withdrawn', offer.targetTitle)}
                  >
                    Withdraw
                  </Button>
                ) : (
                  <Link href={offer.targetLink} className="text-link" style={{ fontSize: 13 }}>
                    Open {offer.targetType} <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="You haven’t sent any offers yet"
          body="Open any project, problem, or mentorship circle and click Offer help to contribute your skills."
          action={<Link href="/projects" className="button button-primary">Find a project to help <ArrowRight size={15} /></Link>}
        />
      )
    )}

    {tab === 'matches' && (
      inbox.isLoading ? <LoadingBlock /> : inbox.isError ? <QueryError retry={() => inbox.refetch()} /> : matches.length ? (
        <div className="request-list">
          {matches.map(match => (
            <article className="request-card" key={match.id}>
              <div className="request-person"><span className="match-avatar">{match.expertName.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}</span><div><b>{match.expertName}</b><small>{match.profession} · {match.location || 'Community member'}</small></div></div>
              <div className="request-need"><span className="overline">Matched need</span><b>{match.needTitle}</b><small>{match.estimatedHours} estimated hours · {match.skills.slice(0, 3).join(', ')}</small><p>{match.reason}</p></div>
              <div className="request-status"><span className={`status-pill status-${match.status}`}>{match.status.replace('_', ' ')}</span><span className="match-score">{Math.round(match.score)}% fit</span></div>
              <div className="request-actions">{['suggested', 'invited'].includes(match.status) ? <><Button variant="outline" onClick={() => respondTo(match.id, 'decline')} disabled={respond.isPending}>Decline</Button><Button variant="primary" onClick={() => respondTo(match.id, 'accept')} disabled={respond.isPending}><Check size={15} /> Accept</Button></> : match.status === 'accepted' || match.status === 'in_progress' ? <Button variant="primary" onClick={() => setLogId(match.id)}><Clock3 size={15} /> Log hours</Button> : <span className="hours-given"><CheckCircle2 size={15} />{match.hoursGiven} hours given</span>}</div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No skill matches yet"
          body="Post a community need or complete your expert profile to receive AI-ranked skill matches."
          action={<Link href="/needs" className="text-link">Explore Skills Sadaqah <ArrowRight size={15} /></Link>}
        />
      )
    )}

    {logId !== null && <Modal title="Record your sadaqah hours" eyebrow="Every hour counts" onClose={() => setLogId(null)}><form className="form-stack" onSubmit={submitHours}><p className="modal-explainer">Make your contribution visible to the community.</p><label className="form-label">Hours given<input type="number" min="0.25" max="24" step="0.25" required className="field" value={hours} onChange={e => setHours(e.target.value)} /></label><label className="form-label">What did you work on?<textarea minLength={2} maxLength={250} required rows={3} className="field" value={note} onChange={e => setNote(e.target.value)} placeholder="A short note about what moved forward…" /></label>{logHours.isError && <div className="form-error" role="alert">Hours were not recorded. Please try again.</div>}<div className="modal-actions"><Button type="button" variant="quiet" onClick={() => setLogId(null)}>Cancel</Button><Button type="submit" variant="primary" disabled={logHours.isPending}>{logHours.isPending ? <LoaderCircle className="spin" size={16} /> : <Check size={15} />} Record hours</Button></div></form></Modal>}
  </div>;
}

function RoadmapPage() {
  const items = [
    { n: '01', title: 'Mentorship circles for youth', tag: 'Live now', icon: <UsersRound size={20} />, text: 'Cohort-style mentorship pairing scholars, engineers, doctors, and lawyers with Muslim youth, students, and community centers.', meta: 'Peer-led · Practical · Open-hearted' },
    { n: '02', title: 'AI-organized knowledge library', tag: 'Grounded knowledge', icon: <BookOpen size={20} />, text: 'A citation-strict library from trusted scholars and practitioners—bringing enduring Islamic wisdom into conversation with today’s challenges.', meta: 'Scholars + practitioners · Curated for context' },
    { n: '03', title: 'AI-skills training for Muslim youth', tag: 'Build capability', icon: <WandSparkles size={20} />, text: 'Move beyond prompts and passive consumption. Teach young Muslims to build ethical AI tools rooted in justice and stewardship.', meta: 'From consumers to builders · Hands-on' },
    { n: '04', title: 'Community problem-solving projects', tag: 'Live now', icon: <Compass size={20} />, text: 'Turn masjid, legal, health, and environmental problems into open-source community tools built together.', meta: 'Rooted in real needs · Built together' },
  ];
  return <div>
    <PageHeading eyebrow="A longer horizon" title="Grow into builders." description="Raising a generation of Muslim innovators who serve the Ummah and care for the earth." />
    <div className="roadmap-intro">
      <div className="roadmap-intro-art islamic-pattern"><img src="/brand/ai-for-islam-lockup.png" alt="AI for Islam" /></div>
      <div>
        <span className="overline overline-cyan">The moonshot vision</span>
        <h2>From AI consumers<br />to <em>builders for the Ummah.</em></h2>
        <p>Together we are building an enduring digital commons where scholarship, mentorship, and AI serve real human needs.</p>
        <span className="roadmap-note"><Sparkles size={15} /> An evolving vision, shaped by the Ummah</span>
      </div>
    </div>
    <div className="roadmap-list">{items.map(item => <article className="roadmap-item" key={item.n}><div className="roadmap-item-no">{item.n}</div><div className="roadmap-item-icon">{item.icon}</div><div className="roadmap-item-body"><span className="overline">{item.tag}</span><h2>{item.title}</h2><p>{item.text}</p><span className="roadmap-meta">{item.meta}</span></div><span className="roadmap-status">{item.tag}</span></article>)}</div>
  </div>;
}

function SignInPage() {
  return <div className="auth-page auth-page-wide">
    <div className="auth-brand"><Brand /><span>Build with AI. Serve the Ummah.</span></div>
    <section id="demo" className="auth-demo-section">
      <div style={{ marginBottom: 14 }}>
        <span className="eyebrow">Try the demo · one-click accounts</span>
        <h1 style={{ fontSize: 28, marginTop: 6 }}>Explore the live collaboration flow.</h1>
      </div>
      <DemoPersonaPanel compact />
    </section>
    <div className="auth-card">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={`${basePath}/dashboard`}
      />
    </div>
    <Link href="/" className="auth-back">← Back to AI for Islam</Link>
  </div>;
}
function SignUpPage() {
  return <div className="auth-page">
    <div className="auth-brand"><Brand /><span>Join a community of Muslim builders.</span></div>
    <div className="auth-card">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={`${basePath}/dashboard`}
      />
    </div>
    <Link href="/" className="auth-back">← Back to AI for Islam</Link>
  </div>;
}

function ClerkCacheInvalidator() {
  const { addListener } = useClerk();
  const client = useQueryClient();
  const previous = useRef<string | null | undefined>(undefined);
  useEffect(() => { const unsubscribe = addListener(({ user }) => { const id = user?.id ?? null; if (previous.current !== undefined && previous.current !== id) client.clear(); previous.current = id; }); return unsubscribe; }, [addListener, client]);
  return null;
}

function ClerkRoutes() {
  const [, setLocation] = useLocation();
  if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in environment.');
  const appearance = {
    theme: shadcn, cssLayerName: 'clerk',
    options: { logoPlacement: 'inside' as const, logoLinkUrl: basePath || '/', logoImageUrl: `${window.location.origin}${basePath}/brand/ai-for-islam-icon.png` },
    variables: { colorPrimary: '#00D9F5', colorForeground: '#f2f7ff', colorMutedForeground: '#9db1d4', colorDanger: '#ff7793', colorBackground: '#0b1433', colorInput: '#111d43', colorInputForeground: '#f2f7ff', colorNeutral: '#c5d2ed', fontFamily: 'Plus Jakarta Sans, sans-serif', borderRadius: '12px' },
    elements: { rootBox: 'w-full flex justify-center', cardBox: 'bg-[#0b1433] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-2xl', card: '!shadow-none !border-0 !bg-transparent !rounded-none', footer: '!shadow-none !border-0 !bg-transparent !rounded-none', headerTitle: 'text-[#f2f7ff] font-bold', headerSubtitle: 'text-[#9db1d4]', socialButtonsBlockButtonText: 'text-[#f2f7ff] font-semibold', formFieldLabel: 'text-[#dce7ff] font-semibold', footerActionLink: 'text-[#7feff2] font-semibold', footerActionText: 'text-[#9db1d4]', dividerText: 'text-[#9db1d4]', identityPreviewEditButton: 'text-[#7feff2]', formFieldSuccessText: 'text-[#7feff2]', alertText: 'text-[#ff7793]', logoBox: 'mb-2', logoImage: 'max-h-10', socialButtonsBlockButton: 'border-[#243768] rounded-xl', formButtonPrimary: 'bg-[#00c5e3] text-[#050a1f] hover:bg-[#37e7fb] font-semibold rounded-xl', formFieldInput: 'bg-[#111d43] border-[#29477c] text-[#f2f7ff] rounded-xl', footerAction: 'bg-transparent', dividerLine: 'bg-[#243768]', alert: 'rounded-xl', otpCodeFieldInput: 'rounded-lg', formFieldRow: 'mb-4', main: 'text-[#f2f7ff]' },
  };
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={appearance} signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} localization={{ signIn: { start: { title: 'Welcome back', subtitle: 'Sign in to build with AI and serve the Ummah.' } }, signUp: { start: { title: 'Join AI for Islam', subtitle: 'Use your skills and AI to strengthen the Ummah.' } } }} routerPush={to => setLocation(stripBase(to))} routerReplace={to => setLocation(stripBase(to), { replace: true })}>
    <ClerkCacheInvalidator />
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/dashboard"><Protected><DashboardPage /></Protected></Route>
      <Route path="/impact"><PublicOrAuthedPage><DashboardPage /></PublicOrAuthedPage></Route>
      <Route path="/mission"><PublicOrAuthedPage><MissionPage /></PublicOrAuthedPage></Route>
      <Route path="/problems"><PublicOrAuthedPage><ProblemsPage /></PublicOrAuthedPage></Route>
      <Route path="/projects/:id/case-study"><PublicOrAuthedPage><CaseStudyDetailPage /></PublicOrAuthedPage></Route>
      <Route path="/projects/:id"><PublicOrAuthedPage><ProjectDetailPage /></PublicOrAuthedPage></Route>
      <Route path="/projects"><PublicOrAuthedPage><ProjectsPage /></PublicOrAuthedPage></Route>
      <Route path="/case-studies"><PublicOrAuthedPage><CaseStudiesPage /></PublicOrAuthedPage></Route>
      <Route path="/activity"><PublicOrAuthedPage><ActivityPage /></PublicOrAuthedPage></Route>
      <Route path="/tracker"><Protected><TrackerPage /></Protected></Route>
      <Route path="/onboarding"><Protected allowOnboarding><OnboardingPage /></Protected></Route>
      <Route path="/org"><Protected><OrgHomePage /></Protected></Route>
      <Route path="/expert"><Protected><ExpertHomePage /></Protected></Route>
      <Route path="/community"><PublicOrAuthedPage><CommunityPage /></PublicOrAuthedPage></Route>
      <Route path="/workshops"><PublicOrAuthedPage><WorkshopsPage /></PublicOrAuthedPage></Route>
      <Route path="/mentorship"><PublicOrAuthedPage><MentorshipPage /></PublicOrAuthedPage></Route>
      <Route path="/tools"><PublicOrAuthedPage><ToolsPage /></PublicOrAuthedPage></Route>
      <Route path="/directory"><PublicOrAuthedPage><DirectoryPage /></PublicOrAuthedPage></Route>
      <Route path="/status"><PublicOrAuthedPage><StatusPage /></PublicOrAuthedPage></Route>
      <Route path="/experts"><PublicOrAuthedPage><ExpertsPage /></PublicOrAuthedPage></Route>
      <Route path="/needs"><Protected><NeedsPage /></Protected></Route>
      <Route path="/requests"><Protected><RequestsPage /></Protected></Route>
      <Route path="/roadmap"><PublicOrAuthedPage><RoadmapPage /></PublicOrAuthedPage></Route>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route component={NotFound} />
    </Switch>
  </ClerkProvider>;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return <MotionConfig reducedMotion="user"><QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={basePath}><RoutedErrorBoundary><ClerkRoutes /></RoutedErrorBoundary></WouterRouter></TooltipProvider><Toaster /></QueryClientProvider></MotionConfig>;
}

export default App;
