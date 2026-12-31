# Firebase setup

## Web app configuration

Copy `.env.example` to `.env.local` and fill in the Firebase Web App config from Firebase Console → Project settings → Your apps. The client config is public Firebase configuration, not an admin credential. Do not put service-account keys or other secrets in Vite environment variables.

Required values are `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`. Push notifications also require `VITE_FIREBASE_MESSAGING_SENDER_ID` and `VITE_FIREBASE_VAPID_KEY`.

For a deployed Firebase project, configure these Console settings:

1. Enable **Authentication → Sign-in method → Google**.
2. Add the development and production hostnames to **Authentication → Settings → Authorized domains**.
3. Create a **Firestore Database** in the project.
4. Deploy `firestore.rules` with `firebase deploy --only firestore:rules` after selecting the correct Firebase project.

## Run locally without Blaze

The Auth, Firestore, and Functions emulators let Ruben run locally without deploying Cloud Functions or enabling the Blaze plan. The scheduled functions will not run automatically in this setup; use **Generate my briefing** on Home to create a morning briefing or evening review on demand.

1. Install the Firebase CLI and Functions dependencies:

   ```sh
   npm install -g firebase-tools
   npm install --prefix functions
   ```

   Install Java JDK 11 or newer and confirm `java -version` works; the Firestore emulator requires Java.

2. Copy `.env.example` to the app's `.env.local`, fill in the public Firebase web-app configuration, and leave `VITE_USE_EMULATORS=true`. The function URL overrides in the example already point at the local Functions emulator.
3. Create `functions/.env.local` with this non-secret Functions parameter:

   ```text
   RUBEN_WEB_APP_URL=http://localhost:5173
   ```

4. `functions/.secret.local` is a local-only template with the seven secret names required by the Functions. Fill their values on your machine; Firebase's Functions emulator reads this file, and it must never be committed or pasted into chat.

   Add one `NAME=` line for each of these names, then fill the values only in that local file:

   ```text
   GEMINI_API_KEY=
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   FOOTBALL_DATA_API_KEY=
   YOUTUBE_API_KEY=
   SPOTIFY_CLIENT_ID=
   SPOTIFY_CLIENT_SECRET=
   ```

5. In one terminal, start Auth, Firestore, and Functions:

   ```sh
   npm run emulators
   ```

   The ports are Auth `9099`, Firestore `8080`, and Functions `5001`. The Emulator UI is at `http://127.0.0.1:4000`.
6. In another terminal, start the Vite app:

   ```sh
   npm run dev
   ```

   Open `http://localhost:5173` and sign in through the Auth emulator. Once signed in, copy the user's UID from the Emulator UI and seed sample records:

   ```sh
   npm run seed:emulator -- YOUR_AUTH_EMULATOR_UID
   ```

   The seed script writes three tasks and two exams only to `127.0.0.1:8080`. It uses deterministic document IDs, so rerunning it updates the same sample records.

The Firebase emulators keep Auth and Firestore data local; requests to Gemini and the optional provider integrations still use their external APIs and the local secret file. Keep Firebase CLI running while using the app. Stop the emulators with Ctrl+C.

## Ownership and collections

User-owned top-level records include a `userId` field containing the Firebase Auth UID. Client queries filter by that UID; Firestore rules also verify ownership on every document and prevent changing its owner. User profile documents are stored at `users/{uid}`. The `integrations` collection is deliberately denied to client SDKs and is reserved for trusted server-side code.

Firestore does not retain empty collections. Each collection appears in the console when the first document is written.

