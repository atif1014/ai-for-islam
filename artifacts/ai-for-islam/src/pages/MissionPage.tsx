import { Link } from 'wouter';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Globe2,
  HandHeart,
  Scale,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { SCRIPTURE } from '@/data/scripture';
import { ArabicVerseCard, ScrollReveal } from '@/components/MotionPrimitives';
import { ConsumersToBuildersJourney } from '@/components/Infographics';
import { EditorialImageCard } from '@/components/EditorialImageCard';

const coreValues = [
  {
    name: 'Knowledge',
    arabicName: 'العلم · ‘Ilm',
    icon: BookOpen,
    summary:
      'Pursuing deep technical mastery alongside timeless Islamic wisdom so our youth lead with both intellect and integrity.',
    quote: SCRIPTURE.q20_114,
  },
  {
    name: 'Stewardship',
    arabicName: 'الخلافة · Khilafah',
    icon: Globe2,
    summary:
      'Honoring our sacred trust as caretakers of this earth—protecting communities, resources, and future generations with active responsibility.',
    quote: SCRIPTURE.q2_30,
  },
  {
    name: 'Service',
    arabicName: 'الخدمة · Khidmah',
    icon: HandHeart,
    summary:
      'Pledging our professional hours and AI capabilities to lift burdens from masjids, families, youth, and charities.',
    quote: SCRIPTURE.h_muslim_2699,
  },
  {
    name: 'Cooperation',
    arabicName: 'التعاون · Ta‘awun',
    icon: UsersRound,
    summary:
      'Uniting scholars, engineers, doctors, lawyers, and youth into one collaborative network where nobody builds alone.',
    quote: SCRIPTURE.q5_2,
  },
  {
    name: 'Excellence',
    arabicName: 'الإحسان · Ihsan',
    icon: Sparkles,
    summary:
      'Refusing mediocrity in what we build for the Ummah—bringing world-class engineering, scholarship, and compassion together.',
    quote: SCRIPTURE.q16_90,
  },
  {
    name: 'Trust',
    arabicName: 'الأمانة · Amanah',
    icon: ShieldCheck,
    summary:
      'Treating every skill, dataset, community problem, and donor dollar as a sacred trust upheld by clear moral balance.',
    quote: SCRIPTURE.q57_25,
  },
  {
    name: 'Justice',
    arabicName: 'العدل · ‘Adl',
    icon: Scale,
    summary:
      'Standing firmly for truth, fairness, and dignity—even when it is inconvenient—and building technology that defends the vulnerable.',
    quote: SCRIPTURE.q4_135,
  },
];

