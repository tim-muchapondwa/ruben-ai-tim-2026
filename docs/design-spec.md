# Ruben — Project Structure & Copilot Build Guide

A folder plan, a setup checklist, and the exact steps to give GitHub Copilot, in order. November 2026.

## 1. What you need before you start

### Install

- Node.js (current LTS), Git, and VS Code.
- VS Code extensions: GitHub Copilot, GitHub Copilot Chat, ESLint, Prettier, Tailwind CSS IntelliSense.
- Firebase CLI: `npm install -g firebase-tools`

### Accounts and keys

- **GitHub account** with Copilot access. Check GitHub Education for free student access.
- **Firebase project** at console.firebase.google.com. Cloud Functions and scheduled functions need the **Blaze (pay as you go) plan**, which asks for a card. The free allowance is generous for personal use, but set a budget alert on day one.
- **AI key:** a Gemini API key from Google AI Studio (has a free tier) and/or an Anthropic API key. Start with Gemini to keep costs near zero.
- **Google Cloud:** enable the Calendar API and YouTube Data API v3. Create an OAuth consent screen in Testing mode, add your own Google account as a test user, and create an OAuth client.
- **Spotify Developer account:** create an app. Check Spotify’s current access rules for new apps before relying on it.
- **football-data.org** API key (free tier). AniList needs no key for public data.
- **Later, optional:** ElevenLabs or Google Cloud TTS for a natural voice.

### The golden rule for keys

The React app (browser) may only hold the public Firebase web config. Every secret (AI keys, Spotify secret, OAuth secrets) goes into Firebase secrets with `firebase functions:secrets:set NAME`. Never commit `.env` files. Create `.gitignore` before your first commit. If a key ever leaks, rotate it immediately.

## 2. Folder plan

JavaScript (JSX) is used throughout to keep things simple. TypeScript can be added later.

```
ruben/
  .github/
    copilot-instructions.md        # rules Copilot follows every time
  docs/
    design-spec.md                 # the Ruben Design Specification v2
    architecture.md                # this folder plan
  public/
    icons/                         # PWA icons
    manifest.webmanifest
  src/
    main.jsx
    app/
      App.jsx
      router.jsx                   # all routes
      providers.jsx                # theme, auth, query providers
    assets/
      fonts/                       # Geist Sans and Geist Mono (self-hosted)
      noise.png                    # film-grain texture
    styles/
      tokens.css                   # colour, radius, motion tokens
      globals.css                  # base styles, grain overlay, focus rings
    components/
      ui/                          # GlassPanel, Pill, Button, Toggle, Skeleton,
                                   # EmptyState, ErrorState, Toast
      orb/                         # Orb.jsx, OrbVisual.jsx, orbStates.js, StatusPill.jsx
      shell/                       # TopBar, Dock, MoreSheet, CommandBar, NotificationCenter
      chat/                        # ChatBubble, TraceCard, SourceChip, Composer
      planner/                     # WeekGrid, ExamBlock, StudyBlock, TaskCard, TaskList
      feed/                        # FeedCard, MatchTile, FilterPills
      learn/                       # TopicCard, QuizCard, StreakGrid
      media/                       # NowPlaying, VideoCard
    pages/
      Home.jsx  Chat.jsx  Planner.jsx  Feed.jsx  Learn.jsx
      Media.jsx  Integrations.jsx  Settings.jsx
      Onboarding.jsx  Login.jsx  RubenMode.jsx
    hooks/
      useAuth.js  useHotkeys.js  useSpeechRecognition.js
      useTTS.js  useTasks.js  useBriefing.js
    store/
      uiStore.js                   # theme, command bar, dock state
      orbStore.js                  # orb state machine
      settingsStore.js
    services/                      # the ONLY place that talks to outside systems
      firebase.js                  # Firebase init (public web config)
      ruben.js                     # calls the Ruben Cloud Function (streaming)
      tasks.js  timetable.js  calendar.js  feed.js  media.js
    lib/
      cn.js  dates.js  constants.js
      mockData.js                  # fake data used until real data is wired
  functions/                       # secure backend (Firebase Cloud Functions)
    src/
      index.js                     # exports all functions
      ruben/
        brain.js                   # model call, tool loop, streaming
        systemPrompt.js            # Ruben’s personality and rules
        memory.js                  # what Ruben remembers about you
        tools/
          searchWeb.js  getScores.js  getAnime.js  readCalendar.js
          addEvent.js  addTask.js  getTimetable.js  summarizePage.js
          quizMe.js  getYoutubePicks.js  playMusic.js
      integrations/
        google.js  spotify.js  youtube.js  football.js  anilist.js
      scheduled/
        morningBriefing.js  eveningReview.js  refreshFeed.js
    package.json
  firebase.json
  firestore.rules
  firestore.indexes.json
  .firebaserc
  .env.example                     # lists variable names only, no values
  .gitignore
  vite.config.js                   # includes the @ alias for src
  package.json
```

