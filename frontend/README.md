# FlowerRoot web app

The React frontend uses Vite and Supabase Auth. Run these commands from the repository root with Node 22.17 or later in the Node 22 line.

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open [the local site](http://127.0.0.1:3000). By default the browser contacts hosted services. Changes to signed-in agents and keys affect the connected account. Use test data.

## Connect a development API

Copy [.env.example](.env.example) to `.env.local` in this directory. Uncomment and set all three values before starting Vite.

- `VITE_FLOWERROOT_API_URL` points to the API without a trailing slash, for example `http://127.0.0.1:8765`.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` must match the API's project.

Vite exposes these values to browsers. Keep database, agent, service-role and Gemini credentials out of the frontend. Restart the dev server after edits. See the [account setup](../docs/account-integration.md) for allowed origins and Auth redirects.

## Verify and deploy

Run `npm run lint` for TypeScript checks and `npm run build` for the production bundle. Vercel uses `frontend/` as the root, Vite as the framework and `dist/` as the output directory. [vercel.json](vercel.json) handles direct navigation.

For a new domain, update the backend origin list and Supabase callback before testing direct links, confirmation, recovery, sign-in, agent switching and saved activity.
