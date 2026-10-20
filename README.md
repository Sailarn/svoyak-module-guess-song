# Guess the song — a S.V.O.Y.A.K module

**Not built yet: this is its design.**

The song plays from its very start for **1 second**. Whoever knows it can answer for the most
points. Nobody? The clip grows — **2, 4, 7, 11, 16 seconds** — and the points fall with every
step. The shape of Heardle's steps.

## How it plays (draft)

- The stage shows the steps as a bar, how much of the song is open, and the points the next
  answer is worth.
- The game's buzzer opens after each clip; the winner answers aloud or types; the host judges.
- A wrong answer locks that player out for the song; the clip goes on growing for the rest.
- The host can play the current clip again.
- Points per step, as a share of the cell's price — to be settled; a first guess:
  1 s 100% · 2 s 80% · 4 s 60% · 7 s 40% · 11 s 20% · 16 s 10%.

## Needs from the game

Synced media playback from a given range (`game.media.play(name, { fromMs, toMs })`) — the game's
test table plays no media yet; it comes first.

## Licence

MIT.