export function MissionPage() {
  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Who we are · Identity & Purpose</span>
          <h1>Empowering Muslims to build with AI and serve the Ummah.</h1>
          <p>
            AI for Islam brings Muslim youth, scholars and professionals together to use AI,
            knowledge and skills in service of the Ummah and all humanity — moving from consumers
            of technology to builders, and from bystanders to caretakers (khalifah) of this earth.
          </p>
        </div>
        <Link href="/problems" className="button button-primary">
          Bring a problem <ArrowRight size={16} />
        </Link>
      </div>

      <ScrollReveal>
        <div className="roadmap-intro">
          <div className="roadmap-intro-art islamic-pattern">
            <img src="/brand/ai-for-islam-lockup.png" alt="AI for Islam" />
          </div>
          <div className="mission-pillars">
            <div>
              <span className="overline overline-cyan">Our Mission</span>
              <h2>
                Connect Muslim professionals, scholars &amp; youth to <em>share skills and build together.</em>
              </h2>
              <p>
                We connect Muslim professionals, scholars and youth to share skills, mentor the
                next generation, and use AI, sacred and worldly knowledge to solve real community
                problems — guided by Islamic values.
              </p>
            </div>
            <div className="mission-divider" />
            <div>
              <span className="overline">Our Vision</span>
              <h3>An Ummah where every Muslim is a builder and a caretaker of the earth.</h3>
              <p>
                We envision an Ummah that no longer passively consumes technology built without its
                values — where every Muslim uses AI and their God-given gifts to build ethical
                tools, mentor youth, strengthen institutions and serve humanity, standing for
                justice and caring for the earth.
              </p>
            </div>
          </div>
        </div>
      </ScrollReveal>

      <section className="mission-section">
        <div className="section-header-inline">
          <div>
            <span className="eyebrow">Seven Anchors of Identity</span>
            <h2>Our Core Islamic Values</h2>
          </div>
          <p>
            Every workflow, AI match, project, and mentorship circle on AI for Islam is guided by
            seven Qur’anic and Prophetic principles.
          </p>
        </div>

        <div className="values-grid">
          {coreValues.map((val) => {
            const Icon = val.icon;
            return (
              <ScrollReveal key={val.name}>
                <article className="value-card">
                  <div className="value-card-top">
                    <span className="step-icon">
                      <Icon size={20} />
                    </span>
                    <span className="value-arabic-label">{val.arabicName}</span>
                  </div>
                  <h3>{val.name}</h3>
                  <p className="value-summary">{val.summary}</p>
                  <div className="value-scripture">
                    <p className="arabic-script-sm" lang="ar" dir="rtl">
                      {val.quote.arabic}
                    </p>
                    <p className="value-translation">“{val.quote.translation}”</p>
                    <span className="arabic-source">{val.quote.reference}</span>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      <ConsumersToBuildersJourney />

      <div className="editorial-photo-grid">
        <EditorialImageCard
          src="/images/masjid-blue-hour.jpg"
          alt="Contemporary Islamic community center and mosque exterior illuminated in twilight blue hour with cyan architectural lights"
          eyebrow="Sacred Spaces · Civic Anchors"
          caption="Strengthening masjids and community centers with ethical AI tools, legal resilience, and volunteer expertise."
        />
        <EditorialImageCard
          src="/images/community-stewardship.jpg"
          alt="Diverse Muslim volunteers organizing a community food pantry and legal-aid help desk in a modern civic center"
          eyebrow="Khilafah in Action"
          caption="Translating stewardship of the earth into practical care—food security, immigrant legal aid, and neighborhood dignity."
        />
      </div>

      <ScrollReveal>
        <section className="activist-role-section">
          <div className="activist-role-header">
            <span className="eyebrow">Our Role as Muslims</span>
            <h2>
              Every Muslim is an activist—a <em>caretaker of this earth.</em>
            </h2>
            <p>
              Islam does not ask us to withdraw from the world’s pain or wait for others to fix
              injustice. Our primary role as believers is active stewardship (khilafah): planting
              even at the final hour, standing up against oppression, and putting our hands,
              voices, and technology to work for what is right.
            </p>
          </div>

          <div className="scripture-trio">
            <ArabicVerseCard
              compact
              arabic={SCRIPTURE.q3_110.arabic}
              translation={SCRIPTURE.q3_110.translation}
              source={SCRIPTURE.q3_110.reference}
            />
            <ArabicVerseCard
              compact
              arabic={SCRIPTURE.h_bukhari_2444.arabic}
              translation={SCRIPTURE.h_bukhari_2444.translation}
              source={SCRIPTURE.h_bukhari_2444.reference}
            />
            <ArabicVerseCard
              compact
              arabic={SCRIPTURE.h_adab_479.arabic}
              translation={SCRIPTURE.h_adab_479.translation}
              source={SCRIPTURE.h_adab_479.reference}
            />
          </div>
        </section>
      </ScrollReveal>

      <section className="roadmap-cta">
        <span className="cta-ornament">
          <Compass size={26} />
        </span>
        <div>
          <span className="overline overline-cyan">Put your skills in motion</span>
          <h2>
            Build with AI.<br />
            <em>Serve the Ummah.</em>
          </h2>
          <p>
            Bring a community problem to solve, back a Muslim AI project, or mentor the next
            generation of builders.
          </p>
          <div className="hero-actions">
            <Link href="/problems" className="button button-primary">
              Explore Problems Board <ArrowRight size={15} />
            </Link>
            <Link href="/projects" className="button button-outline light-outline">
              View Projects Showcase
            </Link>
            <Link href="/mentorship" className="button button-outline light-outline">
              Join Mentorship
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