| Collection | Client access | Fields used by the current app |
|---|---|---|
| `users` | Own profile document only | `uid`, `email`, `displayName`, `photoURL`, `createdAt`, `updatedAt` |
| `tasks` | Own documents | `userId`, `title`, `priority` (`low`, `medium`, `high`), `completed`, `createdAt`, `updatedAt` |
| `events` | Own documents | `userId`, `sourceId`, `type`, `title`, `detail`, `date` (`YYYY-MM-DD`), `time` (`HH:mm`), positive `duration` in minutes, `updatedAt`, optional `deleted` tombstone |
| `examTimetable` | Own documents; read by Planner | `userId`, `title`, `date` (`YYYY-MM-DD`), `time` (`HH:mm`), positive `duration` in minutes; optional `code` and `detail` |
| `briefings` | Own documents | `userId` and briefing data |
| `feedItems` | Own feed documents; provider cache is server-only | `userId` and feed data |
| `learning` | Own documents | `userId` and learning data |
| `conversations` | Own documents | `userId` and conversation data |
| `notifications` | Read own; mark own notifications read | `userId`, `kind`, `title`, `body`, `createdAt`, optional `readAt` |
| `integrations` | No client access | Manage only from trusted server code |
| `notificationTokens` | No client access | Server-only FCM device tokens |

Tasks can be added, completed, and deleted in Planner; changes sync live from Firestore. Planner calendar events are also listened to in real time; moving, accepting a suggested study block, or deleting an event persists to the user's `events` collection. Deleted mock schedule items are retained as owner-scoped tombstones so they do not reappear after reload. The Planner also listens to `examTimetable` and shows only exams whose `date` falls in the displayed week. Add exam documents with the schema above in the Firebase Console or a trusted import before expecting exams to appear.

## Ruben chat function

Install the backend dependencies with `npm install --prefix functions`, then set the Gemini API key as a Firebase Functions secret:

```sh
firebase functions:secrets:set GEMINI_API_KEY
```

The function runs in `us-central1`. The client builds its URL from the Firebase project ID; set `VITE_RUBEN_FUNCTION_URL` in `.env.local` only when overriding that URL, such as when using the Functions emulator. Ruben verifies Firebase ID tokens before reading or writing user data. Conversation metadata is stored in `conversations/{conversationId}` and the transcript in its `messages` subcollection; messages are written by the trusted function, not the client. `ruben` also binds the Calendar and provider secrets described below, so deploy it after those are configured.

## Google Calendar

Enable the **Google Calendar API** in Google Cloud Console and create an OAuth client with application type **Web application**. Add this exact authorized redirect URI, replacing `PROJECT_ID`:

```text
https://us-central1-PROJECT_ID.cloudfunctions.net/googleCalendarOAuthCallback
```

Store the OAuth client credentials as Firebase secrets; do not add them to Vite configuration. The `ruben`, `googleCalendar`, and callback functions bind these secrets:

```sh
firebase functions:secrets:set GOOGLE_CLIENT_ID
firebase functions:secrets:set GOOGLE_CLIENT_SECRET
```

At deploy time, set the `RUBEN_WEB_APP_URL` Functions parameter to the app's HTTPS origin (for example, `https://PROJECT_ID.web.app`). Google Calendar refresh tokens are stored only in the server-only `integrations/{uid}` document. Calendar events are fetched by the authenticated function and shown in Home and Planner; adding an event from Chat creates a pending action and does not write to Google Calendar until the user confirms it in the chat. Set `VITE_GOOGLE_CALENDAR_FUNCTION_URL` only to override the deployed endpoint when using the Functions emulator.

## Scheduled briefings and push notifications

The morning briefing and evening review functions check user routines once per minute and create at most one briefing per user, routine, and local date. Defaults are **08:00** and **20:00** in `Africa/Johannesburg`; both times and the IANA timezone can be changed in Settings. Briefings use the user's tasks, local and Google Calendar events, upcoming exams, and the highest-ranked feed items. They are saved to `briefings` and also appear in Home and the in-app Notification Center. Browser push is sent only when enabled.

In Firebase Console, enable **Firebase Cloud Messaging** and create a Web Push certificate under **Project settings → Cloud Messaging → Web configuration**. Copy its public key into `VITE_FIREBASE_VAPID_KEY` in `.env.local`; also set `VITE_FIREBASE_MESSAGING_SENDER_ID` from the web app configuration. These are public client values, not secrets. Serve the app over HTTPS (localhost is supported for development); `public/firebase-messaging-sw.js` must remain at the site root.

