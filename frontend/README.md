# FlowerRoot web app

Use this directory for the React frontend. The repository root contains the Python API. The older web/ snapshot is retained for reference.

## Local development

Use Node 22.17 or later in the Node 22 line and npm. From the repository root run

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:3000. Run npm run lint and npm run build before pushing. Use a feature branch and review the preview before merging to main.

The public Playground and signed-in workspace default to the hosted Render API. The workspace uses Supabase Auth and writes real account changes. Use synthetic examples. Playground history stays separate from saved agent decisions.

To use your own services copy .env.example to .env.local, uncomment the settings and restart Vite. Set VITE_FLOWERROOT_API_URL without a trailing slash. Only use a Supabase publishable key in the browser. Keep agent, Gemini, database and service credentials on the server.

## Vercel migration

Select frontend as the project root and Vite as the framework. Build with npm run build and serve dist. vercel.json handles direct links.

Before directing users to the new site, add the exact deployed origin to FLOWERROOT_ALLOWED_ORIGINS on Render alongside the existing origin. Allow the new /dashboard callback in Supabase Auth. Check signup, recovery, sign-in, agent switching, saved events, Playground and direct navigation. Update the canonical site URL and repository links after verification. Keep the previous site available for rollback.
