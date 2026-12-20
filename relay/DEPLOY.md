# Deploying the relay on Cloudflare Pages

1. Sign in to Cloudflare Pages and connect the GitHub repository `sk-021/shariah`.
2. Production branch: `main`.
3. Build command: leave blank (no build step).
4. Build output directory: `/` (repo root).
5. The `functions/extract.js` file is automatically deployed as `POST /extract`.
6. Under Settings > Environment variables, add encrypted secrets:
   - `GROQ_API_KEY`: your Groq API key.
   - `GROQ_MODEL`: `openai/gpt-oss-120b` (see `relay/MODEL.md`).
   - Do not set `RELAY_MODE=dummy` in production (omit it or set `live`).
7. Trigger Deploy. Verify `POST /extract` with a synthetic text payload.
8. Never commit API keys or `.dev.vars` to the repository.
