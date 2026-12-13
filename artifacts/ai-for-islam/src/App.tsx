import { useEffect, useRef, useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useClerk, useUser } from '@clerk/react';
import { useSignIn } from '@clerk/react/legacy';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { MotionConfig, motion } from 'framer-motion';
import { Route, Switch, Link, Redirect, useLocation, Router as WouterRouter } from 'wouter';
import {
  ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, Check,
  Clock3, Compass, FolderKanban, Globe, Globe2, GraduationCap, HandHeart, HeartHandshake,
  Languages, LayoutDashboard, Lightbulb, Linkedin, LogOut, Mail, MapPin, Menu, MessageCircle,
  Plus, Scale, Search, Send, Sparkles, UsersRound, WandSparkles, Wrench, X,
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
import { MentorshipPage } from '@/pages/MentorshipPage';
import { ToolsPage, ToolCard } from '@/pages/ToolsPage';
import { DirectoryPage } from '@/pages/DirectoryPage';
import { StatusPage } from '@/pages/StatusPage';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GirihNetworkHero } from '@/components/GirihNetworkHero';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { ArabicVerseCard, PageTransition, ScrollReveal, editorialEase } from '@/components/MotionPrimitives';
import { AiBriefSequence, RankedMatchCard } from '@/components/AiMatchingExperience';
import { ImpactCategoryChart, LiveActivityFeed } from '@/components/ImpactVisuals';
import { ConnectLinks } from '@/components/ConnectLinks';
import { EditorialImageCard } from '@/components/EditorialImageCard';
import { HowItWorksFlow, SkillsByFieldChart } from '@/components/Infographics';
import { SITE_LINKS } from '@/data/links';
import { SCRIPTURE } from '@/data/scripture';
import {
  useAiTools,
  useMentorshipCircles,
  usePlatformOverview,
  useProblems,
  useProjects,
} from '@/lib/platform-api';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 25_000, retry: 1 } } });
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const topNavItems = [
  { href: '/', label: 'Home' },
  { href: '/mission', label: 'Mission' },
  { href: '/problems', label: 'Problems' },
  { href: '/projects', label: 'Projects' },
  { href: '/mentorship', label: 'Mentorship' },
  { href: '/tools', label: 'Tools' },
  { href: '/directory', label: 'Resources' },
  { href: '/experts', label: 'Experts' },
  { href: '/impact', label: 'Impact' },
];

