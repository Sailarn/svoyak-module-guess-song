# Вгадай мелодію (Guess the Song) — a S.V.O.Y.A.K module

The pack's song plays from its very start for **1 second**. Nobody knows it? It plays again,
longer — **2, 4, 7, 11, 16 seconds** — and every step is worth less. The sooner you name it,
the more you win; a wrong guess costs the same and locks you out of this song.

## On screen

- **The stage** (every screen alike): the points the next right answer is worth, large, the
  whole question long; the six clips as a bar, the current one lit; a countdown while the clip
  plays; who is locked out. The host's stage also shows the answer; when the question ends,
  everyone's does.
- **The game's controls:** after each clip the game's buzzer opens for everyone not locked out.
  While someone answers, the host has the game's «Правильно» / «Неправильно» with the answer to
  go by. While a clip plays or the buzzer is open, the host's «Далі» moves on to the next, longer
  clip (after the 16-second one, it ends the question). The host taps the disc on their stage to
  replay the current clip.

## Points

A share of the cell's price, by the clip it was answered on:

| Clip | 1 s | 2 s | 4 s | 7 s | 11 s | 16 s |
|---|---|---|---|---|---|---|
| Share | 100% | 80% | 60% | 40% | 20% | 10% |

Right: that player wins it, and the question ends. Wrong: that player loses the same and is
locked out; the clip grows on for the others. Nobody right after the 16-second clip, or everyone
locked out: nobody wins. The result goes to the host to accept, as every module's does.

## Content

- **Пісня** — one of the pack's audio files (add it in the cell's form with «Звук»). Left
  empty, the module's own demo tune plays (`assets/sample.wav`, "Original demo composition —
  Paper Satellites"), so a fresh cell shows the module in action.
- **Виконавець** and **Назва** — the answer, shown to the host during play and to everyone at
  the end.

No settings.

## Testing

Pack editor → «Тест модуля» → drop this folder and «Запустити»: with no song named, the demo
tune plays. A pack's own song plays from a real pack: in the editor, put the module in a cell,
choose the song, and use «Як побачать гравці».

## Licence

MIT.
