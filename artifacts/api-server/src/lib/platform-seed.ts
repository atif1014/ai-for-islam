import { eq } from "drizzle-orm";
import {
  communityMembersTable,
  db,
  expertsTable,
  mentorshipApplicationsTable,
  mentorshipCirclesTable,
  problemsTable,
  problemSolversTable,
  projectMembersTable,
  projectsTable,
} from "@workspace/db";
import { DEMO_EMAIL } from "./community-seed";
import { logger } from "./logger";

const problemSeeds = [
  {
    seedKey: "prob-01-center-ai",
    authorName: "Tariq Al-Khatib",
    organization: "Al-Rahmah Community Center",
    category: "AI & Technology",
    title: "Automate community center programs & Ramadan fundraising with AI",
    description:
      "Our community center runs 14 weekly programs with two part-time staff. We need help using AI tools responsibly to coordinate volunteers, draft donor updates, and track Ramadan fundraising without losing our warm personal touch.",
    summary:
      "Build a lightweight, privacy-safe AI operations toolkit so small masjid staff can manage volunteer schedules, donor updates, and program signups in half the time.",
    rootCauses: [
      "Manual spreadsheets and fragmented WhatsApp groups create volunteer drop-off",
      "Staff spend 12+ hours weekly rewriting routine announcements and grant drafts",
      "No clear guardrails on keeping donor and family data private when using AI tools",
    ],
    solutionPlan: [
      "Audit the top 3 recurring admin bottlenecks with center staff (1 hr)",
      "Set up privacy-safe AI templates for donor updates, program flyers, and volunteer reminders",
      "Train two staff members and three youth volunteers to maintain the workflow",
      "Measure hours saved over the first 2 weeks of Ramadan",
    ],
    skillsNeeded: ["AI automation", "Workflow design", "Fundraising", "Staff training"],
    urgency: "urgent",
    status: "in_progress",
  },
  {
    seedKey: "prob-02-mosque-zoning",
    authorName: "Imam Bilal Siddiqui",
    organization: "Eastview Islamic Society",
    category: "Legal & Advocacy",
    title: "Defend masjid expansion in a municipal zoning & parking dispute",
    description:
      "Our growing congregation applied to expand our youth classroom wing, and the city planning board raised selective parking and noise objections not applied to neighboring venues. We need a land-use attorney and civic organizer to prepare our hearing brief.",
    summary:
      "Prepare a clear municipal land-use and RLUIPA/equal-treatment defense brief with community impact data ahead of the city council zoning hearing.",
    rootCauses: [
      "Inconsistent municipal interpretation of assembly parking ratios",
      "Lack of formal traffic-impact study and documented neighbor support letters",
      "Short 21-day window before the public planning committee hearing",
    ],
    solutionPlan: [
      "Review the city notice of objection and local land-use bylaws with legal counsel",
      "Compile a factual parking-utilization log from two Friday prayers and evening classes",
      "Draft an equal-treatment legal memo and organize supportive neighbors to speak at the hearing",
    ],
    skillsNeeded: ["Land-use law", "Civil rights", "Policy writing", "Community organizing"],
    urgency: "urgent",
    status: "open",
  },
  {
    seedKey: "prob-03-immigration-aid",
    authorName: "Hana Al-Mansoor",
    organization: "Newcomer Welcome Collective",
    category: "Legal & Advocacy",
    title: "Clear plain-language immigration & tenancy intake for newcomer families",
    description:
      "Refugee and newcomer Muslim families in our borough face predatory landlords and confusing asylum/work-permit deadlines. We need a multilingual legal triage checklist and volunteer lawyer referral flow.",
    summary:
      "Create a verified Arabic/Urdu/English tenancy & immigration triage guide backed by a monthly pro-bono legal clinic.",
    rootCauses: [
      "Language barriers leave tenants unaware of unlawful eviction notices",
      "Missed filing deadlines caused by fragmented paper letters and lack of reminders",
      "Local lawyers want to help but lack a structured intake summary before calls",
    ],
    solutionPlan: [
      "Map the top 6 tenancy and permit issues seen at the local masjid food bank",
      "Have a licensed attorney review plain-language checklists in English, Arabic, and Urdu",
      "Launch a 2-hour biweekly intake clinic pairing law students with supervising attorneys",
    ],
    skillsNeeded: ["Immigration law", "Tenancy rights", "Arabic", "Legal intake"],
    urgency: "urgent",
    status: "in_progress",
  },
  {
    seedKey: "prob-04-mental-health",
    authorName: "Sister Khadijah Omar",
    organization: "Sakinah Youth Network",
    category: "Mental Health",
    title: "Faith-informed mental health & burnout workshops for Muslim university students",
    description:
      "Muslim students on campus are experiencing high rates of anxiety, grief, and isolation, yet many hesitate to seek care because mainstream counseling ignores their faith. We need clinicians to co-design a stigma-free support series.",
    summary:
      "Design a 4-session Islamically grounded mental wellbeing curriculum and warm referral directory for Muslim student associations.",
    rootCauses: [
      "Stigma around discussing anxiety and depression in community spaces",
      "Shortage of culturally competent, faith-affirming therapists in campus directories",
      "Student leaders carry heavy peer-support burdens without clinical boundaries",
    ],
    solutionPlan: [
      "Survey 40 students anonymously on top stressors and barriers to care",
      "Co-create 4 workshop modules integrating Prophetic emotional resilience with CBT tools",
      "Publish a vetted directory of Muslim therapists offering sliding-scale sessions",
    ],
    skillsNeeded: ["Clinical psychology", "Youth mentoring", "Curriculum design", "Public speaking"],
    urgency: "soon",
    status: "open",
  },
  {
    seedKey: "prob-05-zakat-audit",
    authorName: "Yousef Abdelrahman",
    organization: "Mercy Local Zakat Fund",
    category: "Finance & Zakat",
    title: "Transparent zakat eligibility tracking & scholar-verified distribution ledger",
    description:
      "Our local zakat committee distributes $180,000 a year to families in hardship, but tracking eight-category eligibility, privacy, and annual donor transparency reports is still done on paper binders.",
    summary:
      "Establish a dignity-preserving digital zakat ledger with scholar-reviewed eligibility rules and anonymized public impact reporting.",
    rootCauses: [
      "Paper intake forms delay emergency rent and utility relief by 10+ days",
      "Committee members lack a standardized fiqh checklist for urgent cases",
      "Donors want transparency without ever exposing recipient identities",
    ],
    solutionPlan: [
      "Review zakat distribution categories with a qualified local scholar",
      "Design a simple encrypted intake and approval workflow for caseworkers",
      "Generate an anonymized quarterly impact summary for the congregation",
    ],
    skillsNeeded: ["Accounting", "Zakat fiqh", "Data privacy", "Operations"],
    urgency: "soon",
    status: "solved",
  },
  {
    seedKey: "prob-06-masjid-solar",
    authorName: "Eng. Kareem Nassar",
    organization: "Green Crescent Masjids",
    category: "Environment & Stewardship",
    title: "Cut masjid utility bills & water waste with a khilafah stewardship audit",
    description:
      "Three suburban masjids spend over $4,000/month on HVAC and wudu water usage during Ramadan. As caretakers of the earth, we want engineers to run an energy and water audit and prepare a municipal green-grant application.",
    summary:
      "Conduct a practical HVAC, lighting, and wudu water conservation audit across three masjids and unlock municipal sustainability grants.",
    rootCauses: [
      "Aging thermostats run full-building heating/cooling between prayer times",
      "High-flow wudu faucets waste thousands of liters every Jumu'ah",
      "Masjid boards are unaware of 50–70% municipal clean-energy rebates",
    ],
    solutionPlan: [
      "Collect 12 months of utility bills and walk through mechanical rooms",
      "Install low-flow aerators and prayer-schedule smart thermostat zones",
      "Submit municipal green-building rebate and solar feasibility applications",
    ],
    skillsNeeded: ["Sustainability", "Electrical engineering", "Grant writing", "Facility operations"],
    urgency: "flexible",
    status: "in_progress",
  },
  {
    seedKey: "prob-07-school-ai-literacy",
    authorName: "Principal Maryam Haddad",
    organization: "Al-Huda Islamic Academy",
    category: "Education",
    title: "Ethical AI literacy & builder curriculum for Muslim middle & high schoolers",
    description:
      "Our students use AI daily for homework, but we want them to become ethical builders—not passive consumers. We need engineers and educators to help us craft a 6-week hands-on AI & Islamic ethics module.",
    summary:
      "Launch a 6-week project-based AI literacy and ethics curriculum where students build small community-service tools.",
    rootCauses: [
      "Teachers lack practical, age-appropriate AI lesson plans and integrity guidelines",
      "Students see AI only as a shortcut rather than a tool for problem-solving",
      "Limited connection between school classrooms and Muslim tech mentors",
    ],
    solutionPlan: [
      "Draft an Islamic AI ethics charter covering truthfulness (sidq), amanah, and bias",
      "Create 6 hands-on labs where students design a project helping their local neighborhood",
      "Host a Demo Day judged by Muslim engineers and community leaders",
    ],
    skillsNeeded: ["AI education", "Curriculum design", "Software engineering", "Youth mentoring"],
    urgency: "soon",
    status: "open",
  },
  {
    seedKey: "prob-08-workplace-discrimination",
    authorName: "Samira Darwish",
    organization: "Fair Workplace Muslim Advocacy",
    category: "Legal & Advocacy",
    title: "Rapid-response guide for workplace prayer accommodation & hijab discrimination",
    description:
      "Young Muslim professionals and nurses frequently contact us when denied Jumu'ah breaks or facing biased HR write-ups. We need employment lawyers and HR leaders to build a clear know-your-rights kit and template letters.",
    summary:
      "Publish a legally vetted workplace accommodation toolkit with respectful request templates and escalation steps.",
    rootCauses: [
      "Employees wait until a dispute escalates before documenting incidents in writing",
      "Managers often misunderstand simple, zero-cost religious accommodations",
      "Lack of accessible legal templates tailored to healthcare, tech, and retail roles",
    ],
    solutionPlan: [
      "Review common accommodation scenarios with an employment attorney",
      "Draft polite, legally sound email templates for prayer breaks, Eid leave, and dress code",
      "Build a confidential triage checklist for when to escalate to legal aid",
    ],
    skillsNeeded: ["Employment law", "HR strategy", "Copywriting", "Advocacy"],
    urgency: "soon",
    status: "open",
  },
  {
    seedKey: "prob-09-media-narrative",
    authorName: "Zayd Al-Faruqi",
    organization: "Ummah Civic Media Lab",
    category: "Media & Advocacy",
    title: "Counter local anti-Muslim misinformation with verified civic storytelling",
    description:
      "Local community charities and food drives rarely get positive coverage while sensationalized narratives spread rapidly online. We need journalists, video editors, and strategists to train 10 youth storytellers.",
    summary:
      "Equip Muslim youth communicators with fact-based storytelling workflows and rapid press-response templates.",
    rootCauses: [
      "Community organizations lack ready press kits and high-resolution impact stories",
      "Youth creators want to advocate effectively but need journalism & verification training",
      "No shared media response playbook when local misinformation spikes",
    ],
    solutionPlan: [
      "Run two live workshops on ethical journalism, verification, and short-form storytelling",
      "Produce 5 spotlight stories highlighting masjid food banks, clinics, and scholarships",
      "Create a reusable local press kit for community leaders",
    ],
    skillsNeeded: ["Journalism", "Video production", "Communications", "Social media"],
    urgency: "flexible",
    status: "open",
  },
  {
    seedKey: "prob-10-free-clinic-triage",
    authorName: "Dr. Lubna Qureshi",
    organization: "Shifa Free Community Clinic",
    category: "Health & Medicine",
    title: "Streamline uninsured patient follow-up & medication access at our weekend clinic",
    description:
      "Our masjid-affiliated free clinic sees 65 uninsured patients every Saturday, but many miss lab follow-ups or cannot afford insulin refills. We need a healthcare ops lead and developer to improve patient reminders.",
    summary:
      "Build a HIPAA-conscious patient follow-up and pharmacy-assistance workflow for a volunteer-run free community clinic.",
    rootCauses: [
      "Rotating volunteer doctors lack quick visibility into overdue lab results",
      "Patients struggle to navigate manufacturer prescription-assistance forms",
      "Manual phone follow-ups overwhelm two volunteer nurses",
    ],
    solutionPlan: [
      "Map the Saturday intake-to-follow-up workflow with clinic physicians",
      "Create a simple multilingual SMS reminder and prescription-assistance checklist",
      "Train pre-med student volunteers to run the follow-up desk",
    ],
    skillsNeeded: ["Healthcare operations", "Medicine", "Patient privacy", "Software"],
    urgency: "urgent",
    status: "solved",
  },
  {
    seedKey: "prob-11-youth-career-bridge",
    authorName: "Omar Benali",
    organization: "Future Builders Youth Hub",
    category: "Youth & Community",
    title: "Bridge first-generation Muslim teens into AI, engineering & medical apprenticeships",
    description:
      "Talented Muslim high-schoolers in underserved neighborhoods rarely meet engineers, doctors, or founders who look like them. We want to pair 25 teens with mentors for a 6-week spring career sprint.",
    summary:
      "Launch a structured 6-week mentorship and portfolio sprint connecting first-generation Muslim teens with professionals.",
    rootCauses: [
      "Students lack professional networks for internships, shadowing, and college essays",
      "Parents want safe, values-aligned mentorship environments",
      "Busy professionals need a low-friction 1-hour/week structure to participate",
    ],
    solutionPlan: [
      "Match 25 students by career interest across medicine, AI/software, law, and design",
      "Provide a 6-week conversation guide covering portfolios, resumes, and ethics",
      "Close with a community showcase celebrating student projects",
    ],
    skillsNeeded: ["Career mentoring", "College admissions", "Software engineering", "Medicine"],
    urgency: "soon",
    status: "in_progress",
  },
  {
    seedKey: "prob-12-food-waste-redistribution",
    authorName: "Aisha Al-Sadiq",
    organization: "Barakah Harvest Network",
    category: "Environment & Stewardship",
    title: "Coordinate surplus Ramadan iftar rescue from masjids & halal caterers",
    description:
      "Every weekend in Ramadan, hundreds of trays of untouched halal food go to waste after community iftars while shelters and student dorms nearby need meals. We need logistics and dispatch help to rescue surplus food safely.",
    summary:
      "Set up a 90-minute post-iftar volunteer dispatch route connecting halal caterers and masjids with shelters and families.",
    rootCauses: [
      "No real-time alert when a banquet or masjid has surplus trays ready for pickup",
      "Food safety labeling and insulated transport bins are inconsistent",
      "Volunteer drivers need simple neighborhood routing",
    ],
    solutionPlan: [
      "Onboard 6 local masjids and 4 halal restaurants onto a nightly surplus alert form",
      "Equip 12 volunteer drivers with food-safety guidelines and insulated carriers",
      "Log meals rescued weekly to share on the public stewardship dashboard",
    ],
    skillsNeeded: ["Logistics", "Operations", "Community organizing", "Web development"],
    urgency: "urgent",
    status: "solved",
  },
];