const sidebarNavItems = [
  { href: '/dashboard', label: 'Impact Dashboard', icon: LayoutDashboard },
  { href: '/mission', label: 'Mission & Vision', icon: Scale },
  { href: '/problems', label: 'Problems Board', icon: Lightbulb },
  { href: '/projects', label: 'Projects Showcase', icon: FolderKanban },
  { href: '/mentorship', label: 'Mentorship', icon: GraduationCap },
  { href: '/tools', label: 'AI Tools', icon: Wrench },
  { href: '/directory', label: 'Resources', icon: Globe2 },
  { href: '/needs', label: 'Skills Sadaqah', icon: HeartHandshake },
  { href: '/experts', label: 'Expert Directory', icon: UsersRound },
  { href: '/requests', label: 'My Requests', icon: MessageCircle },
  { href: '/roadmap', label: 'Roadmap', icon: Compass },
];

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

  return <header className="public-header wrap">
    <Brand />
    <nav aria-label="Main navigation" className={`public-nav ${menuOpen ? 'public-nav-open' : ''}`}>
      {topNavItems.map(item => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMenuOpen(false)}
          className={location === item.href ? 'public-nav-active' : ''}
        >
          {item.label}
        </Link>
      ))}
    </nav>
    <div className="public-actions">
      <Link href="/sign-in" className="text-link">Sign in</Link>
      <Link href="/sign-up" className="button button-primary">Join <ArrowRight size={15} /></Link>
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
          <Link href="/problems">Problems</Link>
          <Link href="/projects">Projects</Link>
          <Link href="/mentorship">Mentorship</Link>
          <Link href="/tools">Tools</Link>
          <Link href="/directory">Resources</Link>
          <Link href="/impact">Impact</Link>
          <Link href="/status">Status</Link>
        </div>
        <ConnectLinks compact />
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
  const overview = usePlatformOverview();
  const experts = useListExperts();
  const needs = useListNeeds();
  const problems = useProblems();
  const projects = useProjects();
  const circles = useMentorshipCircles();
  const tools = useAiTools({ limit: 8 });

  return <main className="landing">
    <div className="atmosphere-grain" aria-hidden="true" />
    <PublicHeader />

    {/* 1. Identity Hero with Justice Ayah */}
    <section className="hero wrap">
      <motion.div
        className="hero-copy"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.72, ease: editorialEase }}
      >
        <div className="eyebrow"><span className="eyebrow-dot" /> AI for the Ummah · Knowledge · Skills · Service</div>
        <h1>Muslims who build with AI.<br /><em>From consumers to builders.</em></h1>
        <p className="hero-lede">
          AI for Islam empowers Muslim youth, scholars, doctors, engineers, lawyers and educators to use
          AI, knowledge and skills to serve the Ummah — sharing skills, mentoring the next generation,
          and solving real community problems. Justice and stewardship of the earth guide everything we build.
        </p>
        <div className="hero-actions">
          <Link href="/problems" className="button button-primary button-large">Bring a problem <ArrowRight size={17} /></Link>
          <a href="#demo-access" className="button button-outline button-large">Try the judge demo</a>
        </div>
        <div className="hero-trust">
          <span className="avatar-stack"><i>AR</i><i>TM</i><i>ZH</i><i>+</i></span>
          <span>Moving from consumers of technology to <b>builders & problem-solvers.</b><br />20+ experts · 12 active problems · 8 Muslim AI projects.</span>
        </div>
      </motion.div>

      <GirihNetworkHero />
    </section>

    {/* Justice Verse Anchor (Qur'an 4:135) */}
    <section className="wrap verse-band">
      <ScrollReveal>
        <ArabicVerseCard
          arabic={SCRIPTURE.q4_135.arabic}
          translation={SCRIPTURE.q4_135.translation}
          source={SCRIPTURE.q4_135.reference}
        />
      </ScrollReveal>
    </section>

    {/* 2. How It Works (5-node animated flow infographic) */}
    <section className="how-section wrap" id="how-it-works">
      <ScrollReveal>
        <div className="section-intro">
          <span className="eyebrow">How AI for Islam works</span>
          <h2>Bring a problem.<br /><em>Solve it together.</em></h2>
          <p>Whether a masjid faces a zoning dispute, a community center needs AI tools, or a youth team needs ML mentorship—our AI structures the path and rallies the right people.</p>
        </div>
      </ScrollReveal>
      <HowItWorksFlow />

      <div className="editorial-photo-grid">
        <EditorialImageCard
          src="/images/collab-network.jpg"
          alt="Diverse Muslim professionals—doctors, engineers, lawyers, and educators—collaborating around a glowing cyan AI network table"
          eyebrow="Ummah Intelligence Network"
          caption="Engineers, physicians, attorneys, educators, and scholars collaborating in one high-trust AI workspace."
        />
        <EditorialImageCard
          src="/images/ai-girih-network.jpg"
          alt="Futuristic cyan and electric-blue neural network interwoven with Islamic geometric girih line-work on deep midnight navy"
          eyebrow="Ethical AI · Sacred Geometry"
          caption="Modern machine intelligence grounded in timeless Islamic principles of knowledge, service and stewardship (Khilafah), alongside justice (‘Adl)."
        />
      </div>
    </section>

    {/* 3. Featured Problems */}
    <section className="featured-band wrap">
      <div className="section-header-inline">
        <div>
          <span className="eyebrow">Problems Board · Live Challenges</span>
          <h2>Real problems seeking <em>Muslim solvers.</em></h2>
        </div>
        <Link href="/problems" className="text-link">Explore all {overview.data?.problemsTotal ?? 12} problems <ArrowRight size={15} /></Link>
      </div>
      <div className="need-grid">
        {(problems.data ?? []).slice(0, 3).map(problem => (
          <article className="need-card" key={problem.id}>
            <div className="need-card-top">
              <span className="category-label">{problem.category}</span>
              <span className={`urgency urgency-${problem.urgency}`}>{problem.urgency}</span>
            </div>
            <h2>{problem.title}</h2>
            <p className="need-org">{problem.organization}</p>
            <p className="need-description">{problem.summary}</p>
            <div className="skill-tags">{problem.skillsNeeded.slice(0, 3).map(s => <span key={s}>{s}</span>)}</div>
            <Link href="/problems" className="card-action">Inspect AI plan & solve <ArrowRight size={14} /></Link>
          </article>
        ))}
      </div>
    </section>

    {/* 4. Featured Projects */}
    <section className="featured-band wrap">
      <div className="section-header-inline">
        <div>
          <span className="eyebrow">Projects Showcase · Builders in Action</span>
          <h2>Muslim AI & community <em>projects.</em></h2>
        </div>
        <Link href="/projects" className="text-link">View all {overview.data?.activeProjects ?? 8} projects <ArrowRight size={15} /></Link>
      </div>
      <div className="need-grid">
        {(projects.data ?? []).slice(0, 3).map(project => (
          <article className="need-card" key={project.id}>
            <div className="need-card-top">
              <span className="category-label">{project.category}</span>
              <span className="status-pill status-in_progress">{project.progress}% complete</span>
            </div>
            <h2>{project.title}</h2>
            <p className="need-org">{project.teamName} <span>·</span> {project.followersCount} following</p>
            <p className="need-description">{project.currentMilestone}</p>
            <div className="bar-track" style={{ margin: '10px 0 12px' }}><i style={{ width: `${project.progress}%` }} /></div>
            <div className="needs-tags">{project.needs.slice(0, 3).map(n => <span key={n}>{n}</span>)}</div>
            <Link href="/projects" className="card-action">Offer help or AI mentors <ArrowRight size={14} /></Link>
          </article>
        ))}
      </div>
    </section>

    {/* 5. Mentorship Preview */}
    <section className="featured-band wrap">
      <div className="section-header-inline">
        <div>
          <span className="eyebrow">Mentorship Circles · Raising Builders</span>
          <h2>Learn directly from <em>Muslim leaders.</em></h2>
        </div>
        <Link href="/mentorship" className="text-link">Explore {overview.data?.mentorshipCircles ?? 6} mentorship circles <ArrowRight size={15} /></Link>
      </div>
      <div className="need-grid">
        {(circles.data ?? []).slice(0, 3).map(circle => (
          <article className="need-card" key={circle.id}>
            <div className="need-card-top">
              <span className="category-label">{circle.track}</span>
              <span className="status-pill status-matched">{circle.enrolledCount}/{circle.capacity} seats</span>
            </div>
            <h2>{circle.title}</h2>
            <p className="need-org">{circle.mentorName} <span>·</span> {circle.mentorProfession}</p>
            <p className="need-description">{circle.description}</p>
            <Link href="/mentorship" className="card-action">Apply with AI mentor matching <ArrowRight size={14} /></Link>
          </article>
        ))}
      </div>
    </section>

    {/* 5.5 Tools Our Builders Use */}
    <section className="featured-band wrap" id="tools">
      <div className="section-header-inline">
        <div>
          <span className="eyebrow">AI Builder Stack</span>
          <h2>Tools our builders use.</h2>
        </div>
        <Link href="/tools" className="text-link">See all {tools.data?.total ?? 26} tools <ArrowRight size={15} /></Link>
      </div>
      <div className="tools-grid tools-grid-home">
        {(tools.data?.tools ?? []).slice(0, 8).map(tool => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </section>

    {/* 6. Impact Counters + Telemetry */}
    <section className="impact-strip" id="impact">
      <div className="wrap">
        <div className="impact-strip-inner">
          <div>
            <span className="overline overline-cyan">Live Ummah Impact Dashboard</span>
            <h2>Service &amp; impact, measured.</h2>
            <p className="impact-subtitle">Live counts across problems solved, active Muslim AI projects, mentorship matches, AI tools, and HTTPS-verified resources.</p>
          </div>
          <div className="impact-metrics impact-metrics-eight">
            {overview.isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div className="metric" key={i}>
                  <span className="skeleton-line w-20" style={{ height: 34, marginBottom: 8 }} />
                  <span className="skeleton-line w-24" style={{ height: 11 }} />
                </div>
              ))
            ) : (
              <>
                <Metric value={overview.data?.problemsSolved ?? 0} label="problems solved" />
                <Metric value={overview.data?.problemsTotal ?? 0} label="problems posted" />
                <Metric value={overview.data?.activeProjects ?? 0} label="active projects" />
                <Metric value={overview.data?.mentorshipCircles ?? 0} label="mentorship circles" />
                <Metric value={overview.data?.expertsJoined ?? 0} label="experts joined" />
                <Metric value={overview.data?.hoursPledged ?? 0} label="hours pledged" />
                <Metric value={overview.data?.toolsCount ?? 0} label="AI tools" />
                <Metric value={overview.data?.directoryVerified ?? 0} label="verified resources" />
              </>
            )}
          </div>
        </div>

        <ScrollReveal delay={0.1}>
          <div className="landing-telemetry-grid">
            <div className="panel glass-panel">
              <div className="panel-heading">
                <div>
                  <span className="overline">Distribution by discipline</span>
                  <h3>Active challenges across categories</h3>
                </div>
                <span className="live-indicator"><i /> Live DB</span>
              </div>
              <ImpactCategoryChart categories={overview.data?.categories ?? []} />
            </div>

            <div className="panel glass-panel">
              <div className="panel-heading">
                <div>
                  <span className="overline">Recent community pulses</span>
                  <h3>Live activity feed</h3>
                </div>
                <span className="live-indicator"><i /> Real-time</span>
              </div>
              <LiveActivityFeed
                experts={experts.data ?? []}
                needs={needs.data ?? []}
                limit={5}
              />
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>

    {/* 7. Judge Demo Access */}
    <section className="demo-band" id="demo-access">
      <div className="wrap demo-layout">
        <ScrollReveal>
          <div>
            <span className="overline overline-cyan">For BuildGood judges · instant access</span>
            <h2>Try the live AI platform.</h2>
            <p>Sign in with the dedicated judge account to post a problem and watch AI break it down, launch or follow projects, apply for AI mentorship matching, and log skills sadaqah hours.</p>
          </div>
        </ScrollReveal>
        <ScrollReveal delay={0.08}>
          <div className="demo-access">
            <div className="demo-access-label"><span className="status-dot" /> DEMO ACCOUNT · EVALUATION ONLY</div>
            <div><small>Email</small><code>judge@aiforislam.com</code></div>
            <div><small>Password</small><code>RamadanJudge2026!</code></div>
            <JudgeOneClickButton />
            <small className="demo-disclaimer">Skips email verification automatically. Shared account for BuildGood judging — please don’t add personal information.</small>
          </div>
        </ScrollReveal>
      </div>
    </section>

    {/* 8. Stewardship Call to Action */}
    <section className="roadmap-teaser wrap">
      <ScrollReveal>
        <div className="roadmap-mark">
          <img src="/brand/ai-for-islam-icon.png" alt="" className="roadmap-mark-icon" />
          <span>KHILAFAH<br />ON THIS EARTH</span>
        </div>
      </ScrollReveal>
      <ScrollReveal delay={0.08}>
        <div>
          <span className="eyebrow">Every Muslim is a caretaker</span>
          <h2>Plant the sapling. <em>Build what endures.</em></h2>
          <p>Our mission is to empower Muslims to build with AI in service of the Ummah. Read our full Mission &amp; Vision to see the seven Qur’anic and Prophetic principles — including justice and stewardship — that guide AI for Islam.</p>
          <ArabicVerseCard
            compact
            arabic={SCRIPTURE.h_adab_479.arabic}
            translation={SCRIPTURE.h_adab_479.translation}
            source={SCRIPTURE.h_adab_479.reference}
          />
          <div className="hero-actions" style={{ marginTop: 14 }}>
            <Link href="/mission" className="button button-primary">Read Mission & Vision <ArrowRight size={15} /></Link>
            <Link href="/sign-up" className="button button-outline">Join as a builder</Link>
          </div>
        </div>
      </ScrollReveal>
    </section>

    {/* 9. Connect Section */}
    <section className="connect-band wrap" id="connect">
      <div className="connect-panel">
        <div>
          <span className="eyebrow">Connect with AI for Islam</span>
          <h2>Stay close to the builders.</h2>
          <p>Explore the main AI for Islam portal, share community challenges, and follow our upcoming channels as the global Muslim AI network grows.</p>
        </div>
        <div className="connect-actions-col">
          <ConnectLinks />
          <a
            href={SITE_LINKS.website}
            target="_blank"
            rel="noopener noreferrer"
            className="button button-outline"
          >
            Back to aiforislam.com <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </section>

    <PublicFooter />
  </main>;
}

