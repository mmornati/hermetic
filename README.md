<p align="center"><a href="https://hermetic.mornati.net/"><img src="assets/banner.jpg" alt="Hermetic: 3D escape rooms that run in a browser tab" width="100%"></a></p>

<p align="center">
  <a href="https://github.com/mmornati/hermetic/actions/workflows/ci.yml"><img src="https://github.com/mmornati/hermetic/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-ff6a4d" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/three.js-r170-0b2f35" alt="three.js r170">
  <img src="https://img.shields.io/badge/build_step-none-1c8a74" alt="No build step">
</p>

<h3 align="center"><a href="https://hermetic.mornati.net/episodes/01-undersong/">▶ Play episode 1</a> &nbsp;·&nbsp; <a href="README.fr.md">Lire en français</a></h3>

Hermetic is a series of escape rooms you play in a browser tab: one sealed room per episode, on desktop or phone, with nothing to install. The games are written with Claude, as an experiment in how close a web page can get to a real escape room.

## Episode 1: Undersong

<img src="assets/loop.webp" alt="The flooded station, with water spraying from a broken pipe" width="100%">

> 6,200 metres down. The power is out, the room is taking on water, and something is singing outside. The onboard intelligence offers to help.

Four puzzles, solo or [as a pair](https://hermetic.mornati.net/episodes/01-undersong/duo.html), in **English and French**. As a pair, one player is in the station and the other on the ship above, each with half of the clues.

| | |
|---|---|
| ![Fuse panel and electronics rack](assets/left.jpg) | ![Workbench and airlock](assets/bench.jpg) |
| ![Valves, oxygen tanks and a leaking pipe](assets/right.jpg) | ![Reading a document while turning the valves](assets/ui.jpg) |

**Controls.** Drag to look around, click or tap to act. On a keyboard: arrows to look, `1` to `4` to walk to a station, `Esc` to step back, `S` for the documents.

## What is under the hood

- **A real mirror for the water**, with ripples and foam where the leaks land, plus caustics on every surface.
- **Textures from code.** Paint, rust, rivets and tread plate come from [`tools/textures.py`](tools/textures.py). No downloaded art or sound: the audio is synthesised too.
- **Adaptive quality.** When frames get slow, the game lowers resolution, then reflections, then shadows.
- **Rules kept apart from the scene.** Whether a puzzle is solved is decided in one small file with no 3D in it, so tests can prove each solution exists and is unique.
- **One text file per language.** The game follows the browser's language and can switch mid-game, down to the labels on the machines. Adding a language [takes two files and one line](docs/new-episode.md#ajouter-une-langue), and tests check that a translation keeps every puzzle solvable.
- **An AI you can talk to, with your own key.** Optional. NEREUS answers through Anthropic, OpenAI or any compatible API that accepts browser calls. The key stays in a separate worker's memory and goes only to the provider. It can be kept on the device, encrypted with a passkey or a passphrase. The code still judges the puzzles.
- **Two players through a tiny relay.** It pairs two browsers and remembers the last state, so a player can reload and carry on. It runs on Cloudflare for the site and on Node locally, and knows nothing about the puzzles. See [`server/`](server/README.md).
- **No build step.** Plain ES modules, with three.js and the fonts in the repo.
- **Nothing from elsewhere.** The page only talks to its own site (plus the relay, for two players), and a strict content security policy enforces it.

## Run it

```bash
git clone https://github.com/mmornati/hermetic && cd hermetic
npm start          # http://localhost:8080
```

Playing needs only Node. For the checks, run `npm ci` first:

```bash
npm run lint
npm test                                 # puzzle rules and translations
npx playwright install chromium          # once
npm run play                             # plays the whole game, screenshots in shots/
npm run play:duo                         # the same with two players
```

CI runs them all on every push and pull request. When they pass on `main`, the site is deployed to GitHub Pages.

## Layout

```
engine/                 shared by every episode: rendering, player, interface, sound
episodes/01-undersong/
  rules.js              puzzles and solutions (spoilers!)
  lang/                 every line of text, one file per language
  room.js stations.js water.js abyss.js lights.js materials.js
  puzzles.js main.js    what happens when you touch things, and the animation
  duo/                  the two-player version: the ship's cabin and each role's text
server/                 the relay between two players
tools/                  texture generator, local server
tests/                  rules, and a full playthrough in a real browser
```

To start an episode, see [docs/new-episode.md](docs/new-episode.md).

## Next

- [ ] Episode 2

## License

[MIT](LICENSE)
