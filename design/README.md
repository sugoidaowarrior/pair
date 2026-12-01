# PAIR UI Prototype

Warm paper. Serif display. One cobalt accent. Thin rules. Square corners.

Open `PAIR_UI_Prototype.html` in a browser. Use the grid icon in the nav to switch screens.

## Screens

- Explore: the landing, the loop, and the empty floor.
- Builds: 0 live builds and 1 demo build.
- Project: Helio, a demo build with a stock pair, agent scores, milestones, and a room.
- Room: the investor room with the pinned milestone, posts, and a composer.
- Dashboard: the founder view with tranches, actions, the pair, questions, and the cap table.
- Sign in: Google, X, or wallet entry.
- Design: tokens, type, components, and system rules.

## The build question

There are no live builds yet. The Builds page says 0 live builds. Helio is labeled Demo build / not live everywhere it appears. The stat strip shows 0 live builds and 1 demo build. Nothing fakes a live raise.

## Copy rule

All rendered copy is dash free. There are no hyphens or dashes in user facing text.

## Notes

This is a static prototype. The demo raise is simulated. No funds move. The stock pair is a market, not a claim on the stock. The demo pricing uses the live stock feed from Base mainnet.

## Build

The source parts are `part_head.html`, `part_explore.html`, `part_project.html`, `part_room.html`, `part_dash.html`, and `part_end.html`.

    cat part_head.html part_explore.html part_project.html part_room.html part_dash.html part_end.html > PAIR_UI_Prototype.html

The old dark draft is in `legacy_dark/`. The screen images are in `screens/`.
