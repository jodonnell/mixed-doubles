# Commands

```
npm run dev -> http://localhost:5173/
npm run dev:mac -> the same, for your own devices on Tailscale
npm run check -> lint, types, formatting, unused code and unit tests
npm run test
npm run test:changed
npm run test:e2e -> the built game in a browser (first: npx playwright install chromium)
npm run prettier
npm run electron -> the last build in a window
npm run package -> installers, in release/
```

Whatever is pushed to `main` goes to the live site by itself, once its tests pass at GitHub:
https://jodonnell.github.io/mixed-doubles/