function Metric({ value, label }: { value: number; label: string }) {
  return <div className="metric"><strong><AnimatedCounter value={value} /></strong><span>{label}</span></div>;
}

function Step({ n, title, text, icon }: { n: string; title: string; text: string; icon: ReactNode }) {
  return <article className="step"><div className="step-head"><span className="step-icon">{icon}</span><span className="step-number">{n}</span></div><h3>{title}</h3><p>{text}</p></article>;
}

function HomeRedirect() {
  const { isSignedIn, isLoaded } = useUser();
  if (!isLoaded) return <div className="auth-loading"><LoadingBlock label="Checking your session" /></div>;
  return isSignedIn ? <AppShell><DashboardPage /></AppShell> : <Landing />;
}

function Protected({ children }: { children: ReactNode }) {
  const { isSignedIn, isLoaded } = useUser();
  if (!isLoaded) return <div className="auth-loading"><LoadingBlock label="Checking your session" /></div>;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  return <AppShell>{children}</AppShell>;
}

function PublicOrAuthedPage({ children }: { children: ReactNode }) {
  const { isSignedIn, isLoaded } = useUser();
  if (!isLoaded) return <div className="auth-loading"><LoadingBlock label="Loading…" /></div>;
  if (isSignedIn) return <AppShell>{children}</AppShell>;
  return <div className="landing">
    <div className="atmosphere-grain" aria-hidden="true" />
    <PublicHeader />
    <div className="wrap public-roadmap-wrap"><PageTransition>{children}</PageTransition></div>
    <PublicFooter />
  </div>;
}

