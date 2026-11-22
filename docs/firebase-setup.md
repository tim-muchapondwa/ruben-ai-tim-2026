# Firebase setup

## Web app configuration

Copy `.env.example` to `.env.local` and fill in the Firebase Web App config from Firebase Console → Project settings → Your apps. The client config is public Firebase configuration, not an admin credential. Do not put service-account keys or other secrets in Vite environment variables.

Required values are `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`. Storage bucket and messaging sender ID are optional for the current client.

In Firebase Console:

1. Enable **Authentication → Sign-in method → Google**.
2. Add the development and production hostnames to **Authentication → Settings → Authorized domains**.
3. Create a **Firestore Database** in the project.
4. Deploy `firestore.rules` with `firebase deploy --only firestore:rules` after selecting the correct Firebase project.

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
| `feedItems` | Own documents | `userId` and feed data |
| `learning` | Own documents | `userId` and learning data |
| `conversations` | Own documents | `userId` and conversation data |
| `integrations` | No client access | Manage only from trusted server code |

Tasks can be added, completed, and deleted in Planner; changes sync live from Firestore. Planner calendar events are also listened to in real time; moving, accepting a suggested study block, or deleting an event persists to the user's `events` collection. Deleted mock schedule items are retained as owner-scoped tombstones so they do not reappear after reload. The Planner also listens to `examTimetable` and shows only exams whose `date` falls in the displayed week. Add exam documents with the schema above in the Firebase Console or a trusted import before expecting exams to appear.

## Sign-in and local behavior

Google sign-in creates or updates the signed-in user's `users/{uid}` profile. All app routes except `/login` require authentication. The UI shows Firebase configuration, permission, and read/write errors instead of substituting mock task or exam records.