**How to think about it:**

- `pages/` are screens. `components/` are the building blocks, grouped by feature.
- `services/` is the only code allowed to call Firebase or the backend. Components never call outside systems directly.
- `functions/` is the secure backend. All AI calls, OAuth tokens and third-party keys live there.
- `docs/` holds the spec so Copilot can read it.

## 3. Set up Copilot once

1. Export the Ruben Design Specification v2 doc as Markdown and save it as `docs/design-spec.md`.
2. Save this folder plan as `docs/architecture.md`.
3. Create `.github/copilot-instructions.md` with the content below. Copilot reads this file automatically.
4. Use Copilot Chat in **Agent mode**, one step at a time.

```
# Ruben project rules
- Stack: React + Vite (JavaScript, JSX), Tailwind CSS, Framer Motion, React Router, Zustand, Firebase.
- Always read docs/design-spec.md before building UI. Follow its tokens, surface tiers, typography and motion rules exactly.
- Design: black and white only. White means live or active, red means muted or error. Maximum 3 blurred layers on screen. All numbers use Geist Mono with tabular-nums.
- Follow the folder structure in docs/architecture.md. Pages in src/pages, reusable UI in src/components, outside calls only in src/services.
- Never put secret keys in frontend code. Secrets live in Firebase Functions only.
- Do not add new libraries without asking first.
- Small functional components. Keep files under about 200 lines. Use clear names. Comment only where logic is not obvious.
- Accessibility: semantic HTML, keyboard support, aria labels, visible focus rings, respect prefers-reduced-motion.
- Use mock data from src/lib/mockData.js until a step says to connect real data.
```

**Working rhythm for every step:**

- Start each new Copilot chat with: *Read .github/copilot-instructions.md and docs/design-spec.md first.*
- Paste one step’s prompt, let it finish, run `npm run dev`, and check the “Done when” line.
- Commit to Git after every working step: `git add . && git commit -m “step 5 shell”`.
- If Copilot makes a mess, undo and re-prompt with a smaller request. Small steps beat big ones.
- Bring errors or design questions to Claude, and paste the code involved.

## 4. The steps to give Copilot

### Phase A — Foundation

**Step 1 — Create the project (you, in the terminal)**

```
npm create vite@latest ruben -- --template react
cd ruben
npm install
git init
```

Then open the folder in VS Code and add the two docs and the instructions file from section 3.

**Step 2 — Dependencies and structure**

```
Install react-router-dom, framer-motion, zustand, lucide-react and firebase. Set up Tailwind CSS using the current official Vite instructions. Add an @ alias pointing to src in vite.config.js. Create every folder and placeholder file listed in docs/architecture.md (empty components can just export a simple function). Add a proper .gitignore that excludes node_modules, dist, .env and .env.local, and create .env.example.
```

Done when: the app runs and the folders match the plan.

**Step 3 — Design tokens and global styles**

```
Implement the colour tokens, radii and motion values from section 3 of docs/design-spec.md in src/styles/tokens.css, with dark as default and a light theme under [data-theme='light']. Self-host Geist Sans and Geist Mono. In globals.css add the dark canvas, the 3% film-grain overlay using src/assets/noise.png, base typography, tabular-nums for numerics, and 2px white focus rings. Connect the tokens to Tailwind so classes like bg-canvas and text-secondary work.
```

Done when: the page is near-black with correct fonts and grain, and the theme attribute switches colours.

**Step 4 — UI primitives**

