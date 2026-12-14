# DAS Legacy Combat UI (2014)

Release 0.45.0 adapts [Darshyne's Combat UI](https://github.com/Darshyne/darsh-dnd-ui) for [DAS Legacy Core](https://github.com/Janner3D/dnd5e-combat) 0.304.0. See the [2014 notes and checks](docs/legacy-2014.md).

For Foundry VTT 14 and dnd5e 6.x, this module provides

- the bottom **Bar**: tabbed actions, a drag-and-drop layout saved per actor, a level drawer for upcastable
  spells, weapon sets, a d20 panel, and an end-turn button with a movement ring;
- the **Party**: a column of character portraits on the side of the screen;
- the **Strip**: the turn order across the top of the screen, during combat.

It replaces BG3 Inspired HUD, Party HUD and Carousel Combat Tracker (declared as conflicts). It **requires the
[`dnd5e-combat`](https://github.com/Janner3D/dnd5e-combat) engine**, whose UI API it reads (`api.ui`: turn
budget, movement, reasons why an action is greyed out, multiattack, light) without recomputing anything itself.
No code or image from the replaced modules or from the game is reused.

### Colours

Every colour of the interface can be changed: **Configure Settings → DAS Legacy Combat UI → Interface colours**. Pick a
built-in theme — **BG3** (default), **Gothic Mist** (plum and magenta), **Parchment** (light) and **Shadow Parchment**
(dark) — or adjust each colour and its opacity while watching the interface change, then save it under a name.
Themes can be **exported** to a JSON file and **imported** on another world or computer. Each user picks their own
theme, or follows the **table theme** chosen by the GM (who can share their own themes with the table).

## Installation

1. Back up the world and any existing package. The forks retain the original module IDs, so install only one edition of each.
2. Install [Legacy Core](https://github.com/Janner3D/dnd5e-combat/releases/latest/download/module.json). Select dnd5e Legacy rules and disable Midi-QOL.
3. In Foundry Setup, open Add-on Modules, select Install Module and paste the [Combat UI manifest](https://github.com/Janner3D/darsh-dnd-ui/releases/latest/download/module.json).

```
https://github.com/Janner3D/darsh-dnd-ui/releases/latest/download/module.json
```

4. Enable both Legacy modules in your world. For a manual install, extract the release module.zip into an empty `Data/modules/darsh-dnd-ui` directory while Foundry is stopped.

For tests, run `npm ci` and `npm test`. Set DAS_CORE to the matching Core checkout and DND5E_CSS to the installed system stylesheet for complete integration checks.

## Translations

The module ships in English, French, Brazilian Portuguese (pt-BR translation by Henrique, [@henriquebot](https://github.com/henriquebot)), Italian, and Simplified Chinese (cn). To add a language, copy `module/lang/en.json` to
`module/lang/<code>.json`, translate the values (keep the keys and the `{placeholders}` as they are), and add an
entry to `languages` in `module/module.json`. Any key missing from a translation falls back to English.

## License

Code under the MIT license (see `LICENSE`).

This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC,
available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0
International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. This module is not
affiliated with, nor endorsed by, Wizards of the Coast.

## Cross-module regression tests

[View GitHub Actions runs](https://github.com/Janner3D/darsh-dnd-ui/actions/workflows/tests.yml?query=branch%3Acodex%2F2014-rules)

Every push to `codex/2014-rules` and every pull request using this workflow runs the Core, Combat UI, Loot & Trade, Shadows & Ambience, Animations and Homebrew suites on Ubuntu with Node 22. The triggering repository uses the event commit (the proposed merge for a pull request). The other five repositories use their latest `codex/2014-rules` commits. Check the run summary for the six exact revisions.

To repeat the checks manually, select **Tests** in GitHub Actions, choose **Run workflow** and select **codex/2014-rules**. From GitHub CLI use `gh workflow run tests.yml --repo Janner3D/darsh-dnd-ui --ref codex/2014-rules`.

The runner installs locked dependencies, runs Vitest and ESLint in each repository, checks Core's generated reference and tests the companion contracts against that checkout. Release testing still needs an isolated Foundry installation for multiplayer, licensed content and the installed dnd5e stylesheet. This workflow has read-only repository access and does not publish releases.