function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { signOut } = useClerk();
  const [location] = useLocation();
  const session = useGetCommunitySession();
  const name = session.data?.name || 'Community member';
  return <div className="app-shell">
    <div className="atmosphere-grain" aria-hidden="true" />
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Brand light /><button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
      <div className="sidebar-label">PLATFORM</div>
      <nav className="sidebar-nav" aria-label="Workspace">
        {sidebarNavItems.map(item => <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`sidebar-link ${location === item.href || (location === '/impact' && item.href === '/dashboard') ? 'sidebar-active' : ''}`}><item.icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{(location === item.href || (location === '/impact' && item.href === '/dashboard')) && <span className="nav-marker" />}</Link>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-invite"><div className="invite-ornament">۞</div><b>Bring a problem</b><span>Let AI break it down and match Muslim solvers.</span><Link href="/problems" className="invite-link" onClick={() => setMobileOpen(false)}>Open Problems Board <ArrowRight size={14} /></Link></div>
        <div className="member-row"><span className="member-avatar">{name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span><span className="member-info"><b>{name}</b><small>{session.data?.isDemo ? 'Judge demo account' : session.data?.email}</small></span><button className="icon-button signout-button" aria-label="Sign out" title="Sign out" onClick={() => signOut({ redirectUrl: basePath || '/' })}><LogOut size={16} /></button></div>
      </div>
    </aside>
    {mobileOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
    <div className="app-main">
      <header className="app-topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>AI for Islam</span><ArrowRight size={13} /><b>{sidebarNavItems.find(item => item.href === location)?.label || (location === '/impact' ? 'Impact Dashboard' : 'Dashboard')}</b></div><div className="topbar-right"><span className="ramadan-badge"><span /> Ramadan · 2026</span><span className="topbar-avatar">{name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span></div></header>
      <PageTransition key={location} className="workspace-content">{children}</PageTransition>
    </div>
  </div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function DashboardPage() {
  const overview = usePlatformOverview();
  const experts = useListExperts();
  const needs = useListNeeds();
  const problems = useProblems();
  const projects = useProjects();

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
    <PageHeading eyebrow="Public Impact Dashboard" title="Service & impact in numbers." description="Real-time metrics across problems solved, active Muslim AI projects, mentorship matches, and Ramadan skills sadaqah." action={<div className="hero-actions" style={{ margin: 0 }}><Link href="/problems" className="button button-primary"><Plus size={16} /> Bring a problem</Link><Link href="/needs" className="button button-outline">Post a skill need</Link></div>} />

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
            <Link href="/projects" className="mini-row" key={proj.id}>
              <span className="mini-category">{proj.progress}%</span>
              <span className="mini-main"><b>{proj.title}</b><small>{proj.teamName} · Needs: {proj.needs[0]}</small></span>
              <span className="status-pill status-in_progress">{proj.followersCount} ♥</span>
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
    <PageHeading eyebrow="Knowledge in service" title="Expert Directory" description="Meet the Muslim professionals, scholars, doctors, lawyers, and engineers pledging their time as sadaqah." action={isSignedIn ? <Button variant="primary" onClick={beginEdit}><Plus size={16} />{currentExpert ? 'Edit your profile' : 'Offer your skills'}</Button> : <Link href="/sign-in?demo=1" className="button button-primary"><Plus size={16} /> Sign in to join directory</Link>} />
    <div className="directory-callout"><span className="callout-star">۞</span><div><b>Your expertise is an amanah.</b><span>Create a profile so AI can connect you with community problems, projects, and youth mentees.</span></div>{isSignedIn ? <Button variant="primary" onClick={beginEdit}>{currentExpert ? 'Update profile' : 'Create your profile'} <ArrowRight size={15} /></Button> : <Link href="/sign-up" className="button button-primary">Join as an expert <ArrowRight size={15} /></Link>}</div>
    <div className="toolbar"><label className="search-field"><Search size={17} /><input aria-label="Search experts" placeholder="Search a skill, profession, or place…" value={search} onChange={e => setSearch(e.target.value)} /></label><span className="result-count">{experts.length} {experts.length === 1 ? 'expert' : 'experts'} sharing</span></div>
    {list.isLoading ? <LoadingBlock /> : list.isError ? <QueryError retry={() => list.refetch()} /> : experts.length ? <div className="expert-grid">{experts.map(expert => <article className="expert-card" key={expert.id}><div className="expert-top"><span className="expert-avatar">{expert.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}</span><span className="expert-category">{expert.category}</span></div><h2>{expert.name}</h2><p className="expert-profession">{expert.profession}</p><p className="expert-bio">{expert.bio}</p><div className="skill-tags">{expert.skills.slice(0, 5).map(skill => <span key={skill}>{skill}</span>)}</div>{(expert.linkedinUrl || expert.websiteUrl || expert.contactEmail) && <div className="expert-social-links">{expert.linkedinUrl && <a href={expert.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`${expert.name} on LinkedIn`} className="expert-social-btn"><Linkedin size={12} /> LinkedIn</a>}{expert.websiteUrl && <a href={expert.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={`${expert.name} website`} className="expert-social-btn"><Globe size={12} /> Website</a>}{expert.contactEmail && <a href={`mailto:${expert.contactEmail}`} aria-label={`Email ${expert.name}`} className="expert-social-btn"><Mail size={12} /> Email</a>}</div>}<div className="expert-meta"><span><MapPin size={14} />{expert.location || 'Location flexible'}</span><span><Languages size={14} />{expert.languages.join(', ')}</span></div><div className="expert-footer"><span><Clock3 size={14} />{expert.pledgedHours} hrs pledged</span><span>{expert.availability || 'Open to connect'}</span></div></article>)}</div> : <EmptyState title="No profiles found" body="Try another search, or be the first to share your expertise." />}
    {editing && <Modal title={currentExpert ? 'Update your profile' : 'Share your skills'} eyebrow="A profile that opens doors" onClose={() => setEditing(false)}><form className="form-stack" onSubmit={submit}><div className="form-grid"><label className="form-label">Your name<input required minLength={2} className="field" value={name} onChange={e => setName(e.target.value)} /></label><label className="form-label">Profession<input required minLength={2} className="field" placeholder="Product designer" value={profession} onChange={e => setProfession(e.target.value)} /></label></div><label className="form-label">Skills<input required className="field" placeholder="Research, UX, facilitation" value={skills} onChange={e => setSkills(e.target.value)} /><small>Separate skills with commas.</small></label><div className="form-grid"><label className="form-label">Languages<input required className="field" value={languages} onChange={e => setLanguages(e.target.value)} /></label><label className="form-label">Location<input className="field" placeholder="City or remote" value={location} onChange={e => setLocation(e.target.value)} /></label></div><div className="form-grid"><label className="form-label">Timezone<input className="field" placeholder="e.g. America/Toronto" value={timezone} onChange={e => setTimezone(e.target.value)} /></label><label className="form-label">Hours you can pledge<input required type="number" min="1" className="field" value={pledgedHours} onChange={e => setPledgedHours(e.target.value)} /></label></div><div className="form-grid"><label className="form-label">Availability<input className="field" placeholder="Evenings, weekends…" value={availability} onChange={e => setAvailability(e.target.value)} /></label><div className="form-label">Area of work<div className="field field-readonly">{currentExpert?.category || 'Based on your profession and skills'}</div><small>Your category is aligned with the skills you share.</small></div></div><div className="form-grid"><label className="form-label">LinkedIn URL (optional)<input type="url" className="field" placeholder="https://www.linkedin.com/in/your-handle" value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} /></label><label className="form-label">Website URL (optional)<input type="url" className="field" placeholder="https://your-site.com" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} /></label></div><label className="form-label">Contact email (optional)<input type="email" className="field" placeholder="you@example.com" value={contactEmail} onChange={e => setContactEmail(e.target.value)} /></label><label className="form-label">A little about how you can help<textarea required minLength={10} rows={3} className="field" value={bio} onChange={e => setBio(e.target.value)} placeholder="What do you enjoy helping with?" /></label>{save.isError && <div role="alert" className="form-error">We couldn’t save your profile. Please try again.</div>}<div className="modal-actions"><Button type="button" variant="quiet" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit" variant="primary" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={16} /> : <Check size={15} />} Save profile</Button></div></form></Modal>}
  </div>;
}

function RequestsPage() {
  const inbox = useGetCommunityInbox();
  const respond = useRespondToMatch();
  const logHours = useLogMatchHours();
  const client = useQueryClient();
  const [tab, setTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [logId, setLogId] = useState<number | null>(null);
  const [hours, setHours] = useState('1');
  const [note, setNote] = useState('');
  const matches = inbox.data ?? [];
  const refresh = () => { client.invalidateQueries({ queryKey: getGetCommunityInboxQueryKey() }); client.invalidateQueries({ queryKey: getGetCommunityImpactQueryKey() }); client.invalidateQueries({ queryKey: getListNeedsQueryKey() }); };
  const respondTo = (id: number, decision: 'accept' | 'decline') => respond.mutate({ id, data: { decision } }, { onSuccess: refresh });
  const submitHours = (event: FormEvent) => { event.preventDefault(); if (logId === null) return; logHours.mutate({ id: logId, data: { hours: Number(hours), note } }, { onSuccess: () => { refresh(); setLogId(null); setHours('1'); setNote(''); } }); };
  const shown = matches.filter(match => tab === 'incoming' ? ['suggested', 'invited', 'accepted', 'in_progress'].includes(match.status) : ['accepted', 'in_progress', 'completed'].includes(match.status));
  return <div><PageHeading eyebrow="The work of connection" title="Requests & matches" description="Respond to invitations, collaborate, and record your sadaqah hours." />
    <div className="requests-summary"><div className="request-summary-mark"><HeartHandshake size={22} /></div><div><b>{matches.filter(m => ['suggested', 'invited'].includes(m.status)).length} open invitations</b><span>Thoughtful matches from across the community</span></div><span className="request-summary-count">{matches.length.toString().padStart(2, '0')}</span></div>
    <div className="tabs" role="tablist" aria-label="Request view"><button role="tab" aria-selected={tab === 'incoming'} className={tab === 'incoming' ? 'tab-active' : ''} onClick={() => setTab('incoming')}>Incoming <span>{matches.filter(m => ['suggested', 'invited'].includes(m.status)).length}</span></button><button role="tab" aria-selected={tab === 'outgoing'} className={tab === 'outgoing' ? 'tab-active' : ''} onClick={() => setTab('outgoing')}>Active & completed</button></div>
    {inbox.isLoading ? <LoadingBlock /> : inbox.isError ? <QueryError retry={() => inbox.refetch()} /> : shown.length ? <div className="request-list">{shown.map(match => <article className="request-card" key={match.id}><div className="request-person"><span className="match-avatar">{match.expertName.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}</span><div><b>{match.expertName}</b><small>{match.profession} · {match.location || 'Community member'}</small></div></div><div className="request-need"><span className="overline">Matched need</span><b>{match.needTitle}</b><small>{match.estimatedHours} estimated hours · {match.skills.slice(0, 3).join(', ')}</small><p>{match.reason}</p></div><div className="request-status"><span className={`status-pill status-${match.status}`}>{match.status.replace('_', ' ')}</span><span className="match-score">{Math.round(match.score)}% fit</span></div><div className="request-actions">{['suggested', 'invited'].includes(match.status) && tab === 'incoming' ? <><Button variant="outline" onClick={() => respondTo(match.id, 'decline')} disabled={respond.isPending}>Decline</Button><Button variant="primary" onClick={() => respondTo(match.id, 'accept')} disabled={respond.isPending}><Check size={15} /> Accept</Button></> : match.status === 'accepted' || match.status === 'in_progress' ? <Button variant="primary" onClick={() => setLogId(match.id)}><Clock3 size={15} /> Log hours</Button> : <span className="hours-given"><CheckCircle2 size={15} />{match.hoursGiven} hours given</span>}</div></article>)}</div> : <EmptyState title={tab === 'incoming' ? 'Your next connection starts with a need' : 'No active work just yet'} body={tab === 'incoming' ? 'As your profile and community needs find each other, invitations will appear here.' : 'Accept a match and you’ll find your work together here.'} action={<Link href="/needs" className="text-link">Explore community needs <ArrowRight size={15} /></Link>} />}
    {respond.isError && <div role="alert" className="form-error">We couldn’t update that request. Please try again.</div>}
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

function JudgeOneClickButton() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleJudgeSignIn = async () => {
    if (!isLoaded || !signIn || !setActive || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/demo/judge-sign-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.ticket) {
        throw new Error(payload?.error || 'Could not issue sign-in ticket');
      }
      const res = await signIn.create({ strategy: 'ticket', ticket: payload.ticket });
      if (res.status === 'complete' && res.createdSessionId) {
        await setActive({ session: res.createdSessionId });
        setLocation('/dashboard');
        return;
      }
      throw new Error('Sign-in did not complete');
    } catch {
      setError('One-click judge sign-in failed. Please try again or use the email and password below.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
      <button
        type="button"
        className="button button-primary"
        style={{ width: '100%' }}
        disabled={!isLoaded || loading}
        onClick={handleJudgeSignIn}
      >
        {loading ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}
        {loading ? 'Signing in as judge…' : 'Sign in as judge (one click)'}
      </button>
      {error && (
        <div className="form-error" role="alert" style={{ padding: '8px 12px', borderRadius: 10, fontSize: 12 }}>
          {error}
        </div>
      )}
    </div>
  );
}

function SignInPage() {
  return <div className="auth-page islamic-pattern">
    <div className="atmosphere-grain" aria-hidden="true" />
    <div className="auth-brand"><Brand /><span>Build with AI. Serve the Ummah.</span></div>
    <div className="demo-access" style={{ width: 'min(440px, 100%)', marginBottom: 16 }}>
      <div className="demo-access-label"><span className="status-dot" /> FOR BUILDGOOD JUDGES · INSTANT ACCESS</div>
      <JudgeOneClickButton />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
        <small>Email: <code>judge@aiforislam.com</code></small>
        <small>Password: <code>RamadanJudge2026!</code></small>
      </div>
    </div>
    <div className="auth-card"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} /></div>
    <Link href="/" className="auth-back">← Back to AI for Islam</Link>
  </div>;
}
function SignUpPage() {
  return <div className="auth-page islamic-pattern"><div className="atmosphere-grain" aria-hidden="true" /><div className="auth-brand"><Brand /><span>Join a community of Muslim builders.</span></div><div className="auth-card"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} /></div><Link href="/" className="auth-back">← Back to AI for Islam</Link></div>;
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
      <Route path="/" component={HomeRedirect} />
      <Route path="/dashboard"><Protected><DashboardPage /></Protected></Route>
      <Route path="/impact"><PublicOrAuthedPage><DashboardPage /></PublicOrAuthedPage></Route>
      <Route path="/mission"><PublicOrAuthedPage><MissionPage /></PublicOrAuthedPage></Route>
      <Route path="/problems"><PublicOrAuthedPage><ProblemsPage /></PublicOrAuthedPage></Route>
      <Route path="/projects"><PublicOrAuthedPage><ProjectsPage /></PublicOrAuthedPage></Route>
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