```
Build these components in src/components/ui following the three surface tiers in the spec: GlassPanel (props: tier 0, 1 or 2), Pill, Button (primary, ghost, icon), Toggle, Skeleton (monochrome shimmer), EmptyState, ErrorState and Toast. Only tier 2 may use backdrop-blur. Create a temporary /kit route that shows every component so I can review them.
```

Done when: the /kit page shows all components in dark and light.

### Phase B — Shell and orb

**Step 5 — Router and app shell**

```
Set up React Router in src/app/router.jsx with routes for Home, Chat, Planner, Feed, Learn, Media, Integrations, Settings, Onboarding, Login and RubenMode. Build the shell in src/components/shell: a slim floating glass TopBar (RUBEN title on the left, time and next-event pills in the centre, command, notification and settings icons on the right) and a floating glass Dock with 5 items (Home, Chat, Planner, Feed, Learn) plus a More item that opens a MoreSheet with Media, Integrations and Settings. Add a theme toggle and a short fade-plus-8px-drift page transition. It must work on mobile and respect safe-area insets.
```

Done when: you can navigate every screen on desktop and a phone-sized window.

**Step 6 — Command bar and shortcuts**

```
Build the CommandBar (Ctrl+K) as a tier 2 glass modal with a search field and results for: navigate to a screen, add a task, ask Ruben, switch theme. Add a useHotkeys hook and the shortcuts from section 9 of the spec (Ctrl+K, G then H/C/P/F/L for navigation). Trap focus inside the modal and close it with Esc.
```

Done when: Ctrl+K opens it and every action works with the keyboard.

**Step 7 — The orb (version A)**

```
Build the Orb in src/components/orb using layered SVG or CSS gradients animated with Framer Motion (no WebGL yet). Create the state machine in orbStore.js with states: idle, listening, thinking, speaking, muted, error. Each state has the visuals described in section 4 of the spec. Tapping the orb centre toggles muted and shows a red mute icon. Add the StatusPill beneath it showing the state or tool name. Make it a real button with aria-pressed and an aria-live status pill. Add a dev-only panel to switch states manually, and sizes 56, 160 and 240px. Support prefers-reduced-motion.
```

Done when: you can cycle through every state and tap-to-mute works with the red icon.

### Phase C — Screens with mock data

**Step 8 — Home**

```
Build the Home page per the spec: the orb with a single NEXT UP line beneath it, a collapsed Daily Briefing card, today’s timeline with a thin white now line, and small monochrome routine rings. Use mockData.js. Desktop uses three columns, mobile stacks. Add skeleton and empty states.
```

**Step 9 — Chat**

```
Build the Chat page: small orb docked in the header, flat chat bubbles, TraceCard components for tool calls (for example CHECKING CALENDAR → 3 events, expandable), SourceChips, a streaming text effect with a thin caret, and a Composer with text field, push-to-talk mic button, send button and suggestion chips. Simulate streaming from mock responses in services/ruben.js for now.
```

**Step 10 — Planner**

```
Build the Planner page: a week grid with a live now line, ExamBlock (bright, mono code and countdown) and StudyBlock (soft translucent), a TaskList with quick add and priority marks, and a mobile one-day view with a swipeable day strip. Add a Ruben Suggests card with Accept and Dismiss. Allow dragging study blocks. Use mock data.
```

**Step 11 — Remaining screens**

```
Build these pages per the spec using mock data: Feed (filter pills, FeedCard, live MatchTile with mono minute, why-you’re-seeing-this line), Learn (today’s new thing, QuizCard with instant feedback, spaced-repetition due count, StreakGrid), Media (NowPlaying card with grayscale artwork, VideoCards), Integrations (status cards with plain-language permissions and confirm-to-disconnect), Settings (grouped cards that save instantly), and Onboarding/Login (three steps maximum, orb wakes up, permissions asked just-in-time).
```

Done when: every screen exists, looks right, and has loading, empty and error states.

**Step 12 — Ruben Mode**

```
Build the RubenMode page: near-black screen, 240px centred orb, live transcript fading beneath it, and only mute and exit controls. Open it by double-tapping the orb or pressing Ctrl+Shift+Space. Exit with Esc.
```

### Phase D — Real backend

**Step 13 — Firebase, auth and data**

