# FlowerRoot web app

This React, TypeScript and Vite app includes the playground, documentation, Why FlowerRoot page and signed-in workspace. The Python API lives in the repository root.

From the repository root, use Node.js 24 and Bun to install the locked dependencies and start Vite.

```sh
cd frontend
bun install --frozen-lockfile
npm run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:3000. Run `npm run lint` for TypeScript checks and `npm run build` to produce `dist/`.

## Which services receive requests?

By default the app uses the hosted FlowerRoot API and Supabase Auth. Signed-in workspace changes affect real account data. The public playground calls the hosted demo API and keeps its activity in the browser. Use synthetic test data.

To point the workspace at your own services, copy `.env.example` to `.env.local`, uncomment and set the three variables, then restart Vite. Allow the local origin in your API and configure Supabase redirect URLs as needed. The playground has a separate API address in `src/services/flowerRootApi.ts`.

Vite exposes VITE_ values to browsers. Keep agent keys, database credentials, Gemini keys and Supabase secret keys on the server.

This directory is a snapshot of the Google AI Studio project. Changes here do not automatically update the hosted AI Studio app.
