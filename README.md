# Funky Donald Demo

[Play the game](https://funkydonald.rolfjensen.chatgpt.site)

## Run locally

Serve the included build with `python3 -m http.server 8000 --directory dist` and open http://localhost:8000.

## Development

With Node.js 20+ and npm installed, run

```sh
npm ci
npm run build
npm start
```

Edit the Three.js game in `src/` and run `npm run build` after changes to regenerate `dist/app.js`. The HTML, styling, soundtrack controller, and game assets live directly in `dist/`. Serve that directory as the web root. Third-party notices are in `licenses/`.

## Controls

Click or tap START to enable audio. Use WASD to move, Shift to sprint, the mouse to look around, and Space to jump. J toggles the skeleton view. On mobile, rotate to landscape and use the left stick to move, the right stick to look, and the center bar to jump.
