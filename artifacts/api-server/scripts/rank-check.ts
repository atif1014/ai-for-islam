import assert from "node:assert/strict";
import type { Expert } from "@workspace/db";
import {
  deterministicRecommendExperts,
  inferProblemCategory,
  recommendClosestMatches,
} from "../src/lib/platform-ai";

function makeExpert(
  id: number,
  name: string,
  profession: string,
  category: string,
  skills: string[],
  pledgedHours: number,
  city = "Global",
  country = "Global",
): Expert {
  return {
    id,
    memberId: null,
    seedKey: `seed-${id}`,
    name,
    profession,
    skills,
    languages: ["English"],
    location: city === "Global" ? "Global" : `${city}, ${country}`,
    city: city === "Global" ? null : city,
    country: country === "Global" ? null : country,
    timezone: "UTC",
    availability: "Weekends",
    pledgedHours,
    bio: "",
    category,
    linkedinUrl: null,
    websiteUrl: null,
    contactEmail: null,
    organization: null,
    yearsExperience: null,
    meetingPreference: "either",
    isDemo: false,
    createdAt: new Date(),
  };
}

const seededExperts: Expert[] = [
  makeExpert(1, "Amina Rahman", "Product designer & community organizer", "Design & Technology", ["UX design", "Product strategy", "Nonprofit websites", "Mentoring"], 12),
  makeExpert(2, "Yusuf Khan", "Full-stack software engineer", "Design & Technology", ["Web development", "Donation platforms", "Node.js", "Accessibility"], 10),
  makeExpert(3, "Dr. Safiya Malik", "Family physician", "Health & Medicine", ["Primary care", "Health education", "Youth mentorship", "Public health"], 8),
  makeExpert(4, "Omar El-Sayed", "Nonprofit finance director", "Business & Finance", ["Bookkeeping", "Financial planning", "Grant budgets", "QuickBooks"], 6),
  makeExpert(5, "Maryam Chowdhury", "Secondary school teacher", "Education & Mentorship", ["Curriculum design", "Tutoring", "Youth development", "Public speaking"], 10),
  makeExpert(6, "Sarah Mohammed", "Legal assistant & paralegal with AI skills", "Legal & Advocacy", ["Tenancy law", "Contract review", "Plain-language summaries", "Prompt design", "Legal research"], 5, "Toronto", "Canada"),
  makeExpert(7, "Bilal Mahmood", "Cybersecurity engineer", "Design & Technology", ["Security reviews", "Cloud infrastructure", "Privacy", "Risk assessment"], 8),
  makeExpert(8, "Dr. Layla Hassan", "Clinical psychologist", "Health & Medicine", ["Youth wellbeing", "Trauma-informed care", "Workshop design", "Counselling"], 6),
  makeExpert(9, "Hamza Siddiqui", "Brand strategist", "Communications & Media", ["Brand identity", "Copywriting", "Campaigns", "Social media"], 7),
  makeExpert(10, "Nadia Ibrahim", "Data analyst", "Research & Impact", ["Data visualization", "Survey design", "Excel", "Impact measurement"], 9),
  makeExpert(11, "Abdul Kareem", "Islamic studies educator", "Faith & Community", ["Islamic studies", "Youth circles", "Lesson planning", "Arabic"], 8),
  makeExpert(12, "Huda Farooq", "UX researcher", "Design & Technology", ["User research", "Accessibility testing", "Interviewing", "Service design"], 6),
  makeExpert(13, "Khalid Musa", "Small business accountant", "Business & Finance", ["Tax preparation", "Cash flow", "Financial literacy", "Business setup"], 5),
  makeExpert(14, "Iman Bashir", "University admissions advisor", "Education & Mentorship", ["College applications", "Scholarships", "Essay coaching", "Career guidance"], 12),
  makeExpert(15, "Faris Qureshi", "Civil engineer", "Engineering & Operations", ["Project planning", "Facilities assessment", "Sustainability", "Procurement"], 7),
  makeExpert(16, "Samira Nasser", "Fundraising consultant", "Business & Finance", ["Grant writing", "Donor journeys", "Fundraising strategy", "Stewardship"], 8),
  makeExpert(17, "Rayan Ali", "High-school computer science teacher", "Education & Mentorship", ["Python", "AI literacy", "Robotics", "Youth mentorship"], 10),
  makeExpert(18, "Mariam Diallo", "Community health educator", "Health & Medicine", ["Health workshops", "Maternal health", "Translation", "Community outreach"], 6),
  makeExpert(19, "Tariq Osman", "Video producer", "Communications & Media", ["Video editing", "Interview production", "Storytelling", "Livestreaming"], 8),
  makeExpert(20, "Aisha Noor", "Urban planner", "Engineering & Operations", ["Community engagement", "Public space", "Workshop facilitation", "Research"], 7),
];

function printRanks(label: string, category: string, ranked: ReturnType<typeof deterministicRecommendExperts>) {
  console.log(`\n=== ${label} (category: ${category}) ===`);
  ranked.forEach((r, idx) => {
    console.log(`  #${idx + 1}: ${r.name} — ${r.profession} [score ${r.score}] | ${r.reason}`);
  });
}