const projectSeeds = [
  {
    seedKey: "proj-01-quran-tutor",
    title: "IqraAI — Gentle AI Quran Tutor for Kids",
    tagline: "Interactive tajwid listening & playful memorization companion built with scholars.",
    problemSolved:
      "Muslim families in diaspora communities often wait months for qualified Quran teachers or struggle to keep children engaged between weekend classes.",
    teamName: "Noor Builders Collective",
    teamMembers: ["Yusuf Khan", "Ustadha Nadia", "Bilal Mansoor"],
    currentMilestone: "Fine-tuning Arabic phoneme recognition for Surah Al-Fatihah & Juz Amma with 3 certified qaris.",
    techStack: ["Whisper ASR", "PyTorch", "React Native", "Scholar QA"],
    progress: 72,
    needs: ["ML Speech Engineer", "Certified Tajwid Reviewer", "Child UX Designer"],
    category: "Education & Mentorship",
    followersCount: 64,
    status: "active",
  },
  {
    seedKey: "proj-02-halal-food-security",
    title: "BarakahMap — Halal Food-Security & Pantry Locator",
    tagline: "Real-time neighborhood map of halal food banks, community fridges, and iftar rescues.",
    problemSolved:
      "Low-income Muslim families and refugees often cannot use general food pantries due to dietary restrictions and outdated operating hours.",
    teamName: "Mercy Civic Tech",
    teamMembers: ["Amina Rahman", "Aisha Al-Sadiq", "Tariq Ziad"],
    currentMilestone: "Piloting live pantry inventory SMS updates across 14 masjids in Toronto and Detroit.",
    techStack: ["Next.js", "PostGIS", "Twilio SMS", "OpenStreetMap"],
    progress: 65,
    needs: ["GIS Developer", "Masjid Outreach Leads", "Multilingual Translators"],
    category: "Environment & Stewardship",
    followersCount: 49,
    status: "active",
  },
  {
    seedKey: "proj-03-legal-aid-ai",
    title: "Mizan — AI Legal-Aid Assistant for Immigrants & Tenants",
    tagline: "Multilingual legal document explainer & pro-bono lawyer triage grounded in justice.",
    problemSolved:
      "Newcomer families receive dense eviction notices and immigration letters in English and miss critical legal deadlines before reaching an attorney.",
    teamName: "Adl Labs",
    teamMembers: ["Hana Al-Mansoor", "Sami Al-Jundi", "Layla Farouk"],
    currentMilestone: "Testing Arabic/Urdu/English notice summarization with 5 immigration and tenancy attorneys.",
    techStack: ["RAG Pipeline", "TypeScript", "PostgreSQL", "Human-in-the-loop Legal QA"],
    progress: 54,
    needs: ["Immigration Attorney Mentor", "AI Safety Reviewer", "Seed Grant Advisor"],
    category: "Legal & Advocacy",
    followersCount: 83,
    status: "active",
  },
  {
    seedKey: "proj-04-masjid-energy",
    title: "KhilafahGrid — Masjid Energy & Water Stewardship Tracker",
    tagline: "Smart utility dashboard helping masjids cut carbon, HVAC costs, and wudu water waste.",
    problemSolved:
      "Community centers lose thousands of dollars yearly to inefficient schedules while missing an opportunity to model Islamic earth stewardship.",
    teamName: "Green Crescent Engineers",
    teamMembers: ["Kareem Nassar", "Zainab Patel"],
    currentMilestone: "Deploying IoT meter dashboards in 3 pilot masjids and automating municipal green-grant reports.",
    techStack: ["IoT Telemetry", "Python", "Recharts", "Climate Analytics"],
    progress: 48,
    needs: ["Climate Policy Mentor", "Embedded Systems Engineer", "Volunteer Electricians"],
    category: "Environment & Stewardship",
    followersCount: 38,
    status: "active",
  },
  {
    seedKey: "proj-05-anti-islamophobia",
    title: "AmanahWatch — Anti-Islamophobia Incident Reporter & Legal Bridge",
    tagline: "Trauma-informed incident documentation connecting victims with civil-rights advocates.",
    problemSolved:
      "Bias incidents go underreported because victims lack a safe, private way to document evidence and immediately find legal or counseling support.",
    teamName: "Civic Dignity Initiative",
    teamMembers: ["Samira Darwish", "Rami Haddad", "Noor Al-Din"],
    currentMilestone: "Completing end-to-end encrypted evidence vault and civil-rights intake export.",
    techStack: ["Zero-Knowledge Encryption", "React", "Node.js", "AI Triage"],
    progress: 61,
    needs: ["Security Auditor", "Civil Rights Counsel", "Trauma-Informed UX Mentor"],
    category: "Legal & Advocacy",
    followersCount: 71,
    status: "active",
  },
  {
    seedKey: "proj-06-zakat-optimizer",
    title: "SadaqahLens — Transparent Zakat Distribution Optimizer",
    tagline: "Privacy-first case management & impact analytics for local masjid zakat committees.",
    problemSolved:
      "Local zakat committees need faster emergency relief disbursement with full fiqh compliance and dignified recipient privacy.",
    teamName: "Ihsan FinTech Guild",
    teamMembers: ["Yousef Abdelrahman", "Farah Siddiqui", "Imran Malik"],
    currentMilestone: "Launching scholar-reviewed 8-asnaf verification rules and anonymized donor impact cards.",
    techStack: ["TypeScript", "Drizzle ORM", "AI Case Triage", "Audit Trails"],
    progress: 82,
    needs: ["Islamic Finance Scholar", "Nonprofit CPA", "Beta Masjid Committees"],
    category: "Finance & Zakat",
    followersCount: 57,
    status: "launching",
  },
  {
    seedKey: "proj-07-youth-ai-studio",
    title: "UmmahBuilders — Open AI & Coding Studio for Muslim Youth",
    tagline: "Project-based mentorship platform turning Muslim teens into ethical AI creators.",
    problemSolved:
      "Muslim youth are heavy consumers of social media and AI apps but lack guided, values-centered pathways to build technology for good.",
    teamName: "Future Builders Hub",
    teamMembers: ["Omar Benali", "Maryam Haddad"],
    currentMilestone: "Running Spring Cohort 1 with 40 high-schoolers building neighborhood impact apps.",
    techStack: ["Web Sandboxes", "LLM Mentors", "GitHub Classroom"],
    progress: 40,
    needs: ["ML Mentors", "Curriculum Reviewers", "Scholarship Sponsors"],
    category: "Education & Mentorship",
    followersCount: 92,
    status: "active",
  },
  {
    seedKey: "proj-08-islamic-knowledge-graph",
    title: "HikmahGraph — Scholar-Verified Islamic Knowledge Navigator",
    tagline: "Citation-strict AI research assistant indexing classical & contemporary scholarship.",
    problemSolved:
      "Generic AI chatbots hallucinate Islamic rulings and misquote scripture; students and researchers need strictly cited, scholar-curated search.",
    teamName: "Ilm Research Collective",
    teamMembers: ["Dr. Hamza Idris", "Fatima Zahra", "Salman Qadri"],
    currentMilestone: "Indexing 12,000 verified classical excerpts with zero-hallucination citation verification.",
    techStack: ["Vector Search", "Citation Verification", "Arabic NLP", "Scholar Review"],
    progress: 35,
    needs: ["Arabic NLP Researcher", "Usul al-Fiqh Advisors", "Evaluation Volunteers"],
    category: "Faith & Community",
    followersCount: 118,
    status: "active",
  },
];