The browser permission prompt appears only when the user turns on **Browser notifications** in Settings. The authenticated token endpoint stores device tokens in a server-only collection; disabling the setting clears them. Routine preferences are stored on the owner’s `users/{uid}` profile. Deploy the Functions and updated rules after setting all required secrets:

```sh
firebase deploy --only functions,firestore
```

For Functions Emulator use, set `VITE_NOTIFICATION_FUNCTION_URL` in `.env.local` to the emulator's `notificationTokens` URL.

Scheduled Functions require the Firebase Blaze plan so Cloud Scheduler can run.

## Feed, Media, Spotify, and web tools

The Feed and Media pages use live provider data. Set these server-side credentials before deploying `ruben`, `liveData`, or `spotify`; do not add them to `.env.local`:

```sh
firebase functions:secrets:set FOOTBALL_DATA_API_KEY
firebase functions:secrets:set YOUTUBE_API_KEY
firebase functions:secrets:set SPOTIFY_CLIENT_ID
firebase functions:secrets:set SPOTIFY_CLIENT_SECRET
```

Enable the YouTube Data API v3 in Google Cloud Console and use an API key restricted to that API. Create a football-data.org account and use its API token. AniList release data uses its public GraphQL API and needs no credential.

For Spotify, create an app in the Spotify Developer Dashboard and add this exact redirect URI, replacing `PROJECT_ID`:

```text
https://us-central1-PROJECT_ID.cloudfunctions.net/spotifyOAuthCallback
```

For the Functions Emulator, also register `http://127.0.0.1:5001/PROJECT_ID/us-central1/spotifyOAuthCallback`. Spotify requires HTTPS except for explicit loopback IP addresses; `localhost` is not accepted.

Set the `RUBEN_WEB_APP_URL` Functions parameter to the app's HTTPS origin. Spotify refresh tokens are stored only in the server-only `integrations/{uid}` document. Ruben requests playback read/control scopes; playback control requires an active Spotify Premium account and device. Disconnecting removes Ruben's stored refresh token.

The authenticated `liveData` endpoint reports whether server credentials are configured and returns partial provider failures instead of substituting mock content. Football, AniList, YouTube, web-search results, and page summaries are cached in server-managed `feedItems` records for five minutes; Firestore rules deny clients access to those cache records. `search_web` uses Gemini Google Search grounding with `GEMINI_API_KEY`. `summarize_page` fetches only public HTTPS pages, validates DNS and redirects, and enforces response-size and timeout limits.

The browser uses the Firebase project-derived function URLs by default. Optional emulator overrides are `VITE_LIVE_DATA_FUNCTION_URL` and `VITE_SPOTIFY_FUNCTION_URL` in `.env.local`. After setting the secrets and URL parameter, deploy the updated Functions and Firestore rules:

```sh
firebase deploy --only functions,firestore
```

## Sign-in and local behavior

Google sign-in creates or updates the signed-in user's `users/{uid}` profile. All app routes except `/login` require authentication. The UI shows Firebase configuration, permission, and read/write errors instead of substituting mock task or exam records.

## Installable app and offline plan

The web manifest and SVG install icons are in `public/`. The Firebase messaging worker also precaches the application entry, the saved-plan route, and their static dependencies during production builds; keep `public/firebase-messaging-sw.js` at the site root so push notifications and offline support share the same registration. The app caches the current user's tasks and exam timetable in per-user browser storage and opens a read-only saved-plan view when the browser reports that it is offline.

The orb uses WebGL only when motion is allowed and the browser has WebGL support. Browsers do not expose a consistent operating-system battery-saver flag, so Ruben also respects the Save-Data signal and a low, discharging battery; otherwise it keeps the original CSS/SVG orb.

## Production Hosting and deployment

The configured Firebase project alias is `ruben-app-48493`. Confirm the target before deployment with `firebase use`; the Hosting site must be enabled for that project. `firebase.json` serves the production Vite build from `dist`, rewrites client routes to `index.html`, avoids caching the app shell/manifest/service worker, and gives fingerprinted assets long-lived immutable caching.

Before deploying:

