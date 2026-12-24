# ShariahOS

Prototype deal check for Shariah officers in banks. It reads a Murabaha document, checks the facts against documented rules, and helps the officer return, refer or file it. Draft readiness check. Not a Shariah ruling.

- Rules and sources: `docs/SOURCES.md`, `docs/rulepack-v2.json`
- Spec: `docs/SPEC.md`. Demo: `docs/DEMO-SCRIPT.md`

## Change a rule
Edit `docs/rulepack-v2.json` and `engine/engine.js`, then run:

```
node engine/build-rulepack.js
node relay/build-schema.js
```

## Test
```
npm run build
for t in engine/*.test.js tests/*.test.js; do node $t; done
python tests/browser/run_all.py
```

## Deploy
```
npm run build
npx wrangler pages deploy dist --project-name shariah --branch main
```

`docs/rulepack-v1.json` and `demo.html` are kept for history. Neither is used or published.
