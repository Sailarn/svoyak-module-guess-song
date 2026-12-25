// Guess the Song: the pack's song plays from where the pack author starts it for 1 second, then
// 2, 4, 7, 11, 16 — Heardle's steps. After each clip the game's buzzer opens; the host judges the
// answer with the game's verdict, the song's name in their own panel the whole time, and may
// give it at 0.5× (the artist or the title only), 1× or 2×. A right answer, at any multiplier,
// wins that share of the clip's points and ends the question; a wrong one costs the clip's
// points, × the multiplier, and locks that player out, and the others may buzz again on the same
// clip. A player may pass on a clip; once everyone still in has passed, the next clip plays.

const screen = document.getElementById('screen');
const CLIPS = [1, 2, 4, 7, 11, 16];
const SHARES = [100, 80, 60, 40, 20, 10];
const COUNTDOWN = 'clip-countdown';
/** The module's own tune, played when the cell names no song: to see the module in action. */
const DEMO = { asset: 'sample', artist: 'Original demo composition', title: 'Paper Satellites' };

const TEXT = {
  uk: {
    seconds: 'с',
    brand: 'ВГАДАЙ МЕЛОДІЮ', cell: 'КЛІТИНКА', clip: 'ФРАГМЕНТ', step: 'КРОК', share: 'ВАРТОСТІ',
    worth: 'балів за правильну відповідь', playing: 'ГРАЄ', buzz: 'ТИСНІТЬ КНОПКУ',
    answering: (name) => `${name} ВІДПОВІДАЄ`, done: 'ПИТАННЯ ЗАВЕРШЕНО',
    remaining: 'лишилось', clipLength: 'фрагмент', passed: 'ПАС', passedAll: 'ПАС НА ПІСНЮ', replay: 'Торкніться, щоб повторити фрагмент',
    listen: 'Слухайте', buzzHint: 'Знаєте пісню — тисніть кнопку', judging: 'Ведучий оцінює відповідь',
    won: (name, points) => `${name}: +${points}`, nobody: 'Ніхто не вгадав', locked: 'ВИБУЛИ',
    song: 'ПІСНЯ', unknown: 'Невідома пісня',
    wrongNote: 'Не та пісня', rightNote: (seconds) => `Вгадано за ${seconds} с`, partNote: (multiplier) => `×${multiplier}`,
    summaryRight: (answer) => `Вгадано: ${answer}`, summaryNobody: (answer) => `Ніхто не вгадав: ${answer}`,
  },
  ru: {
    seconds: 'с',
    brand: 'УГАДАЙ МЕЛОДИЮ', cell: 'ЯЧЕЙКА', clip: 'ФРАГМЕНТ', step: 'ШАГ', share: 'СТОИМОСТИ',
    worth: 'очков за правильный ответ', playing: 'ИГРАЕТ', buzz: 'ЖМИТЕ КНОПКУ',
    answering: (name) => `${name} ОТВЕЧАЕТ`, done: 'ВОПРОС ЗАВЕРШЁН',
    remaining: 'осталось', clipLength: 'фрагмент', passed: 'ПАС', passedAll: 'ПАС НА ПЕСНЮ', replay: 'Коснитесь, чтобы повторить фрагмент',
    listen: 'Слушайте', buzzHint: 'Знаете песню — жмите кнопку', judging: 'Ведущий оценивает ответ',
    won: (name, points) => `${name}: +${points}`, nobody: 'Никто не угадал', locked: 'ВЫБЫЛИ',
    song: 'ПЕСНЯ', unknown: 'Неизвестная песня',
    wrongNote: 'Не та песня', rightNote: (seconds) => `Угадано за ${seconds} с`, partNote: (multiplier) => `×${multiplier}`,
    summaryRight: (answer) => `Угадано: ${answer}`, summaryNobody: (answer) => `Никто не угадал: ${answer}`,
  },
  en: {
    seconds: 's',
    brand: 'GUESS THE SONG', cell: 'CELL', clip: 'CLIP', step: 'STEP', share: 'OF THE PRICE',
    worth: 'points for a right answer', playing: 'NOW PLAYING', buzz: 'BUZZER OPEN',
    answering: (name) => `${name} IS ANSWERING`, done: 'QUESTION OVER',
    remaining: 'left', clipLength: 'clip', passed: 'PASSED', passedAll: 'PASSED THE SONG', replay: 'Tap to replay the clip',
    listen: 'Listen', buzzHint: 'Know it? Buzz in', judging: 'The host is judging the answer',
    won: (name, points) => `${name}: +${points}`, nobody: 'Nobody got it', locked: 'LOCKED OUT',
    song: 'THE SONG', unknown: 'Unknown song',
    wrongNote: 'Wrong song', rightNote: (seconds) => `Guessed on the ${seconds} s clip`, partNote: (multiplier) => `×${multiplier}`,
    summaryRight: (answer) => `Guessed: ${answer}`, summaryNobody: (answer) => `Nobody got it: ${answer}`,
  },
};

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