```
I have created a Firebase project. Set up services/firebase.js with the web config from environment variables. Implement Google sign-in with a useAuth hook and protect routes so logged-out users go to Login. Create Firestore collections users, tasks, events, examTimetable, briefings, feedItems, learning, conversations and integrations. Write firestore.rules so each signed-in user can only read and write their own data, and the integrations collection is not readable from the client. Replace the mock data for tasks and the exam timetable with real Firestore data using useTasks.
```

(You first run `firebase login` and `firebase init` for Firestore, Functions, Hosting and Emulators, choosing JavaScript.)

**Step 14 — Ruben’s brain**

```
In functions/, create an HTTPS streaming function called ruben. It verifies the Firebase auth token, loads the system prompt from systemPrompt.js (calm, concise, slightly dry personality from section 8 of the spec), calls the Gemini API with tool calling (API key from a Firebase secret), and streams text and tool events back. Start with two tools: get_exam_timetable and add_task, which read and write Firestore. Wire src/services/ruben.js to stream the response into the Chat page, showing TraceCards when tools run. Save conversations to Firestore.
```

Done when: you can ask “What’s on my timetable?” and Ruben answers from your real data.

**Step 15 — Voice**

```
Build useSpeechRecognition using the browser Web Speech API (hold Space or the mic button for push-to-talk) and useTTS using browser speech synthesis. Connect both to the orb states: listening, thinking, speaking. Mute stops the mic and Ruben’s voice. Esc interrupts speech. Detect unsupported browsers and fall back to text with a clear message. Drive the orb animation from audio level where possible.
```

Note: speech recognition works best in Chrome and Edge. Support in Safari is partial and Firefox has none, so the text fallback matters.

**Step 16 — Google Calendar**

```
Implement Google OAuth for Calendar in functions/integrations/google.js. Store refresh tokens server-side in the integrations collection (not client-readable). Add read_calendar and add_event tools. add_event must ask for confirmation in the chat before creating anything. Show events in Planner and Home.
```

**Step 17 — Scheduled briefings and notifications**

```
Create scheduled functions morningBriefing and eveningReview that build a briefing from tasks, calendar, exam timetable and top feed items using Ruben, save it to briefings, and send a push notification through Firebase Cloud Messaging at the user’s routine time (default timezone Africa/Johannesburg). Build the in-app NotificationCenter and request notification permission only when the user enables it in Settings.
```

**Step 18 — Live data: feed, anime, YouTube, Spotify**

```
Add integrations one at a time, each in its own file under functions/integrations with matching Ruben tools: football-data.org (scores and fixtures), AniList (releases), YouTube Data API (picks), then Spotify (now playing and basic controls). Cache results in feedItems for a few minutes to respect rate limits. Add search_web and summarize_page tools. Update the Feed, Media and Integrations pages to use real data and show honest error and not-connected states.
```

### Phase E — Polish and launch

**Step 19 — Orb upgrade, PWA, accessibility, performance**

```
Upgrade the orb with a WebGL liquid-ribbon version, lazy-loaded, falling back to version A when WebGL is unavailable, battery saver is on, or reduced motion is set. Make the app an installable PWA with a manifest, icons and an offline shell that shows cached tasks and the timetable with an OFFLINE pill. Run an accessibility pass: contrast, focus rings, keyboard navigation, aria labels, live regions. Add route-level code splitting and check performance on a mid-range phone.
```

**Step 20 — Deploy**

```
Set up Firebase Hosting for the built app, configure single-page-app rewrites, set all function secrets, and deploy with firebase deploy. Give me a checklist to verify auth, Firestore rules, scheduled functions and push notifications work in production.
```

## 5. Where Claude and Gemini fit

- **Copilot:** writes the code, step by step.
- **Claude:** helps you plan, debug errors, review Copilot’s output, and refine Ruben’s system prompt and tool design.
- **Gemini:** can be Ruben’s in-app brain through its API (free tier), or a second opinion when you’re stuck.

## 6. Common problems

- **Copilot ignores the design:** open `docs/design-spec.md` and `#file` attach it to your prompt.
- **Blurry or laggy UI:** too many blurred layers. Switch non-floating panels to tier 0.
- **Function won’t deploy:** check you’re on the Blaze plan and that secrets are set.
- **OAuth error:** confirm your Google account is listed as a test user and the redirect URL matches exactly.
- **Voice doesn’t work:** use Chrome or Edge over HTTPS or localhost, and allow the microphone.
