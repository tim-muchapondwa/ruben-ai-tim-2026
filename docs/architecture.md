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
      auth.js                      # Google sign-in and user profile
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