svoyak.ready().then((game) => {
  const text = TEXT[game.language] ?? TEXT.en;
  const nameOf = (seat) => game.players.find((player) => player.seat === seat)?.name ?? `#${seat}`;
  const pointsAt = (clip) => Math.round((Number(game.price) || 0) * SHARES[clip] / 100);
  /** The host's multiplier on a verdict: 0.5, 1 or 2 — 1 from a game that offers none. */
  const timesOf = (multiplier) => (typeof multiplier === 'number' && multiplier > 0 ? multiplier : 1);
  /** A note on a score, with the multiplier when it isn't 1×. */
  const withTimes = (note, times) => (times === 1 ? note : `${note} ${text.partNote(times)}`);

  // A game saved by an earlier version has no passes, of either kind.
  let state = {
    stage: 'playing',
    clip: 0,
    remaining: CLIPS[0],
    answering: null,
    locked: [],
    passed: [],
    /** Who passed on the whole song: out of the rest of it, with nothing lost. */
    out: [],
    penalties: {},
    winner: null,
    award: 0,
    finished: false,
    ...game.saved,
  };

  const usingDemo = !game.content?.song;
  const answerText = () => {
    const artist = game.content?.artist || (usingDemo ? DEMO.artist : '');
    const title = game.content?.title || (usingDemo ? DEMO.title : '');
    return [artist, title].filter(Boolean).join(' — ') || text.unknown;
  };
  const seatsLeft = () =>
    game.players
      .map((player) => player.seat)
      .filter((seat) => !state.locked.includes(seat) && !state.out.includes(seat));
  /** Who may still buzz on this clip: in the game, and not passed on it. */
  const racers = () => seatsLeft().filter((seat) => !state.passed.includes(seat));
  /** Where the song starts playing, in ms: the pack author's start, or its very top. */
  const startMs = usingDemo ? 0 : Math.max(0, Math.round((Number(game.content?.start) || 0) * 1000));

  /** One view for every screen, the host's too: the answer is in the host's own panel. */
  function viewOf() {
    const view = {
      stage: state.stage,
      clip: state.clip,
      remaining: state.remaining,
      points: state.stage === 'done' && state.winner !== null ? state.award : pointsAt(state.clip),
      locked: state.locked.map(nameOf),
      passed: state.passed.map(nameOf),
      out: state.out.map(nameOf),
      answering: state.answering === null ? null : nameOf(state.answering),
    };
    if (state.stage === 'done') {
      view.answer = answerText();
      view.winner = state.winner === null ? null : nameOf(state.winner);
    }
    return view;
  }

  function controls() {
    const hostAnswer = answerText();
    if (state.stage === 'answering') {
      return { answering: state.answering, hostAnswer, host: ['verdict', 'multiplier'] };
    }
    if (state.stage === 'playing' || state.stage === 'buzz') {
      return {
        hostAnswer,
        host: ['next'],
        seats: Object.fromEntries(racers().map((seat) => [seat, ['pass', 'passAll']])),
      };
    }
    return {};
  }

  function commit() {
    const view = viewOf();
    game.save(state);
    game.show({ all: view });
    game.controls(controls());
    draw(view);
  }

  function draw(view) {
    const isHost = game.me.role === 'host';
    const done = view.stage === 'done';
    const canReplay = isHost && (view.stage === 'playing' || view.stage === 'buzz');
    const stage = el('div', 'stage');

    // One row: the module, the points the next right answer is worth (every screen, the whole
    // question long), the cell.
    const head = el('div', 'head');
    const points = el('div', 'points');
    if (done) points.append(el('div', 'points-result', view.winner ? text.won(view.winner, view.points) : text.nobody));
    else points.append(el('div', 'points-number', String(view.points)), el('div', 'points-caption', text.worth));
    head.append(el('div', 'brand', text.brand), points, el('div', 'cell-price', `${text.cell} ${game.price ?? ''}`));
    stage.append(head);

    // The six clips as a bar, the current one lit, what it is written on it.
    const progress = el('div', 'progress');
    const bar = el('div', 'step-progress');
    CLIPS.forEach((seconds, index) => {
      const passed = index < view.clip || done;
      const current = index === view.clip && !done;
      bar.append(el('div', `step-segment${passed ? ' completed' : ''}${current ? ' current' : ''}`));
    });
    const label = el('div', 'progress-label');
    label.append(
      el('span', '', `${CLIPS[view.clip]} ${text.seconds} · ${text.step} ${view.clip + 1}/${CLIPS.length} · ${SHARES[view.clip]}%`),
    );
    progress.append(bar, label);
    stage.append(progress);

    const panel = el('section', 'player-panel');
    const disc = el('div', `play-disc${canReplay ? ' host-replay' : ''}${done ? ' inactive' : ''}`);
    disc.append(el('span', `play-symbol${view.stage === 'buzz' ? ' replay-symbol' : ''}`));
    const status = {
      playing: text.playing,
      buzz: text.buzz,
      answering: text.answering(view.answering ?? ''),
      done: text.done,
    }[view.stage];
    const hint = {
      playing: canReplay ? text.replay : text.listen,
      buzz: canReplay ? text.replay : text.buzzHint,
      answering: text.judging,
      done: '',
    }[view.stage];
    const words = el('div', 'player-words');
    words.append(el('div', 'player-status', status));
    if (hint) words.append(el('div', `player-instruction${canReplay ? ' host-instruction' : ''}`, hint));
    const time = el('div', 'time-badge');
    if (view.stage === 'playing') {
      time.append(el('span', 'time-number', `${view.remaining} ${text.seconds}`), el('span', 'time-caption', text.remaining));
    } else {
      time.append(el('span', 'time-number', `${CLIPS[view.clip]} ${text.seconds}`), el('span', 'time-caption', text.clipLength));
    }
    panel.append(disc, words, time);

    if (canReplay) {
      disc.setAttribute('role', 'button');
      disc.setAttribute('tabindex', '0');
      disc.setAttribute('aria-label', text.replay);
      const replay = () => game.input({ action: 'replay' });
      disc.addEventListener('click', replay);
      disc.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        replay();
      });
    }
    stage.append(panel);

    if (view.locked.length > 0) {
      const locked = el('div', 'locked');
      locked.append(el('span', 'locked-label', text.locked));
      for (const name of view.locked) locked.append(el('span', 'pill out', name));
      stage.append(locked);
    }
    if (!done && view.out?.length > 0) {
      const out = el('div', 'locked');
      out.append(el('span', 'locked-label', text.passedAll));
      for (const name of view.out) out.append(el('span', 'pill', name));
      stage.append(out);
    }
    if (!done && view.passed?.length > 0) {
      const passed = el('div', 'locked');
      passed.append(el('span', 'locked-label', text.passed));
      for (const name of view.passed) passed.append(el('span', 'pill', name));
      stage.append(passed);
    }

    if (done && view.answer) {
      const answer = el('div', 'answer');
      answer.append(el('strong', '', text.song), document.createTextNode(view.answer));
      stage.append(answer);
    }
    screen.replaceChildren(stage);
  }

  if (!game.me.brain) {
    game.onView(draw);
    return;
  }

  function finish(winner, times = 1) {
    if (state.finished) return;
    game.race.close();
    game.timer.stop(COUNTDOWN);
    game.media.stop();
    const award = winner === null ? 0 : Math.round(pointsAt(state.clip) * times);
    state = { ...state, stage: 'done', answering: null, winner, award, finished: true };
    commit();
    const scores = Object.entries(state.penalties).map(([seat, delta]) => ({
      seat: Number(seat),
      delta,
      note: text.wrongNote,
    }));
    if (winner !== null) {
      scores.push({ seat: winner, delta: award, note: withTimes(text.rightNote(CLIPS[state.clip]), times) });
    }
    game.finish({
      scores,
      summary: winner !== null ? text.summaryRight(answerText()) : text.summaryNobody(answerText()),
      // For opening the cell again from the chat: the whole song, and what it was. An older
      // game leaves it out.
      recap: [
        {
          text: winner !== null ? text.rightNote(CLIPS[state.clip]) : text.nobody,
          answer: answerText(),
          ...(usingDemo ? {} : { sound: game.content.song }),
        },
      ],
    });
  }

  function playClip() {
    if (state.finished) return;
    game.race.close();
    game.timer.stop(COUNTDOWN);
    game.media.stop();
    if (seatsLeft().length === 0) return finish(null);
    state = { ...state, stage: 'playing', answering: null, remaining: CLIPS[state.clip] };
    commit();
    const clip = { fromMs: startMs, toMs: startMs + CLIPS[state.clip] * 1000, for: 'all' };
    if (usingDemo) game.media.play(DEMO.asset, clip);
    else game.media.playFile(game.content.song, clip);
    game.timer.start(COUNTDOWN, 1000);
  }

  function openBuzzer() {
    if (state.finished) return;
    game.timer.stop(COUNTDOWN);
    if (seatsLeft().length === 0) return finish(null);
    // Everyone still in passed on this clip while it played: on to the next.
    if (racers().length === 0) return nextClip();
    state = { ...state, stage: 'buzz', answering: null, remaining: 0 };
    commit();
    game.race.open({ seats: racers() });
  }

  function nextClip() {
    if (state.clip >= CLIPS.length - 1) return finish(null);
    state = { ...state, clip: state.clip + 1, passed: [] };
    playClip();
  }

  /** A player sits this clip out; once everyone still in has, the next clip plays. */
  function pass(seat) {
    if (!racers().includes(seat)) return;
    state = { ...state, passed: [...state.passed, seat] };
    if (racers().length === 0) return nextClip();
    commit();
    if (state.stage === 'buzz') game.race.open({ seats: racers() });
  }

  /** A player sits out the rest of the song, losing nothing; once nobody is left, it ends. */
  function passAll(seat) {
    if (!seatsLeft().includes(seat)) return;
    state = { ...state, out: [...state.out, seat], passed: state.passed.filter((each) => each !== seat) };
    if (seatsLeft().length === 0) return finish(null);
    if (racers().length === 0) return nextClip();
    commit();
    if (state.stage === 'buzz') game.race.open({ seats: racers() });
  }

  // The clip's own end opens the buzzer; the countdown is the fallback, and what the screens show.
  game.media.onEnd(() => {
    if (state.stage === 'playing') openBuzzer();
  });

  game.onTimer((name) => {
    if (name !== COUNTDOWN || state.stage !== 'playing') return;
    const remaining = Math.max(0, state.remaining - 1);
    if (remaining === 0) return openBuzzer();
    state = { ...state, remaining };
    commit();
    game.timer.start(COUNTDOWN, 1000);
  });

  game.onInput((from, data) => {
    if (from.role !== 'host' || data?.action !== 'replay') return;
    if (state.stage === 'playing' || state.stage === 'buzz') playClip();
  });

  game.onRace((seat) => {
    if (state.stage !== 'buzz' || state.locked.includes(seat)) return;
    game.race.close();
    game.media.stop();
    state = { ...state, stage: 'answering', answering: seat };
    commit();
  });

  game.onControl((from, control, value, multiplier) => {
    if (state.finished) return;
    const listening = state.stage === 'playing' || state.stage === 'buzz';
    if (from.role === 'player') {
      if (control === 'pass' && listening) pass(from.seat);
      if (control === 'passAll' && listening) passAll(from.seat);
      return;
    }
    if (control === 'next' && listening) return nextClip();
    if (state.stage !== 'answering' || state.answering === null) return;
    const seat = state.answering;
    const times = timesOf(multiplier);
    if (control === 'right') return finish(seat, times);
    if (control !== 'wrong') return;
    const cost = Math.round(pointsAt(state.clip) * times);
    state = {
      ...state,
      answering: null,
      locked: [...state.locked, seat],
      penalties: { ...state.penalties, [seat]: (state.penalties[seat] ?? 0) - cost },
    };
    // The others may buzz again on what they have heard, as in any question: the same clip, the
    // same points. The host replays it with the disc, or moves on with «Далі».
    openBuzzer();
  });

  game.onEndRequested(() => finish(null));

  if (!game.saved) {
    playClip();
    return;
  }
  // A reload: a clip starts over from the song's start; an open buzzer opens again.
  if (state.stage === 'playing') playClip();
  else {
    commit();
    if (state.stage === 'buzz') game.race.open({ seats: racers() });
  }
});