1. Install the Functions dependencies with `npm install --prefix functions`.
2. Sign in with `firebase login` and confirm `firebase use` selects `ruben-app-48493`.
3. Configure the seven server-side secrets below. Run each command in a trusted terminal; Firebase CLI prompts for the value. Never put these values in `.env.local`, a shell argument, or source control.

   ```sh
   firebase functions:secrets:set GEMINI_API_KEY
   firebase functions:secrets:set GOOGLE_CLIENT_ID
   firebase functions:secrets:set GOOGLE_CLIENT_SECRET
   firebase functions:secrets:set FOOTBALL_DATA_API_KEY
   firebase functions:secrets:set YOUTUBE_API_KEY
   firebase functions:secrets:set SPOTIFY_CLIENT_ID
   firebase functions:secrets:set SPOTIFY_CLIENT_SECRET
   ```

4. Ensure `.env.local` has the public Firebase web configuration and `VITE_FIREBASE_VAPID_KEY`. The VAPID key is a public client setting, not a Functions secret; obtain it from Firebase Console → Project settings → Cloud Messaging → Web Push certificates.
5. Set the non-secret `RUBEN_WEB_APP_URL` Functions parameter to the deployed HTTPS origin (the default Firebase Hosting origin is `https://ruben-app-48493.web.app`, unless a custom domain is used). The Functions CLI prompts for this parameter on first deploy if it is not already configured.
6. Enable Google Calendar API, YouTube Data API v3, Firebase Cloud Messaging, Cloud Scheduler, and billing as required. Add `https://ruben-app-48493.web.app` (or the chosen custom domain) to Firebase Authentication authorized domains and use that same origin for `RUBEN_WEB_APP_URL`. Register the Google and Spotify OAuth callback URLs shown in their sections above.
7. Build and deploy Hosting, Functions, Firestore rules, and indexes:

   ```sh
   npm run build
   firebase deploy --project ruben-app-48493
   ```

The repository is configured to default to `ruben-app-48493`, but the explicit project flag prevents an accidental deployment to another project. Cloud Functions scheduled triggers require the Blaze plan. Check the Firebase Console for the final deployed URLs and any missing API enablement or secret prompts.

## Production verification checklist

- **Hosting/PWA:** Open the HTTPS Hosting URL, refresh `/planner` and `/offline` directly, verify the manifest and both icons load, and confirm the root `firebase-messaging-sw.js` registers. Install the app, load Planner while online once, then switch the browser offline and confirm the signed-in user sees the saved tasks/timetable and `OFFLINE` pill.
- **Authentication:** Sign in and out with Google on the production domain. Confirm it is an authorized domain, the user profile is created, and an expired or missing ID token is rejected by Ruben's HTTPS functions.
- **Firestore rules:** Using two ordinary signed-in accounts (not the Firebase Console/Admin SDK), verify each can only read/write their own tasks, events, exams, briefings, and notifications. Verify clients cannot access `integrations`, notification tokens, or provider-cache documents. Check the deployed rules and indexes in the Firebase Console.
- **Functions/secrets:** Check the deployed `ruben`, `googleCalendar`, `googleCalendarOAuthCallback`, `liveData`, `spotify`, `spotifyOAuthCallback`, and `notificationTokens` endpoints. Confirm all seven secret names are available to the functions that bind them, Ruben streams a response, and unconfigured optional providers report honest status.
- **Calendar/Spotify OAuth:** Connect and disconnect each integration; verify the configured OAuth redirect URI matches the deployed callback exactly and refresh tokens remain server-side.
- **Scheduled briefings:** Confirm `morningBriefing` and `eveningReview` appear in Functions and Cloud Scheduler in `us-central1`, use the expected `Africa/Johannesburg` schedule, and produce one briefing for a test routine. Inspect function logs for errors; avoid repeatedly creating test routines or invoking schedules in production.
- **Push notifications:** On HTTPS, enable Browser notifications in Settings and grant permission only when prompted. Verify the device token is registered server-side, trigger one test briefing, confirm the notification opens Ruben, then disable notifications and verify the token is cleared.
