import { eq, sql } from "drizzle-orm";
import { aiToolsTable, db, directoryLinksTable } from "@workspace/db";
import { logger } from "./logger";

export interface AiToolSeed {
  name: string;
  url: string;
  category: string;
  description: string;
  departments: string[];
  logoSlug: string | null;
  sortOrder: number;
}

export const AI_TOOL_SEEDS: AiToolSeed[] = [
  {
    name: "Claude Code",
    url: "https://claude.com/product/claude-code",
    category: "Coding",
    description: "Terminal-based coding agent from Anthropic for reading, editing, and testing repositories.",
    departments: ["Engineering & Tech", "AI & Data Science", "Education"],
    logoSlug: "claude",
    sortOrder: 1,
  },
  {
    name: "Replit",
    url: "https://replit.com",
    category: "App building",
    description: "Browser-based development environment for building, hosting, and deploying full-stack apps.",
    departments: ["Engineering & Tech", "Youth & Family", "Business & Entrepreneurship"],
    logoSlug: "replit",
    sortOrder: 2,
  },
  {
    name: "ChatGPT",
    url: "https://chatgpt.com",
    category: "Writing & chat",
    description: "Conversational AI assistant from OpenAI for drafting, analysis, coding, and study.",
    departments: ["Education", "Community & Nonprofit", "Business & Entrepreneurship"],
    logoSlug: null,
    sortOrder: 3,
  },
  {
    name: "Claude",
    url: "https://claude.ai",
    category: "Writing & chat",
    description: "Anthropic's general-purpose AI assistant for long-document analysis, writing, and reasoning.",
    departments: ["Law & Policy", "Science & Research", "Education"],
    logoSlug: "claude",
    sortOrder: 4,
  },
  {
    name: "Cursor",
    url: "https://cursor.com",
    category: "Coding",
    description: "AI-assisted code editor built for navigating and refactoring multi-file software projects.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: "cursor",
    sortOrder: 5,
  },
  {
    name: "Perplexity",
    url: "https://www.perplexity.ai",
    category: "Research",
    description: "Citation-backed search and research assistant that links answers to live web sources.",
    departments: ["Science & Research", "Law & Policy", "Healthcare & Medicine"],
    logoSlug: "perplexity",
    sortOrder: 6,
  },
  {
    name: "NotebookLM",
    url: "https://notebooklm.google",
    category: "Research",
    description: "Google workspace that summarizes, queries, and generates study guides from uploaded sources.",
    departments: ["Education", "Science & Research", "Islamic Studies"],
    logoSlug: "notebooklm",
    sortOrder: 7,
  },
  {
    name: "Ansari",
    url: "https://askansari.ai",
    category: "Research",
    description: "Islamic Q&A assistant designed to help users explore Qur'an, hadith, and scholarly sources.",
    departments: ["Islamic Studies", "Education", "Community & Nonprofit"],
    logoSlug: null,
    sortOrder: 8,
  },
  {
    name: "Gemini",
    url: "https://gemini.google.com",
    category: "Writing & chat",
    description: "Google's multimodal AI assistant for writing, research, coding, and Workspace workflows.",
    departments: ["Education", "Science & Research", "Business & Entrepreneurship"],
    logoSlug: "googlegemini",
    sortOrder: 9,
  },
  {
    name: "Grok",
    url: "https://grok.com",
    category: "Writing & chat",
    description: "Conversational AI assistant from xAI for real-time information lookup and drafting.",
    departments: ["Media & Design", "Business & Entrepreneurship"],
    logoSlug: null,
    sortOrder: 10,
  },
  {
    name: "GitHub Copilot",
    url: "https://github.com/features/copilot",
    category: "Coding",
    description: "IDE coding assistant from GitHub for code completion, pull request review, and debugging.",
    departments: ["Engineering & Tech", "AI & Data Science", "Education"],
    logoSlug: "githubcopilot",
    sortOrder: 11,
  },
  {
    name: "Lovable",
    url: "https://lovable.dev",
    category: "App building",
    description: "Prompt-driven web application builder that generates React and backend prototypes.",
    departments: ["Business & Entrepreneurship", "Community & Nonprofit", "Engineering & Tech"],
    logoSlug: null,
    sortOrder: 12,
  },
  {
    name: "v0",
    url: "https://v0.app",
    category: "App building",
    description: "Vercel's generative UI builder for creating React and Tailwind web interfaces.",
    departments: ["Engineering & Tech", "Media & Design"],
    logoSlug: "v0",
    sortOrder: 13,
  },
  {
    name: "Bolt",
    url: "https://bolt.new",
    category: "App building",
    description: "Browser-based full-stack app generator by StackBlitz for rapid web prototyping.",
    departments: ["Engineering & Tech", "Business & Entrepreneurship", "Youth & Family"],
    logoSlug: null,
    sortOrder: 14,
  },
  {
    name: "Google AI Studio",
    url: "https://aistudio.google.com",
    category: "Coding",
    description: "Developer workbench for prototyping prompts and testing Gemini API models.",
    departments: ["AI & Data Science", "Engineering & Tech", "Science & Research"],
    logoSlug: "google",
    sortOrder: 15,
  },
  {
    name: "Hugging Face",
    url: "https://huggingface.co",
    category: "Coding",
    description: "Open-source hub for machine learning models, datasets, and hosted inference demos.",
    departments: ["AI & Data Science", "Engineering & Tech", "Science & Research"],
    logoSlug: "huggingface",
    sortOrder: 16,
  },
  {
    name: "Higgsfield",
    url: "https://higgsfield.ai",
    category: "Image & video",
    description: "AI video generation platform with camera motion and scene control for short-form media.",
    departments: ["Media & Design", "Community & Nonprofit", "Business & Entrepreneurship"],
    logoSlug: null,
    sortOrder: 17,
  },
  {
    name: "Midjourney",
    url: "https://www.midjourney.com",
    category: "Image & video",
    description: "Generative image platform for concept art, editorial illustrations, and visual exploration.",
    departments: ["Media & Design", "Education"],
    logoSlug: null,
    sortOrder: 18,
  },
  {
    name: "Runway",
    url: "https://runwayml.com",
    category: "Image & video",
    description: "Creative suite for AI video generation, visual effects, and post-production editing.",
    departments: ["Media & Design", "Community & Nonprofit"],
    logoSlug: null,
    sortOrder: 19,
  },
  {
    name: "Canva",
    url: "https://www.canva.com",
    category: "Design",
    description: "Online graphic design platform with AI layout, presentation, and social media tools.",
    departments: ["Media & Design", "Community & Nonprofit", "Education"],
    logoSlug: null,
    sortOrder: 20,
  },
  {
    name: "Figma",
    url: "https://www.figma.com",
    category: "Design",
    description: "Collaborative interface design and prototyping tool for web and mobile products.",
    departments: ["Media & Design", "Engineering & Tech", "Business & Entrepreneurship"],
    logoSlug: "figma",
    sortOrder: 21,
  },
  {
    name: "Gamma",
    url: "https://gamma.app",
    category: "Design",
    description: "AI presentation and document builder for creating structured slide decks quickly.",
    departments: ["Education", "Business & Entrepreneurship", "Community & Nonprofit"],
    logoSlug: null,
    sortOrder: 22,
  },
  {
    name: "ElevenLabs",
    url: "https://elevenlabs.io",
    category: "Audio",
    description: "AI speech synthesis, voiceover, and multilingual audio dubbing platform.",
    departments: ["Media & Design", "Education", "Community & Nonprofit"],
    logoSlug: "elevenlabs",
    sortOrder: 23,
  },
  {
    name: "Suno",
    url: "https://suno.com",
    category: "Audio",
    description: "AI audio and vocal generation tool for creating original soundtracks and clips.",
    departments: ["Media & Design", "Youth & Family"],
    logoSlug: "suno",
    sortOrder: 24,
  },
  {
    name: "Descript",
    url: "https://www.descript.com",
    category: "Audio",
    description: "Transcript-based audio and video editor for podcasts, lectures, and community media.",
    departments: ["Media & Design", "Education", "Community & Nonprofit"],
    logoSlug: null,
    sortOrder: 25,
  },
  {
    name: "Notion AI",
    url: "https://www.notion.com/product/ai",
    category: "Productivity",
    description: "Connected workspace assistant for organizing docs, meeting notes, and project wikis.",
    departments: ["Community & Nonprofit", "Business & Entrepreneurship", "Education"],
    logoSlug: "notion",
    sortOrder: 26,
  },
  // ---- Expanded curated builder tools (27–54) ----
  {
    name: "Windsurf",
    url: "https://windsurf.com",
    category: "Coding",
    description: "Agentic AI code editor built for multi-file codebase understanding and rapid refactoring.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: null,
    sortOrder: 27,
  },
  {
    name: "OpenAI Codex",
    url: "https://openai.com/codex/",
    category: "Coding",
    description: "Cloud and CLI software engineering agent from OpenAI for writing features, fixing bugs, and reviewing PRs.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: null,
    sortOrder: 28,
  },
  {
    name: "Aider",
    url: "https://aider.chat",
    category: "Coding",
    description: "Open-source terminal pair-programming tool that edits local git repositories with leading LLMs.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: null,
    sortOrder: 29,
  },
  {
    name: "Continue",
    url: "https://www.continue.dev",
    category: "Coding",
    description: "Open-source IDE extension for connecting any commercial or local LLM to VS Code and JetBrains.",
    departments: ["Engineering & Tech", "Education"],
    logoSlug: null,
    sortOrder: 30,
  },
  {
    name: "Cline",
    url: "https://cline.bot",
    category: "Coding",
    description: "Autonomous open-source coding agent inside VS Code with step-by-step human approval.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: null,
    sortOrder: 31,
  },
  {
    name: "v0 by Vercel",
    url: "https://v0.app",
    category: "App building",
    description: "Generative UI and full-stack web builder producing React, Tailwind, and Next.js components.",
    departments: ["Engineering & Tech", "Media & Design", "Business & Entrepreneurship"],
    logoSlug: "vercel",
    sortOrder: 32,
  },
  {
    name: "Bolt.new",
    url: "https://bolt.new",
    category: "App building",
    description: "In-browser full-stack web app generator powered by StackBlitz WebContainers.",
    departments: ["Engineering & Tech", "Business & Entrepreneurship", "Youth & Family"],
    logoSlug: null,
    sortOrder: 33,
  },
  {
    name: "Supabase",
    url: "https://supabase.com",
    category: "App building",
    description: "Open-source Postgres platform with pgvector embeddings, auth, and edge functions for AI apps.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: "supabase",
    sortOrder: 34,
  },
  {
    name: "Hugging Face",
    url: "https://huggingface.co",
    category: "Data & ML",
    description: "Open community hub for models, datasets, Spaces demos, and Transformers libraries.",
    departments: ["AI & Data Science", "Science & Research", "Education"],
    logoSlug: "huggingface",
    sortOrder: 35,
  },
  {
    name: "Weights & Biases",
    url: "https://wandb.ai",
    category: "Data & ML",
    description: "Experiment tracking, evaluation, and model registry platform for ML and LLM builders.",
    departments: ["AI & Data Science", "Science & Research"],
    logoSlug: "weightsandbiases",
    sortOrder: 36,
  },
  {
    name: "LangSmith",
    url: "https://www.langchain.com/langsmith",
    category: "Data & ML",
    description: "Tracing, prompt testing, and evaluation platform for debugging production LLM applications.",
    departments: ["AI & Data Science", "Engineering & Tech"],
    logoSlug: "langchain",
    sortOrder: 37,
  },
  {
    name: "Google Colab",
    url: "https://colab.research.google.com",
    category: "Data & ML",
    description: "Hosted Jupyter notebooks with free GPU access for learning Python, ML, and fine-tuning.",
    departments: ["Education", "AI & Data Science", "Science & Research"],
    logoSlug: "googlecolab",
    sortOrder: 38,
  },
  {
    name: "Kaggle",
    url: "https://www.kaggle.com",
    category: "Data & ML",
    description: "Open datasets, free GPU notebooks, competitions, and micro-courses for data scientists.",
    departments: ["AI & Data Science", "Education", "Science & Research"],
    logoSlug: "kaggle",
    sortOrder: 39,
  },
  {
    name: "Ollama",
    url: "https://ollama.com",
    category: "Local & open",
    description: "Run open-weight LLMs locally on laptops and servers for private, offline community workflows.",
    departments: ["Engineering & Tech", "AI & Data Science", "Community & Nonprofit"],
    logoSlug: "ollama",
    sortOrder: 40,
  },
  {
    name: "LM Studio",
    url: "https://lmstudio.ai",
    category: "Local & open",
    description: "Desktop app for downloading and chatting with local open-weight models with zero cloud upload.",
    departments: ["AI & Data Science", "Education", "Law & Policy"],
    logoSlug: null,
    sortOrder: 41,
  },
  {
    name: "OpenRouter",
    url: "https://openrouter.ai",
    category: "Local & open",
    description: "Unified API gateway for routing requests across frontier and open-weight AI models.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: null,
    sortOrder: 42,
  },
  {
    name: "Groq",
    url: "https://groq.com",
    category: "Local & open",
    description: "Ultra-fast inference API for running open-weight Llama, Whisper, and reasoning models.",
    departments: ["Engineering & Tech", "AI & Data Science"],
    logoSlug: null,
    sortOrder: 43,
  },
  {
    name: "Together AI",
    url: "https://www.together.ai",
    category: "Local & open",
    description: "Cloud platform for fast inference and fine-tuning on open-source AI models.",
    departments: ["AI & Data Science", "Engineering & Tech"],
    logoSlug: null,
    sortOrder: 44,
  },
  {
    name: "DeepSeek",
    url: "https://www.deepseek.com",
    category: "Writing & chat",
    description: "Open-weight reasoning and coding models accessible via web chat and API.",
    departments: ["AI & Data Science", "Education", "Engineering & Tech"],
    logoSlug: null,
    sortOrder: 45,
  },
  {
    name: "Mistral Le Chat",
    url: "https://chat.mistral.ai",
    category: "Writing & chat",
    description: "Fast multilingual AI assistant built on Mistral's open and frontier models.",
    departments: ["Education", "Business & Entrepreneurship", "Engineering & Tech"],
    logoSlug: "mistralai",
    sortOrder: 46,
  },
  {
    name: "Elicit",
    url: "https://elicit.com",
    category: "Research",
    description: "AI research assistant that extracts structured findings and citations from peer-reviewed papers.",
    departments: ["Science & Research", "Healthcare & Medicine", "Education"],
    logoSlug: null,
    sortOrder: 47,
  },
  {
    name: "Consensus",
    url: "https://consensus.app",
    category: "Research",
    description: "Academic search engine synthesizing evidence directly from published scientific studies.",
    departments: ["Science & Research", "Healthcare & Medicine", "Education"],
    logoSlug: null,
    sortOrder: 48,
  },
  {
    name: "Semantic Scholar",
    url: "https://www.semanticscholar.org",
    category: "Research",
    description: "AI-powered scientific literature search engine from the Allen Institute for AI.",
    departments: ["Science & Research", "Education", "AI & Data Science"],
    logoSlug: "semanticscholar",
    sortOrder: 49,
  },
  {
    name: "n8n",
    url: "https://n8n.io",
    category: "Automation",
    description: "Source-available workflow automation tool with native AI agent, webhook, and database nodes.",
    departments: ["Community & Nonprofit", "Engineering & Tech", "Business & Entrepreneurship"],
    logoSlug: "n8n",
    sortOrder: 50,
  },
  {
    name: "Zapier",
    url: "https://zapier.com",
    category: "Automation",
    description: "No-code automation platform connecting forms, email, spreadsheets, and AI steps for small teams.",
    departments: ["Community & Nonprofit", "Business & Entrepreneurship"],
    logoSlug: "zapier",
    sortOrder: 51,
  },
  {
    name: "Make",
    url: "https://www.make.com",
    category: "Automation",
    description: "Visual scenario builder for automating multi-step nonprofit and business AI workflows.",
    departments: ["Community & Nonprofit", "Business & Entrepreneurship"],
    logoSlug: "make",
    sortOrder: 52,
  },
  {
    name: "Whisper (OpenAI)",
    url: "https://github.com/openai/whisper",
    category: "Audio",
    description: "Open-source multilingual speech recognition model for transcribing lectures, khutbahs, and interviews.",
    departments: ["Islamic Studies", "Education", "Media & Design"],
    logoSlug: null,
    sortOrder: 53,
  },
  {
    name: "Excalidraw",
    url: "https://excalidraw.com",
    category: "Design",
    description: "Open-source collaborative whiteboard with diagram-from-text helpers for system architecture.",
    departments: ["Engineering & Tech", "Education", "Media & Design"],
    logoSlug: "excalidraw",
    sortOrder: 54,
  },
];

