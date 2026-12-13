import { createClerkClient } from "@clerk/backend";
import { eq, inArray, sql } from "drizzle-orm";
import {
  communityMembersTable,
  db,
  expertsTable,
  matchesTable,
  needsTable,
} from "@workspace/db";
import { logger } from "./logger";

export const DEMO_EMAIL = "judge@aiforislam.com";
export const DEMO_PASSWORD = "RamadanJudge2026!";
const clerkSecret = process.env.CLERK_SECRET_KEY;
if (!clerkSecret) throw new Error("CLERK_SECRET_KEY must be set to enable member sign-in.");
export const clerkClient = createClerkClient({ secretKey: clerkSecret });

const expertSeeds = [
  {
    seedKey: "demo-judge",
    name: "Amina Rahman",
    profession: "Product designer & community organizer",
    skills: ["UX design", "Product strategy", "Nonprofit websites", "Mentoring"],
    languages: ["English", "Urdu"],
    location: "Toronto, Canada",
    timezone: "America/Toronto",
    availability: "Evenings & weekends",
    pledgedHours: 12,
    bio: "I help Muslim-led organizations turn good intentions into clear, welcoming digital experiences. Happy to mentor a young designer too.",
    category: "Design & Technology",
    isDemo: true,
  },
  {
    seedKey: "expert-02",
    name: "Yusuf Khan",
    profession: "Full-stack software engineer",
    skills: ["Web development", "Donation platforms", "Node.js", "Accessibility"],
    languages: ["English", "Arabic"],
    location: "New York, USA",
    timezone: "America/New_York",
    availability: "Weeknights",
    pledgedHours: 10,
    bio: "I build accessible tools for nonprofits and local Muslim communities. I can help scope and ship a first version.",
    category: "Design & Technology",
  },
  {
    seedKey: "expert-03",
    name: "Dr. Safiya Malik",
    profession: "Family physician",
    skills: ["Primary care", "Health education", "Youth mentorship", "Public health"],
    languages: ["English", "Punjabi"],
    location: "Chicago, USA",
    timezone: "America/Chicago",
    availability: "Sunday afternoons",
    pledgedHours: 8,
    bio: "A family doctor who loves helping young people see a path into medicine and making health information easier to understand.",
    category: "Health & Medicine",
  },
  {
    seedKey: "expert-04",
    name: "Omar El-Sayed",
    profession: "Nonprofit finance director",
    skills: ["Bookkeeping", "Financial planning", "Grant budgets", "QuickBooks"],
    languages: ["English", "Arabic"],
    location: "London, UK",
    timezone: "Europe/London",
    availability: "Flexible, 2 evenings weekly",
    pledgedHours: 6,
    bio: "I help small charities build clear, sustainable finances and prepare funder-ready budgets.",
    category: "Business & Finance",
  },
  {
    seedKey: "expert-05",
    name: "Maryam Chowdhury",
    profession: "Secondary school teacher",
    skills: ["Curriculum design", "Tutoring", "Youth development", "Public speaking"],
    languages: ["English", "Bengali"],
    location: "Birmingham, UK",
    timezone: "Europe/London",
    availability: "Saturday mornings",
    pledgedHours: 10,
    bio: "A teacher and mentor committed to helping Muslim teens build confidence, study skills, and a sense of possibility.",
    category: "Education & Mentorship",
  },
  {
    seedKey: "expert-06",
    name: "Zainab Ahmed",
    profession: "Employment lawyer",
    skills: ["Contract review", "Employment law", "Policy writing", "Legal research"],
    languages: ["English", "Somali"],
    location: "Minneapolis, USA",
    timezone: "America/Chicago",
    availability: "One evening a week",
    pledgedHours: 5,
    bio: "I offer practical legal guidance to community organizations and early-career Muslim professionals.",
    category: "Legal & Advocacy",
  },
  {
    seedKey: "expert-07",
    name: "Bilal Mahmood",
    profession: "Cybersecurity engineer",
    skills: ["Security reviews", "Cloud infrastructure", "Privacy", "Risk assessment"],
    languages: ["English", "Urdu"],
    location: "Vancouver, Canada",
    timezone: "America/Vancouver",
    availability: "Weekends",
    pledgedHours: 8,
    bio: "I help mission-driven teams protect their systems and the people who trust them.",
    category: "Design & Technology",
  },
  {
    seedKey: "expert-08",
    name: "Dr. Layla Hassan",
    profession: "Clinical psychologist",
    skills: ["Youth wellbeing", "Trauma-informed care", "Workshop design", "Counselling"],
    languages: ["English", "Arabic"],
    location: "Sydney, Australia",
    timezone: "Australia/Sydney",
    availability: "Sunday evenings",
    pledgedHours: 6,
    bio: "I support culturally grounded mental-health education for Muslim families and young people.",
    category: "Health & Medicine",
  },
  {
    seedKey: "expert-09",
    name: "Hamza Siddiqui",
    profession: "Brand strategist",
    skills: ["Brand identity", "Copywriting", "Campaigns", "Social media"],
    languages: ["English", "Hindi"],
    location: "Dallas, USA",
    timezone: "America/Chicago",
    availability: "Friday mornings",
    pledgedHours: 7,
    bio: "I help community initiatives tell their story with clarity, care, and a voice that feels like them.",
    category: "Communications & Media",
  },
  {
    seedKey: "expert-10",
    name: "Nadia Ibrahim",
    profession: "Data analyst",
    skills: ["Data visualization", "Survey design", "Excel", "Impact measurement"],
    languages: ["English", "French"],
    location: "Montreal, Canada",
    timezone: "America/Toronto",
    availability: "Two evenings weekly",
    pledgedHours: 9,
    bio: "I turn community data into useful decisions and help nonprofits measure what is changing.",
    category: "Research & Impact",
  },
  {
    seedKey: "expert-11",
    name: "Abdul Kareem",
    profession: "Islamic studies educator",
    skills: ["Islamic studies", "Youth circles", "Lesson planning", "Arabic"],
    languages: ["English", "Arabic", "Hausa"],
    location: "Atlanta, USA",
    timezone: "America/New_York",
    availability: "Weekend afternoons",
    pledgedHours: 8,
    bio: "An educator who makes foundational Islamic learning thoughtful, welcoming, and relevant to young Muslims.",
    category: "Faith & Community",
  },
  {
    seedKey: "expert-12",
    name: "Huda Farooq",
    profession: "UX researcher",
    skills: ["User research", "Accessibility testing", "Interviewing", "Service design"],
    languages: ["English", "Urdu", "Arabic"],
    location: "Amsterdam, Netherlands",
    timezone: "Europe/Amsterdam",
    availability: "Friday and Saturday",
    pledgedHours: 6,
    bio: "I help teams listen to the people they serve and build services that work for more of them.",
    category: "Design & Technology",
  },
  {
    seedKey: "expert-13",
    name: "Khalid Musa",
    profession: "Small business accountant",
    skills: ["Tax preparation", "Cash flow", "Financial literacy", "Business setup"],
    languages: ["English", "Yoruba"],
    location: "Houston, USA",
    timezone: "America/Chicago",
    availability: "Evenings",
    pledgedHours: 5,
    bio: "I make business finance less intimidating for founders and neighborhood organizations.",
    category: "Business & Finance",
  },
  {
    seedKey: "expert-14",
    name: "Iman Bashir",
    profession: "University admissions advisor",
    skills: ["College applications", "Scholarships", "Essay coaching", "Career guidance"],
    languages: ["English", "Somali"],
    location: "Nairobi, Kenya",
    timezone: "Africa/Nairobi",
    availability: "Saturday mornings",
    pledgedHours: 12,
    bio: "I coach first-generation students through applications, scholarships, and the first step after school.",
    category: "Education & Mentorship",
  },
  {
    seedKey: "expert-15",
    name: "Faris Qureshi",
    profession: "Civil engineer",
    skills: ["Project planning", "Facilities assessment", "Sustainability", "Procurement"],
    languages: ["English", "Punjabi"],
    location: "Auckland, New Zealand",
    timezone: "Pacific/Auckland",
    availability: "Sunday afternoons",
    pledgedHours: 7,
    bio: "I help community spaces think through practical improvements, from safety to energy use.",
    category: "Engineering & Operations",
  },
  {
    seedKey: "expert-16",
    name: "Samira Nasser",
    profession: "Fundraising consultant",
    skills: ["Grant writing", "Donor journeys", "Fundraising strategy", "Stewardship"],
    languages: ["English", "Arabic"],
    location: "Washington, USA",
    timezone: "America/New_York",
    availability: "Weekday evenings",
    pledgedHours: 8,
    bio: "I help Muslim-led charities make it easier for people to give and easier for teams to say thank you.",
    category: "Business & Finance",
  },
  {
    seedKey: "expert-17",
    name: "Rayan Ali",
    profession: "High-school computer science teacher",
    skills: ["Python", "AI literacy", "Robotics", "Youth mentorship"],
    languages: ["English", "Arabic"],
    location: "Dearborn, USA",
    timezone: "America/Detroit",
    availability: "Saturday afternoons",
    pledgedHours: 10,
    bio: "I help teens explore technology with confidence, curiosity, and a strong sense of responsibility.",
    category: "Education & Mentorship",
  },
  {
    seedKey: "expert-18",
    name: "Mariam Diallo",
    profession: "Community health educator",
    skills: ["Health workshops", "Maternal health", "Translation", "Community outreach"],
    languages: ["French", "English", "Wolof"],
    location: "Dakar, Senegal",
    timezone: "Africa/Dakar",
    availability: "Flexible mornings",
    pledgedHours: 6,
    bio: "I design accessible health sessions with community voices at the center.",
    category: "Health & Medicine",
  },
  {
    seedKey: "expert-19",
    name: "Tariq Osman",
    profession: "Video producer",
    skills: ["Video editing", "Interview production", "Storytelling", "Livestreaming"],
    languages: ["English", "Arabic"],
    location: "Cape Town, South Africa",
    timezone: "Africa/Johannesburg",
    availability: "Weekends",
    pledgedHours: 8,
    bio: "I help community projects share real stories with care, good sound, and a clear purpose.",
    category: "Communications & Media",
  },
  {
    seedKey: "expert-20",
    name: "Aisha Noor",
    profession: "Urban planner",
    skills: ["Community engagement", "Public space", "Workshop facilitation", "Research"],
    languages: ["English", "Malay"],
    location: "Kuala Lumpur, Malaysia",
    timezone: "Asia/Kuala_Lumpur",
    availability: "Friday evenings",
    pledgedHours: 7,
    bio: "I help neighbors shape safer, more welcoming places to learn, gather, and grow.",
    category: "Engineering & Operations",
  },
];

