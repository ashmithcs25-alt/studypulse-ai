# StudyPulse AI

StudyPulse AI is a browser-based revision workspace for college and engineering students. It ships with six engineering notes, a searchable library, AI-assisted revision sheets, five-question quizzes, and a seven-day planner.

## Run locally

Requires Node.js 20.9 or later and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To verify or run the production build:

```bash
npm run build
npm start
```

## Gemini setup

The application works in **Demo Mode** by default. To enable **AI Live**, copy `.env.example` to `.env.local`, set `GEMINI_API_KEY`, and restart the server. Optionally set `GEMINI_MODEL` to a supported model with structured JSON output. Configure the same variables in your hosting provider’s environment settings for deployments. The key is sent only from server-side route handlers to Google.

Live summaries and quizzes send the submitted note text to Gemini. The planner sends topic metadata and the scheduled sessions. The server validates responses and uses the built-in generators if the key is missing, the model responds with invalid data, or the request fails. The interface displays the source on each generated result.

## Study workflow

- **Overview** shows revision status, recently updated material, upcoming exams, and a shortcut to generate a plan.
- **My Notes** supports search, filtering by subject, difficulty, and status, and sorting by recent activity, exam date, or title.
- **New note** accepts pasted notes or imported TXT and Markdown files. For a PDF, paste the relevant extracted text into the note editor.
- **Note detail** provides editing, deletion with confirmation, status updates, a saved summary, and an interactive quiz with immediate grading.
- **Revision planner** prioritizes upcoming exams and difficult or unfinished notes. Generate a new plan after editing note metadata or when the schedule becomes outdated.

## API

| Method | Route | Behavior |
| --- | --- | --- |
| GET | `/api/notes` | List notes, optionally filtered by `subject`, `status`, and `search` |
| POST | `/api/notes` | Create a validated note |
| GET | `/api/notes/[id]` | Read a note |
| PUT | `/api/notes/[id]` | Update note fields or its saved summary |
| DELETE | `/api/notes/[id]` | Delete a note |
| POST | `/api/ai/summarize` | Generate a revision sheet |
| POST | `/api/ai/quiz` | Generate exactly five multiple-choice questions |
| POST | `/api/ai/plan` | Generate a prioritized seven-day revision schedule |

## Storage and deployment

The app uses browser localStorage as the durable copy for that browser and synchronizes CRUD operations with an isolated in-memory API workspace. API clients can retain the workspace cookie between requests. The design works on serverless hosts without an external database. Server memory can be evicted or reset between invocations, and browser data is tied to the browser profile and origin. There is no cross-device sync, sign-in, or shared account storage. If you expose Gemini-backed routes publicly, configure deployment-level request and spend limits. The app includes a per-process burst guard and bounded request bodies.
