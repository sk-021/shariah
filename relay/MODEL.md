# AI services

| Order | Service | Model | Notes |
|---|---|---|---|
| 1 | Google Gemini, free tier | `gemini-3.5-flash-lite` | Testing only. Google may use the text to improve its products |
| 2 | Groq, free plan | `openai/gpt-oss-120b` | Backup when Gemini fails. 8,000 tokens per request, so short files only |

- Both use the OpenAI chat format with `relay/schema.json`. If Gemini refuses the form, the relay asks once more in plain JSON mode.
- `AI_PROVIDER=groq` puts Groq first.
- To add a service with the same format, add one entry to `listProviders` in `functions/extract.js`.
- Docs: https://ai.google.dev/gemini-api/docs/openai and https://console.groq.com/docs/structured-outputs
