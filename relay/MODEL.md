# Groq Structured Output Model

- Selected model: `openai/gpt-oss-120b`
- Alternative supported model: `openai/gpt-oss-20b`
- Docs URL: https://console.groq.com/docs/structured-outputs
- Requirement: both models are listed as supporting `response_format` with `type: "json_schema"` and `strict: true` (token-level constrained decoding). Every object sets `additionalProperties: false` and lists all properties in `required`.