interface DirectoryEntrySpec {
  department: string;
  entries: Array<[string, string, string]>; // [name, hostPath, description]
}

const DIRECTORY_SPECS: DirectoryEntrySpec[] = [
  {
    department: "Healthcare & Medicine",
    entries: [
      ["World Health Organization", "www.who.int", "United Nations agency coordinating global public health guidelines and data."],
      ["MedlinePlus", "medlineplus.gov", "U.S. National Library of Medicine health information portal for patients."],
      ["PubMed", "pubmed.ncbi.nlm.nih.gov", "Free search engine indexing biomedical and life sciences research literature."],
      ["Cleveland Clinic", "my.clevelandclinic.org", "Academic medical center offering clinical health guides and patient resources."],
      ["NHS", "www.nhs.uk", "UK National Health Service portal for conditions, treatments, and care advice."],
      ["UpToDate", "www.uptodate.com", "Evidence-based clinical decision support resource for healthcare practitioners."],
      ["FDA", "www.fda.gov", "U.S. Food and Drug Administration safety alerts and regulatory guidance."],
      ["ClinicalTrials.gov", "clinicaltrials.gov", "Public registry and results database of clinical research studies worldwide."],
      ["Doctors Without Borders", "www.doctorswithoutborders.org", "International medical humanitarian organization providing emergency care."],
      ["American Diabetes Association", "diabetes.org", "Nonprofit providing diabetes research, prevention, and patient management tools."],
      ["American Cancer Society", "www.cancer.org", "National health organization offering cancer information, support, and research."],
      ["Canadian Medical Association", "www.cma.ca", "National association advocating for Canadian physicians and health policy."],
      ["Islamic Medical Association of North America", "imana.org", "Network of Muslim physicians supporting medical relief and health education."],
      ["Khan Academy Health & Medicine", "www.khanacademy.org/science/health-and-medicine", "Free video lessons covering human anatomy, physiology, and clinical medicine."],
      ["Merck Manuals", "www.merckmanuals.com", "Peer-reviewed medical reference library for clinicians and patients."],
      ["UNICEF Health", "www.unicef.org/health", "Global child and maternal health programs, immunization, and data."],
      ["Global Fund", "www.theglobalfund.org", "International financing partnership fighting AIDS, tuberculosis, and malaria."],
      ["Gavi", "www.gavi.org", "Global Vaccine Alliance expanding immunization access in lower-income nations."],
      ["Our World in Data Health", "ourworldindata.org/health-meta", "Open-access data and visual research on global health outcomes and trends."],
    ],
  },
  {
    department: "Law & Policy",
    entries: [
      ["Cornell Legal Information Institute", "www.law.cornell.edu", "Free online access to U.S. federal statutes, Supreme Court opinions, and Wex."],
      ["Department of Justice Canada", "www.justice.gc.ca", "Federal portal for Canadian laws, justice policies, and legal resources."],
      ["GovInfo", "www.govinfo.gov", "Official U.S. Government Publishing Office archive of federal legal documents."],
      ["Federal Register", "www.federalregister.gov", "Daily journal of U.S. federal agency rules, proposed rules, and public notices."],
      ["Supreme Court of the United States", "www.supremecourt.gov", "Official docket, slip opinions, and oral argument transcripts of the U.S. Supreme Court."],
      ["Supreme Court of Canada", "www.scc-csc.ca", "Official decisions, case information, and broadcasts from Canada's highest court."],
      ["UK Legislation", "www.legislation.gov.uk", "Official archive of United Kingdom Acts of Parliament and statutory instruments."],
      ["International Court of Justice", "www.icj-cij.org", "Principal judicial organ of the United Nations publishing international cases."],
      ["ACLU", "www.aclu.org", "Civil liberties organization defending constitutional rights and know-your-rights guides."],
      ["Muslim Legal Fund of America", "mlfa.org", "Nonprofit funding legal defense and civil rights advocacy for Muslims in the U.S."],
      ["National Council of Canadian Muslims", "www.nccm.ca", "Independent Canadian advocacy organization protecting civil liberties and human rights."],
      ["Legal Aid Ontario", "www.legalaid.on.ca", "Public legal assistance services for eligible low-income residents of Ontario."],
      ["Steps to Justice (Ontario)", "stepstojustice.ca", "Plain-language step-by-step legal information for housing, family, and work issues."],
      ["Brookings Institution", "www.brookings.edu", "Nonprofit public policy research organization publishing economic and civic analysis."],
      ["Pew Research Center", "www.pewresearch.org", "Nonpartisan fact tank providing demographic, social, and public opinion data."],
      ["Electronic Frontier Foundation", "www.eff.org", "Nonprofit defending digital privacy, free expression, and user rights online."],
      ["Human Rights Watch", "www.hrw.org", "International organization investigating and reporting on human rights abuses."],
      ["Amnesty International", "www.amnesty.org", "Global movement campaigning for human rights research and legal protections."],
      ["USCIS", "www.uscis.gov", "Official U.S. Citizenship and Immigration Services forms and eligibility guidance."],
      ["CourtListener (Free Law Project)", "www.courtlistener.com", "Open legal search engine for federal and state court opinions and dockets."],
      ["Oyez", "www.oyez.org", "Multimedia archive of U.S. Supreme Court oral arguments and case summaries."],
    ],
  },
  {
    department: "Education",
    entries: [
      ["Khan Academy", "www.khanacademy.org", "Free online courses and practice exercises in math, science, and humanities."],
      ["Coursera", "www.coursera.org", "Online learning platform offering university courses and professional certificates."],
      ["edX", "www.edx.org", "Open online course platform founded by universities for higher education."],
      ["MIT OpenCourseWare", "ocw.mit.edu", "Free publication of Massachusetts Institute of Technology course materials."],
      ["Open Yale Courses", "oyc.yale.edu", "Free access to introductory university courses taught by Yale faculty."],
      ["Harvard Online Learning", "pll.harvard.edu", "Catalog of free and paid online courses from Harvard University."],
      ["Duolingo", "www.duolingo.com", "Interactive language learning platform covering Arabic and dozens of languages."],
      ["Code.org", "code.org", "Nonprofit expanding computer science education and K-12 coding curricula."],
      ["Scratch", "scratch.mit.edu", "MIT visual programming community for youth to build interactive stories and games."],
      ["Brilliant", "brilliant.org", "Interactive problem-solving courses in math, science, and computer science."],
      ["OpenStax", "openstax.org", "Peer-reviewed, openly licensed textbooks for high school and college courses."],
      ["Project Gutenberg", "www.gutenberg.org", "Digital library of over 70,000 free public-domain eBooks."],
      ["Internet Archive", "archive.org", "Nonprofit digital library preserving books, software, web pages, and media."],
      ["Library of Congress", "www.loc.gov", "U.S. national library providing digitized historical manuscripts and research guides."],
      ["TED-Ed", "ed.ted.com", "Animated educational lessons and discussion guides for students and teachers."],
      ["National Geographic Education", "education.nationalgeographic.org", "Classroom maps, science articles, and geography resources for educators."],
      ["CK-12", "www.ck12.org", "Free customizable K-12 STEM textbooks, simulations, and practice sets."],
      ["Desmos", "www.desmos.com", "Free online graphing calculator and interactive classroom math activities."],
      ["GeoGebra", "www.geogebra.org", "Interactive mathematics software for geometry, algebra, and calculus."],
      ["Wolfram Alpha", "www.wolframalpha.com", "Computational knowledge engine for step-by-step math and scientific queries."],
      ["UNESCO Education", "www.unesco.org/en/education", "UN agency reports, standards, and global initiatives for equitable education."],
      ["Common Sense Education", "www.commonsense.org/education", "Digital citizenship curricula and classroom ed-tech reviews for schools."],
      ["Edutopia", "www.edutopia.org", "Evidence-based K-12 teaching strategies and classroom practice articles."],
      ["College Board", "www.collegeboard.org", "Nonprofit administering SAT, AP courses, and college planning resources."],
      ["Federal Student Aid", "studentaid.gov", "Official U.S. Department of Education portal for FAFSA, grants, and loans."],
      ["Fulbright Program", "fulbrightprogram.org", "International educational exchange program for students, scholars, and teachers."],
      ["Khan Academy Kids", "learn.khanacademy.org/khan-academy-kids", "Free early-learning reading, math, and social-emotional activities for children."],
    ],
  },
  {
    department: "Finance & Islamic Finance",
    entries: [
      ["AAOIFI", "aaoifi.com", "Accounting and Auditing Organization setting global Islamic finance standards."],
      ["Islamic Development Bank", "www.isdb.org", "Multilateral development bank funding sustainable growth in member countries."],
      ["Zoya", "zoya.finance", "Shariah compliance screening and portfolio tracking platform for halal investing."],
      ["Wahed", "www.wahed.com", "Shariah-compliant digital investment platform for retail and institutional savers."],
      ["Guidance Residential", "www.guidanceresidential.com", "U.S. provider of Shariah-compliant co-ownership home financing."],
      ["National Zakat Foundation", "www.nzf.org.uk", "UK charity collecting and distributing zakat locally with calculation guides."],
      ["Zakat Foundation of America", "www.zakat.org", "Humanitarian nonprofit offering zakat calculators and global relief programs."],
      ["SEC Investor.gov", "www.investor.gov", "U.S. Securities and Exchange Commission investor education and fraud tools."],
      ["Federal Reserve", "www.federalreserve.gov", "U.S. central bank publishing economic data, monetary policy, and consumer guides."],
      ["World Bank", "www.worldbank.org", "International financial institution offering open development data and research."],
      ["IRS", "www.irs.gov", "Official U.S. Internal Revenue Service tax forms, filing rules, and nonprofit guidance."],
      ["FINRA", "www.finra.org", "Financial industry regulator providing BrokerCheck and investor literacy tools."],
      ["Morningstar", "www.morningstar.com", "Independent investment research, fund ratings, and financial market data."],
      ["Get Smarter About Money (Ontario)", "www.getsmarteraboutmoney.ca", "Ontario Securities Commission unbiased personal finance and budgeting portal."],
      ["MyMoney.gov", "www.mymoney.gov", "U.S. federal financial literacy portal covering saving, budgeting, and debt."],
      ["Islamic Finance Guru", "www.islamicfinanceguru.com", "Educational platform covering halal investing, pensions, and Islamic finance basics."],
      ["Practical Islamic Finance", "www.practicalislamicfinance.com", "Research and educational guides on halal stocks, ETFs, and personal finance."],
      ["Musaffa", "musaffa.com", "Halal stock screening platform and Islamic finance education resources."],
      ["CFA Institute", "www.cfainstitute.org", "Global association of investment professionals publishing ethics and finance standards."],
      ["Kiva", "www.kiva.org", "Nonprofit crowdfunding platform enabling zero-interest microloans worldwide."],
    ],
  },
  {
    department: "Engineering & Tech",
    entries: [
      ["GitHub", "github.com", "Software development platform for Git version control, open source, and CI/CD."],
      ["MDN Web Docs", "developer.mozilla.org", "Authoritative developer documentation for HTML, CSS, JavaScript, and Web APIs."],
      ["W3C", "www.w3.org", "World Wide Web Consortium developing open web and accessibility standards."],
      ["IEEE", "www.ieee.org", "Professional engineering organization publishing technical standards and journals."],
      ["freeCodeCamp", "www.freecodecamp.org", "Nonprofit interactive coding curriculum and free developer certifications."],
      ["The Odin Project", "www.theodinproject.com", "Free open-source full-stack web development curriculum and projects."],
      ["Python.org", "www.python.org", "Official Python programming language documentation, downloads, and tutorials."],
      ["Node.js", "nodejs.org", "Official JavaScript runtime documentation, releases, and guides."],
      ["React", "react.dev", "Official documentation and interactive tutorials for the React UI library."],
      ["TypeScript", "www.typescriptlang.org", "Official handbook and playground for strongly typed JavaScript development."],
      ["Rust", "www.rust-lang.org", "Official documentation and learning book for the Rust systems language."],
      ["Go", "go.dev", "Official documentation, standard library reference, and tutorials for Go."],
      ["PostgreSQL", "www.postgresql.org", "Official documentation for the open-source PostgreSQL relational database."],
      ["Docker", "www.docker.com", "Containerization platform documentation and tools for packaging software."],
      ["Kubernetes", "kubernetes.io", "Open-source container orchestration documentation and architecture guides."],
      ["Linux Foundation", "www.linuxfoundation.org", "Nonprofit supporting open-source infrastructure, training, and standards."],
      ["OWASP", "owasp.org", "Open Worldwide Application Security Project guides and Top 10 vulnerability standards."],
      ["NIST Cybersecurity", "www.nist.gov/cybersecurity", "U.S. National Institute of Standards and Technology cybersecurity frameworks."],
      ["CISA", "www.cisa.gov", "Cybersecurity and Infrastructure Security Agency advisories and defense guides."],
      ["Let's Encrypt", "letsencrypt.org", "Free, automated nonprofit certificate authority providing HTTPS TLS certificates."],
      ["AWS Documentation", "docs.aws.amazon.com", "Official technical reference and architecture guides for Amazon Web Services."],
      ["Google Cloud Docs", "cloud.google.com/docs", "Official engineering documentation and tutorials for Google Cloud Platform."],
      ["Microsoft Learn", "learn.microsoft.com", "Free technical documentation and hands-on learning paths for cloud and dev tools."],
      ["web.dev", "web.dev", "Google engineering guides for web performance, accessibility, and core vitals."],
      ["CSS-Tricks", "css-tricks.com", "Practical front-end web development guides and CSS layout references."],
      ["Can I use", "caniuse.com", "Browser compatibility tables for HTML, CSS, and JavaScript web features."],
      ["Engineers Without Borders USA", "www.ewb-usa.org", "Nonprofit mobilizing engineers to build community infrastructure projects."],
      ["ASME", "www.asme.org", "American Society of Mechanical Engineers codes, standards, and publications."],
    ],
  },
  {
    department: "AI & Data Science",
    entries: [
      ["Hugging Face", "huggingface.co", "Open-source hub for machine learning models, datasets, and ML libraries."],
      ["Kaggle", "www.kaggle.com", "Data science community offering public datasets, notebooks, and competitions."],
      ["Papers with Code", "paperswithcode.com", "Free resource linking machine learning research papers with code implementations."],
      ["arXiv", "arxiv.org", "Open-access preprint archive for AI, computer science, physics, and math."],
      ["PyTorch", "pytorch.org", "Open-source deep learning framework documentation and tutorials."],
      ["TensorFlow", "www.tensorflow.org", "End-to-end open-source machine learning platform and guides."],
      ["scikit-learn", "scikit-learn.org", "Python machine learning library documentation for classical ML algorithms."],
      ["Jupyter", "jupyter.org", "Open-source interactive computing notebooks for data science and research."],
      ["fast.ai", "www.fast.ai", "Free practical deep learning courses and open-source research library."],
      ["DeepLearning.AI", "www.deeplearning.ai", "Structured AI and machine learning courses and short developer guides."],
      ["Google AI", "ai.google", "Google artificial intelligence research publications, models, and tools."],
      ["OpenAI", "openai.com", "AI research and deployment organization publishing model documentation and safety work."],
      ["Anthropic", "www.anthropic.com", "AI safety and research company publishing interpretability and Claude documentation."],
      ["Google DeepMind", "deepmind.google", "Scientific AI research laboratory publishing breakthroughs in biology and ML."],
      ["Mistral AI", "mistral.ai", "AI company developing open-weight and commercial large language models."],
      ["Stanford HAI", "hai.stanford.edu", "Stanford Institute for Human-Centered Artificial Intelligence research and AI Index."],
      ["Partnership on AI", "partnershiponai.org", "Multi-stakeholder nonprofit publishing responsible AI practices and frameworks."],
      ["AI Now Institute", "ainowinstitute.org", "Research institute studying the social and policy implications of AI systems."],
      ["OECD.AI", "oecd.ai", "Global policy observatory tracking national AI strategies, principles, and metrics."],
      ["Mila", "mila.quebec", "Quebec Artificial Intelligence Institute advancing academic deep learning research."],
      ["LangChain", "www.langchain.com", "Framework and documentation for building LLM-powered applications and workflows."],
      ["LlamaIndex", "www.llamaindex.ai", "Data framework for connecting custom knowledge bases to language models."],
      ["Weights & Biases", "wandb.ai", "Developer platform for tracking machine learning experiments and evaluations."],
      ["Our World in Data AI", "ourworldindata.org/artificial-intelligence", "Data-driven charts and essays tracking global artificial intelligence trends."],
      ["Google Colab", "colab.research.google.com", "Hosted Jupyter notebook service for running Python and ML code in the browser."],
      ["Ollama", "ollama.com", "Open-source tool for running open-weight language models locally."],
      ["Elements of AI", "www.elementsofai.com", "Free introductory online course on artificial intelligence fundamentals."],
      ["Distill", "distill.pub", "Peer-reviewed visual journal explaining machine learning concepts clearly."],
    ],
  },
  {
    department: "Islamic Studies",
    entries: [
      ["Quran.com", "quran.com", "Open-source digital Qur'an with translations, tafsir, and audio recitations."],
      ["Sunnah.com", "sunnah.com", "Searchable bilingual library of major authenticated hadith collections."],
      ["Quran Foundation", "quran.foundation", "Nonprofit technology organization building open Islamic digital infrastructure."],
      ["Tanzil", "tanzil.net", "Verified digital Qur'an text project used by scholars and app developers."],
      ["Quranic Arabic Corpus", "corpus.quran.com", "Linguistic resource showing word-by-word Arabic grammar and morphology."],
      ["Yaqeen Institute", "yaqeeninstitute.org", "Research institute publishing peer-reviewed papers on Islamic theology and ethics."],
      ["Bayyinah", "bayyinah.com", "Educational platform focused on Qur'anic Arabic and deep tafsir study."],
      ["SeekersGuidance", "seekersguidance.org", "Free online Islamic seminary offering structured courses and scholarly answers."],
      ["AlMaghrib Institute", "www.almaghrib.org", "Islamic educational institute offering structured seminars and online classes."],
      ["Zaytuna College", "zaytuna.edu", "Accredited Muslim liberal arts college blending Islamic and classical studies."],
      ["IslamQA", "islamqa.info", "Multilingual reference archive of Islamic jurisprudence questions and answers."],
      ["Islamic Society of North America", "isna.net", "National Muslim organization supporting masjids, conventions, and civic engagement."],
      ["Fiqh Council of North America", "fiqhcouncil.org", "Body of Islamic legal scholars issuing guidance for Muslims in North America."],
      ["Muslim Pro", "www.muslimpro.com", "Digital platform for prayer times, Qibla direction, and Qur'an reading."],
      ["IslamicFinder", "www.islamicfinder.org", "Global prayer times, Hijri calendar, and local mosque directory."],
      ["Quranic Arabic Corpus Dictionary", "corpus.quran.com/qurandictionary.jsp", "Root-based Arabic dictionary indexing every lexical occurrence in the Qur'an."],
      ["Al-Islam.org", "www.al-islam.org", "Digital library of Islamic texts, history, and scholarly books."],
      ["Islamic Foundation of Toronto", "islamicfoundation.ca", "Community mosque, school, and educational center serving Greater Toronto."],
      ["ICNA", "www.icna.org", "Islamic Circle of North America community education, outreach, and relief."],
      ["Muslim Association of Canada", "www.macnet.ca", "Grassroots Canadian Muslim charity running schools, youth centers, and masjids."],
      ["Qalam Institute", "www.qalaminstitute.org", "Seminary and podcast network offering accessible Islamic scholarship."],
      ["Al-Madina Institute", "almadinainstitute.org", "Educational nonprofit teaching classical Islamic spirituality and ethics."],
      ["Dar al-Ifta al-Misriyyah", "www.dar-alifta.org", "Historic Egyptian institution issuing Islamic legal opinions and research."],
      ["Ansari AI", "ansari.chat", "AI assistant focused on helping users research Islamic texts and topics."],
      ["Muslim Central", "muslimcentral.com", "Nonprofit audio archive of Islamic lectures, reminders, and podcasts."],
      ["Islamic Horizons", "islamichorizons.net", "Bi-monthly magazine covering Muslim American communities and thought."],
      ["Quran Academy", "quranacademy.io", "Structured online platform for Qur'an memorization, tajweed, and review."],
      ["ProductiveMuslim", "productivemuslim.com", "Articles and frameworks combining Islamic spirituality with personal productivity."],
    ],
  },
  {
    department: "Media & Design",
    entries: [
      ["Canva", "www.canva.com", "Browser-based graphic design tool for posters, slides, and community media."],
      ["Figma", "www.figma.com", "Collaborative UI/UX design, wireframing, and design-system platform."],
      ["Dribbble", "dribbble.com", "Design community showcasing interface, branding, and illustration work."],
      ["Behance", "www.behance.net", "Portfolio platform for graphic design, photography, and visual storytelling."],
      ["Google Fonts", "fonts.google.com", "Open-source library of web typography including Arabic and Latin typefaces."],
      ["Coolors", "coolors.co", "Color palette generator and WCAG contrast checker for digital designers."],
      ["Noun Project", "thenounproject.com", "Searchable library of icons and visual symbols for presentations and apps."],
      ["Lucide Icons", "lucide.dev", "Open-source, clean SVG icon library widely used in modern web applications."],
      ["Simple Icons", "simpleicons.org", "Open-source collection of official SVG brand icons for developers."],
      ["DaVinci Resolve", "www.blackmagicdesign.com/products/davinciresolve", "Professional video editing, color grading, and audio post-production suite."],
      ["Audacity", "www.audacityteam.org", "Free, open-source multi-track audio recorder and podcast editor."],
      ["OBS Studio", "obsproject.com", "Free open-source software for video recording and masjid livestreaming."],
      ["Material Design", "m3.material.io", "Open design system and accessibility guidelines maintained by Google."],
      ["Nielsen Norman Group", "www.nngroup.com", "Research-based UX usability articles and interaction design guidelines."],
      ["Smashing Magazine", "www.smashingmagazine.com", "In-depth articles on web design, accessibility, and front-end craft."],
      ["A List Apart", "alistapart.com", "Editorial publication on web standards, content strategy, and design."],
      ["Poynter", "www.poynter.org", "Nonprofit journalism institute offering media ethics and fact-checking training."],
      ["Nieman Lab", "www.niemanlab.org", "Harvard journalism project analyzing the future of digital news and media."],
      ["Reuters Institute", "reutersinstitute.politics.ox.ac.uk", "Oxford research center studying global journalism and media trust."],
      ["Al Jazeera", "www.aljazeera.com", "International news network covering global affairs and Middle East reporting."],
      ["BBC News", "www.bbc.com/news", "UK public broadcaster providing international news and analysis."],
      ["CBC News", "www.cbc.ca/news", "Canadian public broadcaster reporting national and local news."],
      ["MuslimMatters", "muslimmatters.org", "Independent online publication covering Muslim community affairs and essays."],
      ["Creative Commons", "creativecommons.org", "Nonprofit providing open copyright licenses for sharing creative works."],
    ],
  },
  {
    department: "Business & Entrepreneurship",
    entries: [
      ["Y Combinator", "www.ycombinator.com", "Startup accelerator publishing free founder guides, videos, and templates."],
      ["Startup School", "www.startupschool.org", "Free online founder course and co-founder matching from Y Combinator."],
      ["SBA", "www.sba.gov", "U.S. Small Business Administration guides for planning, funding, and registration."],
      ["BDC", "www.bdc.ca", "Business Development Bank of Canada advisory tools and small-business financing."],
      ["Futurpreneur Canada", "www.futurpreneur.ca", "National nonprofit offering mentorship and financing to young Canadian founders."],
      ["Harvard Business Review", "hbr.org", "Management and strategy publication covering leadership and operations."],
      ["Stratechery", "stratechery.com", "Independent analysis on technology strategy, business models, and media."],
      ["Product Hunt", "www.producthunt.com", "Community platform for discovering and launching new software products."],
      ["Indie Hackers", "www.indiehackers.com", "Community of bootstrapped founders sharing revenue lessons and playbooks."],
      ["Crunchbase", "www.crunchbase.com", "Database of private companies, founders, and startup ecosystem data."],
      ["Stripe Atlas", "stripe.com/atlas", "Founder guides and incorporation resources for launching internet businesses."],
      ["Shopify", "www.shopify.com", "E-commerce platform and merchant guides for running online stores."],
      ["Kauffman Foundation", "www.kauffman.org", "Nonprofit foundation publishing entrepreneurship research and founder toolkits."],
      ["Techstars", "www.techstars.com", "Global startup accelerator network and free entrepreneur toolkit."],
      ["First Round Review", "review.firstround.com", "Tactical essays from startup operators on hiring, product, and leadership."],
      ["Communitech", "www.communitech.ca", "Canadian innovation hub supporting tech founders and scaling companies."],
      ["Ontario Business Registry", "www.ontario.ca/page/ontario-business-registry", "Official Ontario portal for registering and managing businesses and nonprofits."],
      ["Paul Graham Essays", "paulgraham.com", "Collection of influential essays on startups, programming, and writing."],
      ["Entrepreneur", "www.entrepreneur.com", "Publication covering small business operations, marketing, and growth."],
    ],
  },
  {
    department: "Science & Research",
    entries: [
      ["Nature", "www.nature.com", "International weekly journal publishing peer-reviewed scientific research."],
      ["NASA", "www.nasa.gov", "U.S. space agency publishing earth science data, imagery, and STEM resources."],
      ["NOAA", "www.noaa.gov", "National Oceanic and Atmospheric Administration weather and climate datasets."],
      ["National Science Foundation", "www.nsf.gov", "U.S. federal agency funding fundamental science and engineering research."],
      ["NSERC", "www.nserc-crsng.gc.ca", "Natural Sciences and Engineering Research Council of Canada grants and awards."],
      ["Google Scholar", "scholar.google.com", "Academic search engine indexing peer-reviewed papers, theses, and citations."],
      ["Semantic Scholar", "www.semanticscholar.org", "AI-powered academic search engine from Allen Institute for AI."],
      ["JSTOR", "www.jstor.org", "Digital library of academic journals, primary sources, and scholarly books."],
      ["ORCID", "orcid.org", "Open nonprofit registry providing persistent digital identifiers for researchers."],
      ["Zenodo", "zenodo.org", "CERN-backed open repository for sharing research datasets, papers, and code."],
      ["medRxiv", "www.medrxiv.org", "Open preprint server for unpublished health and medical research papers."],
      ["CERN", "home.cern", "European Organization for Nuclear Research open science and physics portal."],
      ["European Space Agency", "www.esa.int", "Intergovernmental space agency sharing earth observation and space missions."],
      ["Scientific American", "www.scientificamerican.com", "Science journalism covering medicine, physics, climate, and technology."],
      ["Royal Society", "royalsociety.org", "Independent UK scientific academy publishing open journals and policy reports."],
      ["Natural History Museum", "www.nhm.ac.uk", "Biodiversity research institution and digitized natural history collections."],
      ["NCBI", "www.ncbi.nlm.nih.gov", "National Center for Biotechnology Information genomics and biomedical databases."],
      ["USGS", "www.usgs.gov", "U.S. Geological Survey earth science maps, water data, and hazard monitoring."],
      ["Copernicus", "www.copernicus.eu", "European Union earth observation program providing free satellite climate data."],
      ["Statistics Canada", "www.statcan.gc.ca", "Canada's national statistical agency publishing census and socioeconomic data."],
      ["Our World in Data", "ourworldindata.org", "Open-access research and interactive charts on global living conditions."],
      ["Muslim Heritage", "muslimheritage.com", "Educational archive documenting historical Muslim contributions to science."],
    ],
  },
  {
    department: "Mental Health",
    entries: [
      ["NIMH", "www.nimh.nih.gov", "National Institute of Mental Health research and evidence-based disorder guides."],
      ["SAMHSA", "www.samhsa.gov", "U.S. Substance Abuse and Mental Health Services Administration treatment locator."],
      ["988 Suicide & Crisis Lifeline", "988lifeline.org", "Free, confidential 24/7 crisis support across the United States and Canada."],
      ["Crisis Text Line", "www.crisistextline.org", "Free 24/7 text-based mental health crisis support with trained counselors."],
      ["Canadian Mental Health Association", "cmha.ca", "National Canadian charity providing community mental health programs and guides."],
      ["Kids Help Phone", "kidshelpphone.ca", "24/7 confidential e-mental health support service for youth across Canada."],
      ["CAMH", "www.camh.ca", "Centre for Addiction and Mental Health clinical resources and research."],
      ["Mental Health America", "mhanational.org", "Community nonprofit offering free mental health screening and educational tools."],
      ["American Psychological Association", "www.apa.org", "Professional psychology organization publishing evidence-based wellbeing guides."],
      ["Psychology Today", "www.psychologytoday.com", "Therapist directory and educational articles on mental health care."],
      ["Institute for Muslim Mental Health", "muslimmentalhealth.com", "Nonprofit advancing culturally responsive Muslim mental health research and training."],
      ["Naseeha", "naseeha.org", "Confidential helpline and peer support for Muslim youth and families."],
      ["Khalil Center", "khalilcenter.com", "Psychological and spiritual community wellness center rooted in Islamic principles."],
      ["Mental Health First Aid", "www.mentalhealthfirstaid.org", "Training programs teaching communities how to recognize and respond to crises."],
      ["Headspace", "www.headspace.com", "Guided mindfulness, sleep, and stress-management education platform."],
      ["The Trevor Project", "www.thetrevorproject.org", "Crisis intervention and suicide prevention organization for young people."],
      ["JED Foundation", "jedfoundation.org", "Nonprofit protecting emotional health and preventing suicide for teens and students."],
      ["Child Mind Institute", "childmind.org", "Independent nonprofit providing clinical guides for children's mental health."],
      ["Mental Health Commission of Canada", "mentalhealthcommission.ca", "National organization developing Canadian mental health standards and tools."],
      ["BounceBack Ontario", "bouncebackontario.ca", "Free guided CBT skill-building program for adults and youth in Ontario."],
      ["Samaritans", "www.samaritans.org", "UK and Ireland 24/7 confidential emotional support helpline."],
      ["WHO Mental Health", "www.who.int/health-topics/mental-health", "World Health Organization global mental health guidelines and reports."],
      ["Black Youth Helpline", "blackyouth.ca", "Canadian national helpline supporting youth and families with culturally relevant care."],
    ],
  },
  {
    department: "Community & Nonprofit",
    entries: [
      ["Islamic Relief Canada", "www.islamicreliefcanada.org", "Humanitarian charity delivering emergency relief and development programs."],
      ["Penny Appeal Canada", "pennyappeal.ca", "Canadian Muslim relief organization funding water, food, and community aid."],
      ["Muslim Welfare Centre", "muslimwelfarecentre.com", "Canadian charity operating food banks, shelters, and family support services."],
      ["Human Concern International", "humanconcern.org", "Canada's oldest Muslim relief charity supporting global humanitarian projects."],
      ["ICNA Relief", "icnarelief.org", "North American nonprofit providing food pantries, shelters, and disaster relief."],
      ["Charity Navigator", "www.charitynavigator.org", "Independent evaluator rating nonprofit transparency, governance, and impact."],
      ["Candid (GuideStar)", "candid.org", "Nonprofit data platform offering charity profiles, 990 filings, and grant tools."],
      ["GoFundMe", "www.gofundme.com", "Online fundraising platform for personal causes and community campaigns."],
      ["Idealist", "www.idealist.org", "Global network connecting volunteers and professionals with nonprofits."],
      ["United Way", "www.unitedway.org", "Community impact network mobilizing local health, education, and housing aid."],
      ["American Red Cross", "www.redcross.org", "Humanitarian organization providing disaster relief, blood services, and training."],
      ["Canadian Red Cross", "www.redcross.ca", "Canadian humanitarian charity delivering emergency response and first aid."],
      ["World Food Programme", "www.wfp.org", "UN humanitarian agency fighting global hunger and emergency food insecurity."],
      ["Habitat for Humanity", "www.habitat.org", "Global nonprofit building affordable housing alongside local communities."],
      ["Feeding America", "www.feedingamerica.org", "Nationwide U.S. network of food banks and hunger-relief programs."],
      ["Daily Bread Food Bank", "www.dailybread.ca", "Toronto food bank network fighting hunger and publishing food-insecurity research."],
      ["TechSoup", "www.techsoup.org", "Nonprofit technology marketplace offering discounted software for charities."],
      ["Google for Nonprofits", "www.google.com/nonprofits", "Free Workspace, Ad Grants, and cloud tools for eligible charitable organizations."],
      ["Microsoft Nonprofits", "www.microsoft.com/en-us/nonprofits", "Software grants and cloud credits for registered nonprofit organizations."],
      ["Ontario Trillium Foundation", "www.otf.ca", "Public grantmaker funding community nonprofits across Ontario."],
      ["Muslim Aid", "www.muslimaid.org", "UK-based international relief and development agency serving vulnerable communities."],
    ],
  },
  {
    department: "Careers & Jobs",
    entries: [
      ["LinkedIn", "www.linkedin.com", "Global professional networking and job search platform."],
      ["Job Bank Canada", "www.jobbank.gc.ca", "Official Government of Canada job board and labor market outlook portal."],
      ["USAJOBS", "www.usajobs.gov", "Official U.S. federal government employment and civil service job portal."],
      ["Wellfound", "wellfound.com", "Startup job board connecting engineers, designers, and operators with founders."],
      ["Hacker News Jobs", "news.ycombinator.com/jobs", "Direct engineering and product job postings from Y Combinator startups."],
      ["Idealist Jobs", "www.idealist.org/en/jobs", "Mission-driven job board for nonprofits, NGOs, and social enterprises."],
      ["Levels.fyi", "www.levels.fyi", "Compensation benchmarks and career leveling data for tech and finance roles."],
      ["O*NET OnLine", "www.onetonline.org", "U.S. Department of Labor occupational database of skills and career pathways."],
      ["Employment Ontario", "www.ontario.ca/page/employment-ontario", "Provincial employment services, apprenticeships, and job-training programs."],
      ["Coursera Career Academy", "www.coursera.org/career-academy", "Job-ready certificate programs designed with industry employers."],
      ["Google Career Certificates", "grow.google/certificates", "Flexible online certificates in data analytics, IT, UX, and cybersecurity."],
      ["Microsoft Learn Career Paths", "learn.microsoft.com/en-us/training/career-paths", "Role-based technical training and certification roadmaps."],
      ["Handshake", "joinhandshake.com", "Career network connecting university students and recent graduates with employers."],
      ["Welcome to the Jungle", "www.welcometothejungle.com", "Job discovery platform with transparent company profiles and tech roles."],
      ["Remote OK", "remoteok.com", "Global job board specializing in remote software, design, and operations roles."],
      ["We Work Remotely", "weworkremotely.com", "Curated board of distributed and remote-first professional positions."],
      ["Toptal", "www.toptal.com", "Global talent network for freelance software engineers, designers, and finance experts."],
      ["Built In", "builtin.com", "Technology company directory and job board across major startup hubs."],
      ["Dice", "www.dice.com", "Career marketplace focused on software engineering, data, and IT roles."],
      ["CharityVillage", "charityvillage.com", "Leading Canadian job board and career resource for the nonprofit sector."],
      ["CareerOneStop", "www.careeronestop.org", "U.S. Department of Labor career exploration, resume, and training toolkit."],
    ],
  },
  {
    department: "Environment & Stewardship",
    entries: [
      ["UN Environment Programme", "www.unep.org", "United Nations authority setting the global environmental and climate agenda."],
      ["NASA Climate", "climate.nasa.gov", "Satellite-backed climate science indicators, data visualizations, and articles."],
      ["EPA", "www.epa.gov", "U.S. Environmental Protection Agency air, water, and sustainability resources."],
      ["GreenFaith", "greenfaith.org", "Multi-faith climate justice organization mobilizing religious communities."],
      ["IFEES / EcoIslam", "www.ifees.org.uk", "Islamic Foundation for Ecology and Environmental Sciences teaching Islamic stewardship."],
      ["Project Drawdown", "drawdown.org", "Research organization evaluating practical, science-based climate solutions."],
      ["World Resources Institute", "www.wri.org", "Global research nonprofit working on food, forests, water, and clean energy."],
      ["Climate.gov", "www.climate.gov", "NOAA portal providing climate data maps, educational guides, and news."],
      ["Carbon Brief", "www.carbonbrief.org", "Data-driven publication covering climate science and energy policy."],
      ["Global Forest Watch", "www.globalforestwatch.org", "Open-source platform monitoring global forest change with satellite data."],
      ["Ellen MacArthur Foundation", "www.ellenmacarthurfoundation.org", "Charity advancing circular economy design, policy, and waste reduction."],
      ["RMI", "rmi.org", "Independent nonprofit accelerating clean energy transitions worldwide."],
      ["IRENA", "www.irena.org", "International Renewable Energy Agency publishing global clean-energy statistics."],
      ["The Nature Conservancy", "www.nature.org", "Global conservation nonprofit protecting lands, freshwater, and ecosystems."],
      ["Sierra Club", "www.sierraclub.org", "Grassroots environmental organization advocating for clean energy and parks."],
      ["David Suzuki Foundation", "davidsuzuki.org", "Canadian science-based environmental charity supporting climate and nature action."],
      ["Toronto and Region Conservation Authority", "trca.ca", "Watershed conservation authority managing parks, flood safety, and urban nature."],
    ],
  },
  {
    department: "Youth & Family",
    entries: [
      ["Boys & Girls Clubs of Canada", "www.bgccan.com", "National youth organization offering after-school programs and mentorship."],
      ["Big Brothers Big Sisters", "www.bbbs.org", "Youth mentoring network pairing young people with vetted adult mentors."],
      ["4-H Canada", "4-h-canada.ca", "Youth leadership program focused on STEM, community service, and agriculture."],
      ["Common Sense Media", "www.commonsensemedia.org", "Independent age ratings and digital-safety guides for parents and families."],
      ["Girls Who Code", "girlswhocode.com", "Nonprofit closing the gender gap in technology through youth coding clubs."],
      ["Technovation", "www.technovation.org", "Global tech entrepreneurship program guiding girls to build community apps."],
      ["FIRST Robotics", "www.firstinspires.org", "International youth robotics and STEM team-competition organization."],
      ["Junior Achievement", "www.ja.org", "Nonprofit teaching youth financial literacy, work readiness, and entrepreneurship."],
      ["Kids Code Jeunesse", "kidscodejeunesse.org", "Canadian charity bringing coding and AI literacy workshops to classrooms."],
      ["Actua", "www.actua.ca", "Canada's largest STEM youth outreach network running hands-on camps."],
      ["Canada Learning Code", "www.canadalearningcode.ca", "Charity providing beginner-friendly coding workshops for youth and educators."],
      ["Hack Club", "hackclub.com", "Global nonprofit network of student-led high school coding and maker clubs."],
      ["Muslim Students' Association National", "www.msanational.org", "Continental network supporting Muslim university students and campus chapters."],
      ["Caring for Kids (CPS)", "caringforkids.cps.ca", "Canadian Paediatric Society health and development guides for parents."],
      ["HealthyChildren.org", "www.healthychildren.org", "American Academy of Pediatrics evidence-based parenting and child health portal."],
      ["Cybertip.ca", "www.cybertip.ca", "Canada's national tipline and online safety education center for families."],
    ],
  },
];

