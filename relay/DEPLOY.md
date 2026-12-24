# Deploying the site and relay on Cloudflare Pages

## Create the Pages project

1. In Cloudflare, open **Workers & Pages** and choose **Create application** > **Pages** > **Connect to Git**.
2. Authorize GitHub if prompted, then select the `sk-021/shariah` repository.
3. Set the production branch to `main`.
4. Set the build command to `npm run build`.
5. Set the build output directory to `dist`.
6. Save and deploy. The build copies only `index.html`, `review.html`, `commodity.html`, `404.html`, `_headers`, `_redirects`, `engine/`, `reader/`, and `vendor/` into `dist/`. `_headers` sets the content security policy. It does not publish `docs/`, `tests/`, or `relay/` as site files. Cloudflare Pages Functions are discovered from the repository's top-level `functions/` directory; `functions/extract.js` handles `POST /extract`.

## Configure environment variables

In the Pages project's **Settings** > **Variables and Secrets**, add these names for both Production and Preview as appropriate:

- `GEMINI_API_KEY` (asked first)
- `GEMINI_MODEL` (default `gemini-3.5-flash-lite`)
- `AI_PROVIDER` (`groq` asks Groq first)
- `GROQ_API_KEY` (backup)
- `GROQ_MODEL`
- `RELAY_MODE`
- `GROQ_BASE_URL`
- `ALLOWED_ORIGINS`
- `UPSTREAM_TIMEOUT_MS`

`GEMINI_API_KEY` and `GROQ_API_KEY` are secrets. The function supports the optional `ALLOWED_ORIGINS` origin allowlist. When set, it accepts requests only when the request's `Origin` matches an entry. When not set, a request that names an `Origin` must come from the same site. Do not commit credentials or `.dev.vars` to the repository.

After changing variables, redeploy the project so the new deployment receives them.

## Verify the deployment

Replace `<project>` with the Pages project hostname. This synthetic payload checks that the function is reachable and returns a JSON response:

```sh
curl -i -X POST 'https://<project>.pages.dev/extract' \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://<project>.pages.dev' \
  --data '{"text":"The bank purchased the goods from the supplier and took possession before selling them to the customer."}'
```

With `ALLOWED_ORIGINS` configured, use the deployed site's exact origin in the `Origin` header and include it in the allowlist. A successful request returns HTTP 200 and JSON containing `mode` and `facts`. The text is processed by the configured AI service when live mode is enabled, so test only with synthetic or appropriately redacted documents.
