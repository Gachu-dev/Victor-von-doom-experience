# DOOMSDAY — Team Rules

Give this file to your AI at the start of every chat. The story is in SCRIPT.md.

## The split

| Person | Lane | Owns |
|---|---|---|
| A | Animation and visuals | `js/fx/`, `css/fx.css`, `assets/img/` |
| B | Game engine and controls | `index.html`, `js/main.js`, `js/engine/` |
| C | Story, UI, audio and testing | `js/scenes/`, `js/ui/`, `css/ui.css`, `assets/audio/` |

**Golden rule:** only edit your own folders. If you need a change elsewhere, ask the owner.

## Setup

- Plain HTML, CSS and JavaScript (ES modules), GSAP for animation. No framework.
- Run with the VS Code Live Server extension.
- Screen is fixed at 16:9 and scaled to fit the window.

## The contract

Each call returns a Promise.

```js
fx.play(name, options)             // A: runs an animation, resolves when done
qte({ key, type, count, timeMs })  // B: type is 'tap', 'hold' or 'mash'; resolves true or false. No timeMs = untimed
ui.say(lines)                      // C: shows story slides or dialogue
audio.play(name)                   // C: plays a sound or music
```

Each scene is one file that exports one function:

```js
export default async function scarletWitch({ fx, qte, ui, audio }) {
  await ui.say(['Your power is mine.']);
  fx.play('hexBolt');
  const ok = await qte({ key: 'A', type: 'tap', timeMs: 1500 });
  return ok; // B's engine handles cracks and retries
}
```

B writes console-log versions of all four first, so nobody waits.

Scene ids, in order: `title`, `prologue`, `directive`, `fightWanda`, `conquest`, `worldHeart`, `alliance`, `clashThor`, `cannons`, `fightSue`, `vault`, `finalThor`, `incursion`, `epilogue`.

## Colour rule

Warm torchlight, deep shadow and forest green. White and gold appear only in the ending.