const circleSeeds = [
  {
    seedKey: "circle-ai-ml",
    title: "Applied AI & Machine Learning for Social Justice",
    track: "AI & ML",
    mentorName: "Yusuf Khan",
    mentorProfession: "Staff AI & Full-Stack Engineer",
    description:
      "Weekly builder circle for students and project teams shipping ethical AI tools—covering RAG, evaluation, Arabic NLP, and deploying real community apps.",
    schedule: "Tuesdays · 7:00 PM EST · 6-week cohort",
    capacity: 14,
    enrolledCount: 9,
    skills: ["LLMs & RAG", "Python", "AI Safety", "System Design"],
  },
  {
    seedKey: "circle-law-advocacy",
    title: "Law, Civil Rights & Community Advocacy Circle",
    track: "Law & Advocacy",
    mentorName: "Layla Al-Mansoor",
    mentorProfession: "Civil Rights & Nonprofit Attorney",
    description:
      "Hands-on mentorship for pre-law students, masjid boards, and civic organizers navigating zoning, immigration rights, workplace accommodations, and nonprofit governance.",
    schedule: "Thursdays · 8:00 PM EST · Biweekly",
    capacity: 12,
    enrolledCount: 8,
    skills: ["Civil Rights", "Nonprofit Law", "Policy Advocacy", "Legal Research"],
  },
  {
    seedKey: "circle-software",
    title: "From Consumer to Builder: Full-Stack Product Craft",
    track: "Software Engineering",
    mentorName: "Amina Rahman",
    mentorProfession: "Principal Product Designer & Community Organizer",
    description:
      "Learn how to take a community problem from plain-language discovery to a polished, accessible web app—paired with live portfolio reviews.",
    schedule: "Saturdays · 11:00 AM EST · 6-week cohort",
    capacity: 16,
    enrolledCount: 11,
    skills: ["Product Strategy", "UX Design", "React & TypeScript", "Accessibility"],
  },
  {
    seedKey: "circle-medicine",
    title: "Muslim Pre-Med & Community Health Leadership",
    track: "Medicine & Health",
    mentorName: "Dr. Tariq Al-Mansoor",
    mentorProfession: "Internal Medicine Physician & Clinic Director",
    description:
      "Guidance for Muslim high-school and university students pursuing medicine, public health, and free community clinic leadership.",
    schedule: "Sundays · 5:00 PM EST · Biweekly",
    capacity: 15,
    enrolledCount: 10,
    skills: ["Medical School Prep", "Public Health", "Clinic Operations", "Bioethics"],
  },
  {
    seedKey: "circle-business",
    title: "Ethical Entrepreneurship & Halal Venture Lab",
    track: "Business & Entrepreneurship",
    mentorName: "Ibrahim Al-Sharif",
    mentorProfession: "Social Entrepreneur & Impact Investor",
    description:
      "Build sustainable, riba-free ventures and community nonprofits with clear unit economics, grant strategy, and mission-aligned leadership.",
    schedule: "Wednesdays · 7:30 PM EST · 6-week cohort",
    capacity: 12,
    enrolledCount: 7,
    skills: ["Fundraising", "Impact Business Models", "Financial Planning", "Pitching"],
  },
  {
    seedKey: "circle-islamic-leadership",
    title: "Islamic Studies, Ethics & Activist Leadership",
    track: "Islamic Studies & Leadership",
    mentorName: "Ustadha Maryam Al-Qasim",
    mentorProfession: "Islamic Educator & Youth Mentor",
    description:
      "Root your activism and technology work in Qur'anic justice ('Adl), stewardship (Khilafah), and Prophetic character through guided study and reflection.",
    schedule: "Fridays · 6:30 PM EST · Weekly",
    capacity: 20,
    enrolledCount: 14,
    skills: ["Islamic Ethics", "Community Organizing", "Youth Leadership", "Khilafah"],
  },
];

