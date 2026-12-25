# Вгадай мелодію (Guess the Song) — a S.V.O.Y.A.K module

The pack's song plays for **1 second**, from the spot the pack author chose (its very start
unless they chose another). Nobody knows it? It plays again from the same spot, longer —
**2, 4, 7, 11, 16 seconds**, Heardle's steps — and every step is worth less. The sooner you
name it, the more you win; a wrong guess costs that step's points and locks you out of this
song.

## On screen

- **The stage** (every screen alike, the host's too), compact enough for a phone and a laptop
  without scrolling: one row with the points the next right answer is worth, large, the whole
  question long; the six clips as a bar, the current one written on it; one row with the disc,
  what is happening and the clock; who is locked out, who passed on the whole song, and who passed on this clip. When the question ends, everyone sees
  the song.
- **The game's controls:** the host sees the answer in their own panel, beside the stage, the
  whole question long, as in any question. After each clip the game's buzzer opens for
  everyone not locked out and not passed. While a clip plays or the buzzer is open, each of
  them has the game's «Пас»: once everyone still in has passed, the next, longer clip plays.
  They also have the game's «Pass the whole question»: out of the rest of the song, losing
  nothing - held for a second, so nobody does it by accident; once nobody is left in, the
  question ends. (A game from before 2026-12-23 does not
  have that button.)
  While someone answers, the host has the game's «Правильно» / «Неправильно» with the
  multiplier — 0.5×, 1×, 2× — as on any question. While a clip plays or the buzzer is open, the host's «Далі» moves on to the
  next, longer clip (after the 16-second one, it ends the question). The host taps the disc on
  their stage to replay the current clip.

## Points

A share of the cell's price, by the clip it was answered on:

| Clip | 1 s | 2 s | 4 s | 7 s | 11 s | 16 s |
|---|---|---|---|---|---|---|
| Share | 100% | 80% | 60% | 40% | 20% | 10% |

Right: that player wins it, × the host's multiplier, and the question ends — 0.5× is the
house rule for naming only the artist or only the title, and it ends the question like any
right answer. Wrong: that player loses that step's points, × the multiplier, and is locked out, and the buzzer opens again for the others on the same clip and the same points, as
in any question — the host replays the clip or moves on with «Далі». Nobody right after the 16-second clip, or everyone
locked out: nobody wins. The result goes to the host to accept, as every module's does.

Once the cell is over, anyone can open it again from the chat: the whole song to play, and the
artist and title.

## Content

- **Пісня** — one of the pack's audio files (add it in the cell's form with «Звук»). Left
  empty, the module's own demo tune plays (`assets/sample.wav`, "Original demo composition —
  Paper Satellites"), so a fresh cell shows the module in action.
- **Початок, с** — where every clip starts, in seconds; 0 is the song's very start. Under it,
  the song itself: find the spot by ear and press «Почати звідси», or check it with
  «Прослухати з початку». Choosing another song sets it back to 0.
- **Виконавець** and **Назва** — the answer, shown to the host during play and to everyone at
  the end. Choosing a song fills them from the file's tag, or from its name when it reads
  «Artist - Title»; correct them by hand when the file got them wrong.

No settings.

## Testing

Pack editor → «Тест модуля» → drop this folder and «Запустити»: with no song named, the demo
tune plays. A pack's own song plays from a real pack: in the editor, put the module in a cell,
choose the song, and use «Як побачать гравці».

Quick checks with nothing to install, before each release: `node --test .tests/module.test.mjs` (Node 22 or newer). They look at the manifest (texts in all three languages, assets on disk, the example) and that `play.js` runs with its texts complete. The `.tests` folder is left out of the module when the game bundles it.

## Licence

MIT.