const needSeeds = [
  {
    seedKey: "need-masjid-donations",
    organization: "Masjid Al-Noor",
    description: "Our masjid needs a simple donation page before the last ten nights of Ramadan. People should be able to donate on their phones and see where the funds go.",
    title: "Build a mobile-friendly Ramadan donation page",
    category: "Design & Technology",
    skillsRequired: ["Web development", "Donation platforms", "Accessibility"],
    urgency: "urgent",
    estimatedHours: 8,
    firstStep: "Share your current donation process and the platforms your masjid already uses.",
    status: "completed",
  },
  {
    seedKey: "need-youth-mentor",
    organization: "Future Ummah Youth",
    description: "I'm a high-school student who wants to meet a Muslim mentor working in medicine. I'd love to hear how they chose their path and what I can do now.",
    title: "Find a Muslim mentor in medicine",
    category: "Education & Mentorship",
    skillsRequired: ["Medicine", "Youth mentorship", "Career guidance"],
    urgency: "soon",
    estimatedHours: 4,
    firstStep: "Share two questions about medicine you would most like a mentor to answer.",
    status: "completed",
  },
  {
    seedKey: "need-charity-budget",
    organization: "Mercy Kitchen Collective",
    description: "We are a volunteer-run food program and need help building a clear Ramadan budget and a simple way to track weekly grocery spending.",
    title: "Create a practical food program budget",
    category: "Business & Finance",
    skillsRequired: ["Financial planning", "Bookkeeping", "Excel"],
    urgency: "soon",
    estimatedHours: 5,
    firstStep: "Gather last month's receipts and estimate the number of meals planned each week.",
    status: "in_progress",
  },
  {
    seedKey: "need-student-scholarships",
    organization: "Masjid Youth Council",
    description: "Three seniors at our masjid are applying to college and could use support finding scholarships and reviewing their application essays.",
    title: "Help seniors find scholarships and polish essays",
    category: "Education & Mentorship",
    skillsRequired: ["Scholarships", "Essay coaching", "College applications"],
    urgency: "soon",
    estimatedHours: 6,
    firstStep: "Collect each student's deadlines and current draft, then set a 30-minute planning call.",
    status: "in_progress",
  },
  {
    seedKey: "need-legal-review",
    organization: "Neighbourhood Relief Fund",
    description: "Our small volunteer charity is updating its volunteer agreement and would appreciate a lawyer checking the plain-language draft.",
    title: "Review a volunteer agreement draft",
    category: "Legal & Advocacy",
    skillsRequired: ["Contract review", "Legal research", "Policy writing"],
    urgency: "flexible",
    estimatedHours: 3,
    firstStep: "Share the draft and note the country or state where the charity operates.",
    status: "matched",
  },
  {
    seedKey: "need-arabic-youth",
    organization: "Young Muslims of Eastside",
    description: "Our teens asked for a welcoming beginner Arabic study circle with short weekly sessions and practical conversation.",
    title: "Start a beginner Arabic circle for teens",
    category: "Faith & Community",
    skillsRequired: ["Arabic", "Youth circles", "Lesson planning"],
    urgency: "flexible",
    estimatedHours: 8,
    firstStep: "Ask the teens what they want to use Arabic for and choose a weekly meeting time.",
    status: "matched",
  },
  {
    seedKey: "need-community-brand",
    organization: "Sisters' Food Pantry",
    description: "We need a clearer identity and a few reusable social posts so local families know when to visit and how to volunteer.",
    title: "Refresh pantry messaging and social posts",
    category: "Communications & Media",
    skillsRequired: ["Copywriting", "Brand identity", "Social media"],
    urgency: "soon",
    estimatedHours: 5,
    firstStep: "List the pantry's hours, service area, and the three questions families ask most often.",
    status: "open",
  },
  {
    seedKey: "need-security-review",
    organization: "Ummah Learning Circle",
    description: "We are launching a small online course and want someone to review our basic security and privacy setup before we invite students.",
    title: "Check a new learning site's security basics",
    category: "Design & Technology",
    skillsRequired: ["Security reviews", "Privacy", "Risk assessment"],
    urgency: "soon",
    estimatedHours: 4,
    firstStep: "List the platform, data collected, and who has administrator access.",
    status: "open",
  },
  {
    seedKey: "need-impact-report",
    organization: "Open Hands Food Network",
    description: "We need a simple monthly impact report showing meals delivered, volunteer shifts, and the neighborhoods we serve.",
    title: "Turn pantry data into a clear impact report",
    category: "Research & Impact",
    skillsRequired: ["Data visualization", "Impact measurement", "Excel"],
    urgency: "flexible",
    estimatedHours: 6,
    firstStep: "Gather one month of meal and volunteer records and agree on the three measures that matter most.",
    status: "matched",
  },
  {
    seedKey: "need-masjid-space",
    organization: "Masjid Al-Hikmah",
    description: "Our prayer and classroom spaces are getting crowded. We need help making a practical list of improvements and planning community feedback.",
    title: "Plan improvements for a busy community space",
    category: "Engineering & Operations",
    skillsRequired: ["Facilities assessment", "Community engagement", "Project planning"],
    urgency: "flexible",
    estimatedHours: 7,
    firstStep: "Walk through the spaces and record the busiest times, pinch points, and accessibility barriers.",
    status: "open",
  },
];