// (a) Legal / tenancy dispute
const tenancyText = "Our family is facing a tenancy dispute with a landlord and a threatened eviction";
const tenancyCategory = inferProblemCategory(tenancyText);
assert.equal(tenancyCategory, "Legal & Advocacy", `Expected Legal & Advocacy, got ${tenancyCategory}`);
const tenancyRanked = deterministicRecommendExperts(
  seededExperts,
  `${tenancyCategory} ${tenancyText}`,
  ["Legal counsel", "Civil rights", "Policy writing", "Community organizing"],
  4,
  tenancyCategory,
);
printRanks("(a) Tenancy / eviction dispute", tenancyCategory, tenancyRanked);
assert.equal(tenancyRanked[0].name, "Sarah Mohammed", "Sarah Mohammed must be rank 1 for tenancy dispute");
assert.ok(tenancyRanked[0].score > tenancyRanked[1].score + 20, "Legal expert should lead clearly over non-legal experts");

// (b) Mental health / anxiety, stress, burnout, counselling
const mentalText = "Youth in our masjid are struggling with anxiety, stress and burnout and need counselling";
const mentalCategory = inferProblemCategory(mentalText);
assert.equal(mentalCategory, "Mental Health", `Expected Mental Health, got ${mentalCategory}`);
const mentalRanked = deterministicRecommendExperts(
  seededExperts,
  `${mentalCategory} ${mentalText}`,
  ["Faith-informed counseling", "Youth wellbeing", "Workshop design"],
  4,
  mentalCategory,
);
printRanks("(b) Youth anxiety, stress & burnout", mentalCategory, mentalRanked);
assert.equal(mentalRanked[0].profession, "Clinical psychologist", "Clinical psychologist must be rank 1 for mental health");
const allMentalRanked = deterministicRecommendExperts(
  seededExperts,
  `${mentalCategory} ${mentalText}`,
  ["Faith-informed counseling", "Youth wellbeing", "Workshop design"],
  seededExperts.length,
  mentalCategory,
);
const psychIdx = allMentalRanked.findIndex((r) => r.profession === "Clinical psychologist");
const teacherIndices = allMentalRanked
  .map((r, idx) => ({ r, idx }))
  .filter(({ r }) => /teacher|educator/i.test(r.profession));
for (const { r, idx } of teacherIndices) {
  assert.ok(
    psychIdx < idx,
    `Clinical psychologist (rank ${psychIdx + 1}) must outrank ${r.profession} (rank ${idx + 1})`,
  );
}

// (c) School tutoring problem
const tutoringText = "Middle-school students at our weekend school need after-school tutoring and curriculum support";
const tutoringCategory = inferProblemCategory(tutoringText);
assert.equal(tutoringCategory, "Education", `Expected Education, got ${tutoringCategory}`);
const tutoringRanked = deterministicRecommendExperts(
  seededExperts,
  `${tutoringCategory} ${tutoringText}`,
  ["Curriculum design", "Tutoring", "Mentoring"],
  4,
  tutoringCategory,
);
printRanks("(c) School tutoring problem", tutoringCategory, tutoringRanked);
assert.match(tutoringRanked[0].profession, /teacher|educator/i, "Teacher/educator must be rank 1 for tutoring");

// (d) Accounting / zakat budgeting problem
const financeText = "Our masjid needs help with zakat accounting, annual budgeting, and bookkeeping transparency";
const financeCategory = inferProblemCategory(financeText);
assert.equal(financeCategory, "Finance & Zakat", `Expected Finance & Zakat, got ${financeCategory}`);
const financeRanked = deterministicRecommendExperts(
  seededExperts,
  `${financeCategory} ${financeText}`,
  ["Nonprofit finance", "Zakat compliance", "Bookkeeping", "Grant budgets"],
  4,
  financeCategory,
);
printRanks("(d) Accounting / zakat budgeting problem", financeCategory, financeRanked);
assert.match(
  financeRanked[0].profession,
  /finance|accountant|fundraising/i,
  "Finance expert must be rank 1 for accounting/zakat budgeting",
);

// (e) TMO Main Need: Newcomer Tenancy Help & AI FAQ Assistant (Toronto, either)
const tmoMatches = recommendClosestMatches(
  seededExperts,
  "Legal & Advocacy Newcomer Tenancy Help & AI FAQ Assistant newcomer families need help understanding tenancy and legal letters plus an AI FAQ assistant",
  ["Tenancy law", "Contract review", "Plain-language summaries", "Prompt design", "Legal"],
  {
    problemCategory: "Legal & Advocacy",
    projectCity: "Toronto",
    projectCountry: "Canada",
    meetingPreference: "either",
    limit: 4,
  },
);
console.log("\n=== (e) TMO Main Need: Newcomer Tenancy Help & AI FAQ Assistant (Toronto) ===");
tmoMatches.forEach((m, idx) => {
  console.log(`  #${idx + 1}: ${m.name} — ${m.profession} [score ${m.score}, ${m.modeLabel}] | ${m.whyMatch.join("; ")}`);
});
assert.equal(tmoMatches[0].name, "Sarah Mohammed", "Sarah Mohammed must rank #1 in Closest matches for TMO main need");

console.log("\nAll 5 expert-ranking assertions passed!");