export interface DirectorySeedRow {
  department: string;
  name: string;
  url: string;
  description: string;
}

export const DIRECTORY_LINK_SEEDS: DirectorySeedRow[] = DIRECTORY_SPECS.flatMap((group) =>
  group.entries.map(([name, hostPath, description]) => ({
    department: group.department,
    name,
    url: `https://${hostPath}`,
    description,
  })),
);

export async function ensureResourceTables(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS ai_tools (
      id serial PRIMARY KEY,
      name text NOT NULL UNIQUE,
      url text NOT NULL,
      category text NOT NULL,
      description text NOT NULL,
      departments text[] NOT NULL,
      logo_slug text,
      verified_at timestamptz NOT NULL DEFAULT now(),
      sort_order integer NOT NULL DEFAULT 0
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS directory_links (
      id serial PRIMARY KEY,
      department text NOT NULL,
      name text NOT NULL,
      url text NOT NULL UNIQUE,
      description text NOT NULL,
      https boolean NOT NULL DEFAULT true,
      status_code integer,
      verified boolean NOT NULL DEFAULT false,
      verified_at timestamptz
    )
  `);
}

export async function seedAiTools(): Promise<void> {
  await ensureResourceTables();
  for (const tool of AI_TOOL_SEEDS) {
    await db
      .insert(aiToolsTable)
      .values({
        name: tool.name,
        url: tool.url,
        category: tool.category,
        description: tool.description,
        departments: tool.departments,
        logoSlug: tool.logoSlug,
        sortOrder: tool.sortOrder,
        verifiedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: aiToolsTable.name,
        set: {
          url: tool.url,
          category: tool.category,
          description: tool.description,
          departments: tool.departments,
          logoSlug: tool.logoSlug,
          sortOrder: tool.sortOrder,
        },
      });
  }
}

export async function seedDirectoryLinks(): Promise<void> {
  await ensureResourceTables();
  const batchSize = 50;
  for (let i = 0; i < DIRECTORY_LINK_SEEDS.length; i += batchSize) {
    const batch = DIRECTORY_LINK_SEEDS.slice(i, i + batchSize);
    await db
      .insert(directoryLinksTable)
      .values(
        batch.map((item) => ({
          department: item.department,
          name: item.name,
          url: item.url,
          description: item.description,
          https: item.url.startsWith("https://"),
          verified: false,
        })),
      )
      .onConflictDoNothing({ target: directoryLinksTable.url });
  }
}

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export interface VerificationSummary {
  skipped: boolean;
  total: number;
  verified: number;
  failed: number;
  byDepartment: Array<{ department: string; verified: number; total: number }>;
}

let verificationInFlight = false;

export async function verifyDirectoryLinks(options?: {
  force?: boolean;
  concurrency?: number;
  timeoutMs?: number;
}): Promise<VerificationSummary> {
  const force = options?.force ?? false;
  const concurrency = options?.concurrency ?? 16;
  const timeoutMs = options?.timeoutMs ?? 15_000;

  if (verificationInFlight) {
    return { skipped: true, total: 0, verified: 0, failed: 0, byDepartment: [] };
  }

  await ensureResourceTables();

  if (!force) {
    const [latest] = await db
      .select({
        maxVerifiedAt: sql<string | null>`MAX(${directoryLinksTable.verifiedAt})`,
      })
      .from(directoryLinksTable);
    if (latest?.maxVerifiedAt) {
      const ageMs = Date.now() - new Date(latest.maxVerifiedAt).getTime();
      if (ageMs < 24 * 60 * 60 * 1000) {
        return { skipped: true, total: 0, verified: 0, failed: 0, byDepartment: [] };
      }
    }
  }

  verificationInFlight = true;
  try {
    const rows = await db.select().from(directoryLinksTable);
    let cursor = 0;

    const checkOne = async (row: typeof rows[number]) => {
      const now = new Date();
      if (!row.url.startsWith("https://")) {
        await db
          .update(directoryLinksTable)
          .set({ https: false, statusCode: null, verified: false, verifiedAt: now })
          .where(eq(directoryLinksTable.id, row.id));
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(row.url, {
          method: "GET",
          redirect: "follow",
          signal: controller.signal,
          headers: {
            "User-Agent": BROWSER_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
          },
        });
        // Cancel body stream immediately so we don't download large pages
        await res.body?.cancel().catch(() => {});
        const finalUrl = res.url || row.url;
        const isHttps = finalUrl.startsWith("https://");
        const okStatus = res.status >= 200 && res.status <= 399;
        const verified = isHttps && okStatus;
        await db
          .update(directoryLinksTable)
          .set({
            https: isHttps,
            statusCode: res.status,
            verified,
            verifiedAt: now,
          })
          .where(eq(directoryLinksTable.id, row.id));
      } catch {
        await db
          .update(directoryLinksTable)
          .set({
            https: row.url.startsWith("https://"),
            statusCode: null,
            verified: false,
            verifiedAt: now,
          })
          .where(eq(directoryLinksTable.id, row.id));
      } finally {
        clearTimeout(timer);
      }
    };

    const workers = Array.from({ length: Math.min(concurrency, rows.length) }, async () => {
      while (true) {
        const idx = cursor++;
        if (idx >= rows.length) break;
        await checkOne(rows[idx]);
      }
    });

    await Promise.all(workers);

    const updated = await db.select().from(directoryLinksTable);
    const deptMap = new Map<string, { verified: number; total: number }>();
    let verifiedCount = 0;
    for (const r of updated) {
      const entry = deptMap.get(r.department) ?? { verified: 0, total: 0 };
      entry.total += 1;
      if (r.verified) {
        entry.verified += 1;
        verifiedCount += 1;
      }
      deptMap.set(r.department, entry);
    }

    const byDepartment = [...deptMap.entries()]
      .map(([department, counts]) => ({ department, ...counts }))
      .sort((a, b) => a.department.localeCompare(b.department));

    logger.info(
      { total: updated.length, verified: verifiedCount, failed: updated.length - verifiedCount },
      "Directory link verification completed",
    );

    return {
      skipped: false,
      total: updated.length,
      verified: verifiedCount,
      failed: updated.length - verifiedCount,
      byDepartment,
    };
  } finally {
    verificationInFlight = false;
  }
}

export async function seedResourcesData(): Promise<void> {
  await seedAiTools();
  await seedDirectoryLinks();
  logger.info(
    { tools: AI_TOOL_SEEDS.length, directoryLinks: DIRECTORY_LINK_SEEDS.length },
    "AI tools and vetted directory links seeded",
  );
}