const matchSeeds: Array<{ needKey: string; expertKey: string; status: string; hours: number; reason: string }> = [
  { needKey: "need-masjid-donations", expertKey: "expert-02", status: "completed", hours: 8, reason: "Yusuf builds mobile donation experiences and can make the page accessible before the urgent Ramadan deadline." },
  { needKey: "need-youth-mentor", expertKey: "expert-03", status: "completed", hours: 4, reason: "Dr. Safiya is a practicing family physician who has set aside time for youth mentorship." },
  { needKey: "need-charity-budget", expertKey: "expert-04", status: "in_progress", hours: 2, reason: "Omar's nonprofit finance background and budgeting skills fit this volunteer food program." },
  { needKey: "need-student-scholarships", expertKey: "expert-14", status: "in_progress", hours: 3, reason: "Iman guides first-generation students through scholarships and application essays." },
  { needKey: "need-legal-review", expertKey: "expert-06", status: "invited", hours: 0, reason: "Zainab reviews employment and volunteer agreements and can help clarify the local legal context." },
  { needKey: "need-community-brand", expertKey: "expert-09", status: "suggested", hours: 0, reason: "Hamza's brand and copywriting experience can make pantry information easier to find and share." },
  { needKey: "need-community-brand", expertKey: "demo-judge", status: "invited", hours: 0, reason: "Amina combines product design and community organizing, making her a strong partner for a clearer pantry experience." },
  { needKey: "need-impact-report", expertKey: "expert-10", status: "accepted", hours: 0, reason: "Nadia specializes in data visualization and measuring nonprofit impact." },
];

