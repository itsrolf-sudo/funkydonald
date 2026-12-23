# Funky Donald — The Art of the Steal

[Play the game](https://funkydonald.rolfjensen.chatgpt.site)

A third-person political satire built with Three.js. The broadcast, schemes, deals and consequences are fictional. All money and cryptocurrency are in-game counters.

## First deposit

Walk out of the Oval Office and follow the gold star through the south doors. Pick up five coins, then follow the marker to Mar-a-Lago. Use the action prompt at the vault door, then use it again underground to make the deposit. Press it once more to return upstairs.

The vault saves your secured balance, unlocked chapter, permanent upgrades and claimed rewards in this browser. An unfinished objective starts over on reload. Cash and cryptocurrency in your pockets are at risk until deposited. Play in the same browser with site storage enabled to continue a campaign.

## Controls

Click or tap START to enable audio. You can skip the opening with Space, Enter or the on-screen button.

| Desktop | Action |
| --- | --- |
| WASD or arrows | Move |
| Mouse or drag | Look around |
| Shift | Sprint |
| Space | Jump. A second jump unlocks at $1 million. |
| E | Interact, sign, putt or deposit |
| M | Open the map and pin a destination |
| C | Review the current mission |
| Q / F | Choose a power / use the equipped power |
| J | Toggle the skeleton view |

On phones and tablets, rotate to landscape. Move with the left stick, push to its edge to sprint, turn with the right stick and tap the center bar to jump. Tap the action prompt or the equipped power to use it. The map opens the other campaign menus too.

## Campaign

1. **The Veto** sends you from Washington to the resort with your first haul.
2. **The Meme Coin President** starts at the Oval Office desk. Get six crypto coins to the vault before the market collapses.
3. **Dinner With the President** has eleven bundles of 27 invitations. Collect all 297, set the ballroom and negotiate a VIP deal. The room uses representative groups of guests.
4. **The Government Rate** alternates four stays between the resort suite and the Palm Beach hotel.
5. **The Art of the Tariff** opens a seven-stop cargo course after you sign Liberation Day.
6. **Dubai or Not Dubai** takes you up five platforms to collect the letters of the brand.
7. **A Very Productive Weekend** has 18 timed putts. Press the action button to line up, then press again in the green band.
8. **The Final Audit** starts at the Capitol. Retrieve both seals, jump the damaged span and take the bailout to the vault. The final contract settles the remaining balance up to $1 trillion.

The world compresses the locations into one traversable landscape. Follow the yellow marker around buildings or use the map to choose a side trip. Check the Vault tab for upgrades and visit the desk for executive orders. Standing in a safe house restores health and pauses scrutiny.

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

## Checks

After installing dependencies, run these headless checks.

```sh
node tools/check-campaign.mjs
node tools/check-river.mjs
```

The campaign test exercises chapter transitions, timers, physical deposit requirements, routes, platform heights, the broken bridge, persistence and replay. It steps directly between mission locations. Browser rendering and device frame rates require a separate playtest.
