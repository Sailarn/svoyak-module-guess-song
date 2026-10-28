// Guess the Song: the pack's song plays from its start for 1 second, then 2, 4, 7, 11, 16.
// After each clip the game's buzzer opens; the host judges the answer with the game's
// verdict. A right answer wins the share of the price for the clip it came on; a wrong one
// costs the same and locks that player out for this song.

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
    remaining: 'лишилось', clipLength: 'фрагмент', replay: 'Торкніться, щоб повторити фрагмент',
    listen: 'Слухайте', buzzHint: 'Знаєте пісню — тисніть кнопку', judging: 'Ведучий оцінює відповідь',
    won: (name, points) => `${name}: +${points}`, nobody: 'Ніхто не вгадав', locked: 'ВИБУЛИ',
    song: 'ПІСНЯ', hostOnly: 'ЛИШЕ ДЛЯ ВЕДУЧОГО · ВІДПОВІДЬ', unknown: 'Невідома пісня',
    wrongNote: 'Не та пісня', rightNote: (seconds) => `Вгадано за ${seconds} с`,
    summaryRight: (answer) => `Вгадано: ${answer}`, summaryNobody: (answer) => `Ніхто не вгадав: ${answer}`,
  },
  ru: {
    seconds: 'с',
    brand: 'УГАДАЙ МЕЛОДИЮ', cell: 'ЯЧЕЙКА', clip: 'ФРАГМЕНТ', step: 'ШАГ', share: 'СТОИМОСТИ',
    worth: 'очков за правильный ответ', playing: 'ИГРАЕТ', buzz: 'ЖМИТЕ КНОПКУ',
    answering: (name) => `${name} ОТВЕЧАЕТ`, done: 'ВОПРОС ЗАВЕРШЁН',
    remaining: 'осталось', clipLength: 'фрагмент', replay: 'Коснитесь, чтобы повторить фрагмент',
    listen: 'Слушайте', buzzHint: 'Знаете песню — жмите кнопку', judging: 'Ведущий оценивает ответ',
    won: (name, points) => `${name}: +${points}`, nobody: 'Никто не угадал', locked: 'ВЫБЫЛИ',
    song: 'ПЕСНЯ', hostOnly: 'ТОЛЬКО ДЛЯ ВЕДУЩЕГО · ОТВЕТ', unknown: 'Неизвестная песня',
    wrongNote: 'Не та песня', rightNote: (seconds) => `Угадано за ${seconds} с`,
    summaryRight: (answer) => `Угадано: ${answer}`, summaryNobody: (answer) => `Никто не угадал: ${answer}`,
  },
  en: {
    seconds: 's',
    brand: 'GUESS THE SONG', cell: 'CELL', clip: 'CLIP', step: 'STEP', share: 'OF THE PRICE',
    worth: 'points for a right answer', playing: 'NOW PLAYING', buzz: 'BUZZER OPEN',
    answering: (name) => `${name} IS ANSWERING`, done: 'QUESTION OVER',
    remaining: 'left', clipLength: 'clip', replay: 'Tap to replay the clip',
    listen: 'Listen', buzzHint: 'Know it? Buzz in', judging: 'The host is judging the answer',
    won: (name, points) => `${name}: +${points}`, nobody: 'Nobody got it', locked: 'LOCKED OUT',
    song: 'THE SONG', hostOnly: 'HOST ONLY · ANSWER', unknown: 'Unknown song',
    wrongNote: 'Wrong song', rightNote: (seconds) => `Guessed on the ${seconds} s clip`,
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

  let state = game.saved ?? {
    stage: 'playing',
    clip: 0,
    remaining: CLIPS[0],
    answering: null,
    locked: [],
    penalties: {},
    winner: null,
    finished: false,
  };

  const usingDemo = !game.content?.song;
  const answerText = () => {
    const artist = game.content?.artist || (usingDemo ? DEMO.artist : '');
    const title = game.content?.title || (usingDemo ? DEMO.title : '');
    return [artist, title].filter(Boolean).join(' — ') || text.unknown;
  };
  const seatsLeft = () => game.players.map((player) => player.seat).filter((seat) => !state.locked.includes(seat));

  function viewOf(forHost) {
    const view = {
      stage: state.stage,
      clip: state.clip,
      remaining: state.remaining,
      points: pointsAt(state.clip),
      locked: state.locked.map(nameOf),
      answering: state.answering === null ? null : nameOf(state.answering),
    };
    if (state.stage === 'done') {
      view.answer = answerText();
      view.winner = state.winner === null ? null : nameOf(state.winner);
    }
    if (forHost) view.answer = answerText();
    return view;
  }

  function controls() {
    if (state.stage === 'answering') {
      return { answering: state.answering, hostAnswer: answerText(), host: ['verdict'] };
    }
    if (state.stage === 'playing' || state.stage === 'buzz') return { host: ['next'] };
    return {};
  }

  function commit() {
    const host = viewOf(true);
    game.save(state);
    game.show({ all: viewOf(false), host });
    game.controls(controls());
    draw(host);
  }

  function draw(view) {
    const isHost = game.me.role === 'host';
    const done = view.stage === 'done';
    const canReplay = isHost && (view.stage === 'playing' || view.stage === 'buzz');
    const stage = el('div', 'stage');

    const top = el('div', 'topline');
    top.append(el('div', 'brand', text.brand), el('div', 'cell-price', `${text.cell} ${game.price ?? ''}`));
    stage.append(top);

    // The points the next right answer is worth: on every screen, the whole question long.
    const banner = el('div', `points-banner${done ? ' over' : ''}`);
    if (done) {
      banner.append(el('div', 'points-result', view.winner ? text.won(view.winner, view.points) : text.nobody));
    } else {
      banner.append(el('div', 'points-number', String(view.points)), el('div', 'points-caption', text.worth));
    }
    stage.append(banner);

    const labels = el('div', 'progress-labels');
    labels.append(
      el('span', '', `${text.clip} ${CLIPS[view.clip]} ${text.seconds}`),
      el('span', 'step-label', `${text.step} ${view.clip + 1} / ${CLIPS.length}`),
      el('span', '', `${SHARES[view.clip]}% ${text.share}`),
    );
    stage.append(labels);

    const bar = el('div', 'step-progress');
    CLIPS.forEach((seconds, index) => {
      const passed = index < view.clip || done;
      const current = index === view.clip && !done;
      bar.append(el('div', `step-segment${passed ? ' completed' : ''}${current ? ' current' : ''}`));
    });
    stage.append(bar);

    const panel = el('section', 'player-panel');
    const status = {
      playing: text.playing,
      buzz: text.buzz,
      answering: text.answering(view.answering ?? ''),
      done: text.done,
    }[view.stage];
    panel.append(el('div', 'player-status', status));

    const row = el('div', 'player-control-row');
    const disc = el('div', `play-disc${canReplay ? ' host-replay' : ''}${done ? ' inactive' : ''}`);
    disc.append(el('span', `play-symbol${view.stage === 'buzz' ? ' replay-symbol' : ''}`));
    const time = el('div', 'time-badge');
    if (view.stage === 'playing') {
      time.append(el('span', 'time-number', `${view.remaining} ${text.seconds}`), el('span', 'time-caption', text.remaining));
    } else {
      time.append(el('span', 'time-number', `${CLIPS[view.clip]} ${text.seconds}`), el('span', 'time-caption', text.clipLength));
    }
    row.append(disc, time);
    panel.append(row);

    const hint = {
      playing: canReplay ? text.replay : text.listen,
      buzz: canReplay ? text.replay : text.buzzHint,
      answering: text.judging,
      done: '',
    }[view.stage];
    panel.append(el('div', `player-instruction${canReplay ? ' host-instruction' : ''}`, hint));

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
      locked.append(el('div', 'locked-label', text.locked));
      for (const name of view.locked) locked.append(el('span', 'pill out', name));
      stage.append(locked);
    }

    if (view.answer && (done || isHost)) {
      const answer = el('div', 'answer');
      answer.append(el('strong', '', done ? text.song : text.hostOnly), document.createTextNode(view.answer));
      stage.append(answer);
    }
    screen.replaceChildren(stage);
  }

  if (!game.me.brain) {
    game.onView(draw);
    return;
  }

  function finish(winner) {
    if (state.finished) return;
    game.race.close();
    game.timer.stop(COUNTDOWN);
    game.media.stop();
    state = { ...state, stage: 'done', answering: null, winner, finished: true };
    commit();
    const scores = Object.entries(state.penalties).map(([seat, delta]) => ({
      seat: Number(seat),
      delta,
      note: text.wrongNote,
    }));
    if (winner !== null) {
      scores.push({ seat: winner, delta: pointsAt(state.clip), note: text.rightNote(CLIPS[state.clip]) });
    }
    game.finish({
      scores,
      summary: winner !== null ? text.summaryRight(answerText()) : text.summaryNobody(answerText()),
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
    const clip = { fromMs: 0, toMs: CLIPS[state.clip] * 1000, for: 'all' };
    if (usingDemo) game.media.play(DEMO.asset, clip);
    else game.media.playFile(game.content.song, clip);
    game.timer.start(COUNTDOWN, 1000);
  }

  function openBuzzer() {
    if (state.finished) return;
    game.timer.stop(COUNTDOWN);
    const seats = seatsLeft();
    if (seats.length === 0) return finish(null);
    state = { ...state, stage: 'buzz', answering: null, remaining: 0 };
    commit();
    game.race.open({ seats });
  }

  function nextClip() {
    if (state.clip >= CLIPS.length - 1) return finish(null);
    state = { ...state, clip: state.clip + 1 };
    playClip();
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

  game.onControl((from, control) => {
    if (from.role !== 'host' || state.finished) return;
    if (control === 'next' && (state.stage === 'playing' || state.stage === 'buzz')) return nextClip();
    if (state.stage !== 'answering' || state.answering === null) return;
    const seat = state.answering;
    if (control === 'right') return finish(seat);
    if (control !== 'wrong') return;
    state = {
      ...state,
      answering: null,
      locked: [...state.locked, seat],
      penalties: { ...state.penalties, [seat]: (state.penalties[seat] ?? 0) - pointsAt(state.clip) },
    };
    if (seatsLeft().length === 0) return finish(null);
    // The clip grows for the others; after the longest, the others hear it once more.
    if (state.clip < CLIPS.length - 1) nextClip();
    else playClip();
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
    if (state.stage === 'buzz') game.race.open({ seats: seatsLeft() });
  }
});