export async function seedCommunityData(): Promise<void> {
  // Ensure optional profile link columns exist in both dev and production databases
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS linkedin_url text`);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS website_url text`);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS contact_email text`);
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS linkedin_url text`);
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS website_url text`);
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS contact_email text`);

  const existingUsers = await clerkClient.users.getUserList({
    emailAddress: [DEMO_EMAIL],
    limit: 1,
  });
  let demoUser = existingUsers.data[0];
  if (!demoUser) {
    demoUser = await clerkClient.users.createUser({
      emailAddress: [DEMO_EMAIL],
      password: DEMO_PASSWORD,
      firstName: "Amina",
      lastName: "Rahman",
      publicMetadata: { demo: true },
    });
    logger.info("Created the public judge demo account");
  }

  const email = demoUser.emailAddresses.find((address) => address.id === demoUser.primaryEmailAddressId)?.emailAddress ?? DEMO_EMAIL;
  const [demoMember] = await db
    .insert(communityMembersTable)
    .values({
      clerkId: demoUser.id,
      email,
      name: "Amina Rahman",
      isDemo: true,
    })
    .onConflictDoUpdate({
      target: communityMembersTable.clerkId,
      set: { email, name: "Amina Rahman", isDemo: true },
    })
    .returning();

  const existingDemoExpert = await db
    .select({ id: expertsTable.id })
    .from(expertsTable)
    .where(eq(expertsTable.memberId, demoMember.id))
    .limit(1);
  if (existingDemoExpert.length === 0) {
    const { seedKey, ...profile } = expertSeeds[0];
    await db.insert(expertsTable).values({
      ...profile,
      seedKey,
      memberId: demoMember.id,
    }).onConflictDoNothing();
  }

  await db
    .insert(expertsTable)
    .values(expertSeeds.slice(1).map(({ seedKey, ...profile }) => ({ ...profile, seedKey })))
    .onConflictDoNothing();

  // Seed clearly placeholder social/contact links on 5 example mentors (only if currently null)
  const placeholderLinks: Array<{
    seedKey: string;
    linkedinUrl: string;
    websiteUrl: string | null;
    contactEmail: string | null;
  }> = [
    {
      seedKey: "demo-judge",
      linkedinUrl: "https://www.linkedin.com/in/example-mentor-design",
      websiteUrl: "https://example.com",
      contactEmail: "mentor@example.com",
    },
    {
      seedKey: "expert-02",
      linkedinUrl: "https://www.linkedin.com/in/example-mentor-ai",
      websiteUrl: "https://example.com/ai-builder",
      contactEmail: "ai-mentor@example.com",
    },
    {
      seedKey: "expert-03",
      linkedinUrl: "https://www.linkedin.com/in/example-mentor-health",
      websiteUrl: null,
      contactEmail: "health-mentor@example.com",
    },
    {
      seedKey: "expert-04",
      linkedinUrl: "https://www.linkedin.com/in/example-mentor-finance",
      websiteUrl: "https://example.com/nonprofit-finance",
      contactEmail: null,
    },
    {
      seedKey: "expert-06",
      linkedinUrl: "https://www.linkedin.com/in/example-mentor-legal",
      websiteUrl: "https://example.com/legal-aid",
      contactEmail: "legal-mentor@example.com",
    },
  ];
  for (const item of placeholderLinks) {
    await db.execute(sql`
      UPDATE community_experts
      SET
        linkedin_url = COALESCE(linkedin_url, ${item.linkedinUrl}),
        website_url = COALESCE(website_url, ${item.websiteUrl}),
        contact_email = COALESCE(contact_email, ${item.contactEmail})
      WHERE seed_key = ${item.seedKey}
    `);
  }

  const expertRows = await db
    .select({ id: expertsTable.id, seedKey: expertsTable.seedKey })
    .from(expertsTable)
    .where(inArray(expertsTable.seedKey, expertSeeds.map((expert) => expert.seedKey)));
  const expertIds = new Map(expertRows.map((expert) => [expert.seedKey, expert.id]));

  await db
    .insert(needsTable)
    .values(
      needSeeds.map(({ seedKey, ...need }, index) => ({
        ...need,
        seedKey,
        requesterName: index === 0 ? "Layla Hassan" : "Community member",
        memberId: null,
      })),
    )
    .onConflictDoNothing();

  const needRows = await db
    .select({ id: needsTable.id, seedKey: needsTable.seedKey })
    .from(needsTable)
    .where(inArray(needsTable.seedKey, needSeeds.map((need) => need.seedKey)));
  const needIds = new Map(needRows.map((need) => [need.seedKey, need.id]));

  const seededMatches = matchSeeds.flatMap((seed) => {
    const needId = needIds.get(seed.needKey);
    const expertId = expertIds.get(seed.expertKey);
    if (!needId || !expertId) return [];
    return [{
      needId,
      expertId,
      score: 88,
      status: seed.status,
      hoursGiven: seed.hours,
      reason: seed.reason,
    }];
  });
  await db.insert(matchesTable).values(seededMatches).onConflictDoNothing();
}