export async function seedPlatformData(): Promise<void> {
  try {
    const [demoMember] = await db
      .select()
      .from(communityMembersTable)
      .where(eq(communityMembersTable.email, DEMO_EMAIL));

    const experts = await db.select().from(expertsTable);
    const firstExpert = experts[0];

    // 1. Seed Problems
    for (const p of problemSeeds) {
      await db
        .insert(problemsTable)
        .values({
          ...p,
          memberId: demoMember?.id ?? null,
        })
        .onConflictDoNothing({ target: problemsTable.seedKey });
    }

    const seededProblems = await db.select().from(problemsTable);
    const centerProb = seededProblems.find((p) => p.seedKey === "prob-01-center-ai");
    const solarProb = seededProblems.find((p) => p.seedKey === "prob-06-masjid-solar");

    if (centerProb) {
      await db
        .insert(problemSolversTable)
        .values({
          problemId: centerProb.id,
          memberId: demoMember?.id ?? null,
          solverName: demoMember?.name ?? "Amina Rahman",
          note: "Auditing volunteer signup & donor update workflows this week.",
        })
        .onConflictDoNothing();
    }
    if (solarProb) {
      await db
        .insert(problemSolversTable)
        .values({
          problemId: solarProb.id,
          memberId: null,
          solverName: "Eng. Kareem Nassar",
          note: "Leading utility bill analysis and smart thermostat zoning.",
        })
        .onConflictDoNothing();
    }

    // 2. Seed Projects
    for (const proj of projectSeeds) {
      await db
        .insert(projectsTable)
        .values({
          ...proj,
          memberId: demoMember?.id ?? null,
        })
        .onConflictDoNothing({ target: projectsTable.seedKey });
    }

    const seededProjects = await db.select().from(projectsTable);
    const quranProj = seededProjects.find((p) => p.seedKey === "proj-01-quran-tutor");
    if (quranProj && demoMember) {
      await db
        .insert(projectMembersTable)
        .values({
          projectId: quranProj.id,
          memberId: demoMember.id,
          memberName: demoMember.name,
          role: "helper",
          note: "Helping design the child-friendly pronunciation feedback screen.",
        })
        .onConflictDoNothing();
    }

    // 3. Seed Mentorship Circles
    for (const circle of circleSeeds) {
      const matchedExp = experts.find((e) =>
        e.name.toLowerCase().includes(circle.mentorName.split(" ")[0].toLowerCase()),
      );
      await db
        .insert(mentorshipCirclesTable)
        .values({
          ...circle,
          mentorExpertId: matchedExp?.id ?? firstExpert?.id ?? null,
        })
        .onConflictDoNothing({ target: mentorshipCirclesTable.seedKey });
    }

    // 4. Seed initial mentorship applications if empty
    const existingApps = await db.select().from(mentorshipApplicationsTable);
    if (existingApps.length === 0) {
      const circles = await db.select().from(mentorshipCirclesTable);
      const aiCircle = circles.find((c) => c.seedKey === "circle-ai-ml");
      const lawCircle = circles.find((c) => c.seedKey === "circle-law-advocacy");
      const medCircle = circles.find((c) => c.seedKey === "circle-medicine");

      await db.insert(mentorshipApplicationsTable).values([
        {
          memberId: demoMember?.id ?? null,
          circleId: aiCircle?.id ?? null,
          applicantName: demoMember?.name ?? "Amina Rahman",
          applicantRole: "Community Center Project Lead",
          track: "AI & ML",
          goals: "Build a privacy-safe AI assistant to help local masjids manage Ramadan programs and fundraising.",
          matchedMentorName: aiCircle?.mentorName ?? "Yusuf Khan",
          matchedExpertId: aiCircle?.mentorExpertId ?? firstExpert?.id ?? null,
          matchScore: 96,
          matchReason: "Direct experience deploying applied AI workflows and mentoring community builders on ethical LLM systems.",
          sessionRequested: true,
          status: "session_requested",
        },
        {
          memberId: null,
          circleId: lawCircle?.id ?? null,
          applicantName: "Eastview Youth Advocacy Team",
          applicantRole: "Masjid Civic Committee",
          track: "Law & Advocacy",
          goals: "Prepare a clear municipal zoning brief and know-your-rights workshops for local Muslim families.",
          matchedMentorName: lawCircle?.mentorName ?? "Layla Al-Mansoor",
          matchedExpertId: lawCircle?.mentorExpertId ?? firstExpert?.id ?? null,
          matchScore: 94,
          matchReason: "Specializes in civil rights, nonprofit governance, and municipal advocacy for Muslim institutions.",
          sessionRequested: true,
          status: "active",
        },
        {
          memberId: null,
          circleId: medCircle?.id ?? null,
          applicantName: "Zainab Al-Khatib",
          applicantRole: "High-School Senior (Pre-Med)",
          track: "Medicine & Health",
          goals: "Seeking a Muslim physician mentor to guide university pre-med planning and free clinic volunteering.",
          matchedMentorName: medCircle?.mentorName ?? "Dr. Tariq Al-Mansoor",
          matchedExpertId: medCircle?.mentorExpertId ?? firstExpert?.id ?? null,
          matchScore: 95,
          matchReason: "Internal medicine physician who actively mentors Muslim youth and leads a weekend community clinic.",
          sessionRequested: false,
          status: "matched",
        },
      ]);
    }

    logger.info("Platform data (problems, projects, mentorship circles) ready");
  } catch (error) {
    logger.error({ error }, "Failed to seed platform data");
  }
}
