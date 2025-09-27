Product Requirements Document (PRD)

Project: Voice/Web Research Agent with YouTube Scraping
Owner: Marcin
Status: Draft v0.2 (English)
Last updated: {{TODAY}}

⸻

1) Problem & Goal

Problem: Users who want to explore new projects or define their interests lack an interactive way to express their ideas verbally and immediately connect with curated content (like YouTube videos) relevant to their goals.

Primary goal: Provide a conversational onboarding where the user can describe their interests and project ideas by voice. The system creates a structured project, scrapes relevant YouTube channels/videos, and generates a curated feed of content with reasoning why each piece matches.

Success metrics (V0)
	•	% of users who successfully create a project after the first voice interaction.
	•	% of projects that return at least 5 relevant YouTube video matches.
	•	Time-to-first-result (< 1 minute from project creation to curated list).

⸻

2) Users & JTBD
	•	ICP: Makers, founders, engineers, researchers.
	•	Jobs-to-be-done:
	•	When I start a new project, I want to describe it naturally by speaking, so that I can quickly get curated learning resources.
	•	When I outline my interests, I want the system to continuously fetch relevant YouTube content, so I don’t waste time manually searching.

⸻

3) Scope V0 (MVP)

Must-have
	•	Voice-based project creation: integrate Hume.ai (speech-to-text) and Samba AI (LLM for reasoning + text-to-speech).
	•	Store projects in DB with project metadata + linked API keys.
	•	On project creation: run Apify YouTube Scraper actor to fetch metadata & transcripts from provided channels/keywords.
	•	Database for channels and transcripts (per project).
	•	“Generate content” button: trigger Samba AI LLM to:
	1.	Read ~20 most recent transcripts from DB.
	2.	Select subset relevant to the project.
	3.	Return links + justification text.

Nice-to-have
	•	Project dashboard with multiple data sources (YouTube, blogs, X posts).
	•	Continuous background refresh (cron / webhook).
	•	Export selected content to Raindrop or Notion.

Out-of-scope (V0)
	•	Payment & subscription.
	•	Multi-tenant organizations.

⸻

4) Constraints & Risks
	•	Hume.ai latency for speech recognition.
	•	Accuracy of Samba AI in selecting relevant transcripts.
	•	API rate limits from Apify when scraping many channels. (Link to apify bot https://console.apify.com/actors/67Q6fmd8iedTVcCwY/input)
	•	Legal constraints: only scrape public YouTube data (transcripts & metadata).

⸻

5) Acceptance Criteria (V0)
	•	“As a user I can speak my interests → system transcribes → project created with description stored in DB.”
	•	“As a user I can paste a YouTube channel link → system fetches transcripts and stores them in DB.”
	•	“As a user I can click Generate Content → I get back a list of 5–10 YouTube links with short justifications why they are relevant.”

⸻

6) UX Flows
	1.	Project creation
	•	User clicks “New Project” → prompted to speak → Hume.ai STT → text → stored via Samba AI → Project entry created in DB.
	2.	Channel input
	•	User adds YouTube channel → Apify actor scrapes videos + transcripts → stored in DB.
	3.	Generate content
	•	User clicks button → fetch transcripts → Samba AI LLM filters and annotates results → UI displays cards with (title, link, reason).

⸻

7) System Design (high-level)
	•	Frontend: Next.js 15 (App Router) + Tailwind/Shadcn.
	•	APIs:
	•	/api/project/create → integrates Hume.ai + Samba AI.
	•	/api/youtube/add-channel → runs Apify scraper.
	•	/api/project/generate-content → fetch DB transcripts, call Samba AI.
	•	DB: Postgres (Neon).
	•	User: id, email.
	•	Project: id, userId, description, createdAt.
	•	Channel: id, projectId, url.
	•	Transcript: id, channelId, videoId, text, createdAt.
	•	MCP (optional V0): raindrop-mcp, web.search-mcp.

⸻

8) Analytics
	•	Events: project_created, channel_added, transcript_scraped, content_generated.

⸻

9) Rollout plan
	•	V0.1 (day 1–2): Skeleton Next.js, auth, project creation with mocked Hume/Samba.
	•	V0.2: Real Hume.ai STT + Samba AI API integrated, Apify YouTube Scraper connected.
	•	V0.3: DB storage for transcripts + content generation flow.
	•	V0.4: Production deploy (Render/Vercel + Neon DB).

⸻

10) Definition of Done
	•	End-to-end flow tested: voice input → project created → channel scraped → transcripts stored → generate content returns curated links.
	•	DB schema deployed and seeded.
	•	User can repeat process for multiple projects.