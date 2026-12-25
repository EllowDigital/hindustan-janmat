# Netlify deployment

The site is a server-rendered TanStack Start app. Nitro's official `netlify` preset (set in `vite.config.ts`) produces both parts of the deployment:

- `dist/` — browser files (`assets/`, `favicon.ico`, `robots.txt`, `_headers`, `_redirects`), published by Netlify's CDN.
- `.netlify/functions-internal/server/` — one Netlify Function (path `/*`, static files preferred) that serves page rendering, server functions and every nested or refreshed URL. No SPA redirect file is needed.

Builds run inside Lovable ignore the preset and target Lovable hosting instead; that is expected and does not affect Netlify.

## Netlify site settings

### Connect and configure the site

1. Push this project to a GitHub, GitLab or Bitbucket repository.
2. In Netlify, choose **Add new site → Import an existing project**, select the Git provider and repository, then authorize Netlify if asked.
3. In the build settings, leave **Base directory** blank (this uses the repository root), set **Build command** to `npm run build` and **Publish directory** to `dist`, and leave **Functions directory** and **Package directory** blank. These values are already in `netlify.toml`, so Netlify normally detects them automatically; if the setup form shows different values, use the ones above. Do not set the functions directory to `dist` or `.netlify/functions-internal`.
4. Before the first deploy, open **Site configuration → Environment variables** and add the variables the app needs (see below). Use the same names as shown; do not add `VITE_` to server-only secrets.
5. Choose **Deploy site**. For later updates, push or merge to the connected production branch; Netlify will run `npm run build` and publish `dist/` on each deploy.
6. Open the deploy's **Deploy log** if it fails. A successful build should contain both `dist/` and `.netlify/functions-internal/server/`; test the site's home page and refresh a nested route such as `/admin/login` directly.

No manual redirect or serverless-function configuration is needed: the Nitro Netlify preset creates the function and routing configuration as part of the build.

| Setting             | Value                                                               |
| ------------------- | ------------------------------------------------------------------- |
| Runtime             | Not set (auto-detected; Node 22 from `netlify.toml`)                |
| Base directory      | Leave empty (repository root)                                       |
| Package directory   | Leave empty                                                         |
| Build command       | `npm run build`                                                     |
| Publish directory   | `dist`                                                              |
| Functions directory | Leave empty (the build writes `.netlify/functions-internal` itself) |

`netlify.toml` already carries the build command, publish directory and Node version.

## Environment variables (Site configuration → Environment variables)

Browser configuration uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. `VITE_SUPABASE_PROJECT_ID` is platform metadata and is not read directly by application code. These values are public Supabase project configuration, not credentials.

Server-side Supabase reads use `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; privileged CMS operations additionally require `SERVICE_ROLE_KEY`. Keep all three out of browser-prefixed variables. Cloudinary operations use `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. `FIRST_ADMIN_EMAIL` is needed only for first-admin bootstrap, and `LOVABLE_API_KEY` is needed for AI SEO suggestions.

`JWT_SECRET` and `DATABASE_URL` are optional and currently unused: authentication remains Supabase-managed, and database access goes through Supabase APIs. Do not configure them unless a future server feature explicitly needs them. The application uses the server publishable-key setting for anonymous server-side Supabase reads.

Secret scanning stays on. `SECRETS_SCAN_OMIT_KEYS` in `netlify.toml` lists only public Supabase configuration values. Service-role keys, JWT secrets, database passwords and Cloudinary API secrets must never use a `VITE_` prefix or appear in browser assets. The Netlify publish directory remains `dist/`.

## After the first deploy

Add `https://<your-site>/admin/reset-password` to the allowed redirect addresses in Supabase Auth, so invitation and password emails open the Netlify site.

## Verification record

Checked from a copy built without the Lovable environment: `npm ci` and `npm run build` succeed; `dist/` and the function are generated; the function returns the homepage, contact and sign-in pages, redirects section/search URLs to their paged form and returns 404 pages for unknown addresses; no service-role, Cloudinary or gateway key value appears in `dist/` or the function files. A live Netlify deploy, signed-in CMS use and uploads on Netlify were not tested.
