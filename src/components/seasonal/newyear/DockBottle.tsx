import { useEffect, useId, useRef, useState } from 'react';
import { hapticCelebrate, hapticTap } from '../../../lib/interaction/haptics';
import './newyear.css';

type Reaction = 'shake1' | 'shake2' | 'shake3' | 'pop' | 'recork';

const REACTION_MS: Record<Reaction, number> = {
  shake1: 460,
  shake2: 500,
  shake3: 560,
  pop: 2600,
  recork: 520,
};
const SHAKES: Reaction[] = ['shake1', 'shake2', 'shake3'];
const POP_AFTER = 4;
const STREAK_WINDOW_MS = 1500;
const FIZZ = [0, 1, 2, 3, 4];
const SPRAY = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const BITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export const DockBottle = () => {
  const id = useId().replace(/:/g, '');
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [fizz, setFizz] = useState(0);
  const [pops, setPops] = useState(0);
  const taps = useRef({ count: 0, last: 0 });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const play = (next: Reaction) => {
    setReaction(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (next === 'pop') play('recork');
      else setReaction(null);
    }, REACTION_MS[next]);
  };

  const poke = () => {
    if (reaction === 'pop' || reaction === 'recork') return;
    const now = Date.now();
    const state = taps.current;
    state.count = now - state.last < STREAK_WINDOW_MS ? state.count + 1 : 1;
    state.last = now;

    if (state.count >= POP_AFTER) {
      state.count = 0;
      hapticCelebrate();
      setPops((n) => n + 1);
      play('pop');
      return;
    }
    hapticTap();
    setFizz((n) => n + 1);
    play(SHAKES[state.count - 1]);
  };

  return (
    <div
      className={`ny-bottle${reaction ? ` ny-bottle--${reaction}` : ''}`}
      aria-hidden="true"
      onClick={poke}
    >
      <div className="ny-bottle__figure">
        <svg className="ny-bottle__glass" viewBox="0 0 40 64">
          <defs>
            <linearGradient id={`${id}g`} x1="0" x2="1">
              <stop offset="0" stopColor="#05130d" />
              <stop offset="0.24" stopColor="#1d5c3e" />
              <stop offset="0.46" stopColor="#2f7d56" />
              <stop offset="0.72" stopColor="#113826" />
              <stop offset="1" stopColor="#030d08" />
            </linearGradient>
            <linearGradient id={`${id}f`} x1="0" x2="1">
              <stop offset="0" stopColor="#8a6a2a" />
              <stop offset="0.38" stopColor="#ffeeb8" />
              <stop offset="0.62" stopColor="#e9b949" />
              <stop offset="1" stopColor="#7a5a1e" />
            </linearGradient>
            <linearGradient id={`${id}l`} x1="0" x2="1">
              <stop offset="0" stopColor="#b9a98a" />
              <stop offset="0.3" stopColor="#fbf4e2" />
              <stop offset="0.7" stopColor="#f3e9d0" />
              <stop offset="1" stopColor="#9c8c6c" />
            </linearGradient>
          </defs>
          <ellipse cx="20" cy="62.2" rx="12.5" ry="1.7" fill="#000" opacity="0.4" />
          <path
            d="M16.4 14V25C16.4 31 9 32.5 9 40V59.5Q9 62 11.5 62H28.5Q31 62 31 59.5V40C31 32.5 23.6 31 23.6 25V14Z"
            fill={`url(#${id}g)`}
          />
          <path d="M12.3 41.5V57.5" className="ny-bottle__shine" />
          <path d="M15.7 12.6H24.3V25.2C22.4 27.6 17.6 27.6 15.7 25.2Z" fill={`url(#${id}f)`} />
          <rect x="15" y="11" width="10" height="3.4" rx="1.5" fill={`url(#${id}f)`} />
          <path d="M16 22.2Q20 24.2 24 22.2" className="ny-bottle__foil-line" />
          <rect x="10.4" y="42" width="19.2" height="12.4" rx="1.3" fill={`url(#${id}l)`} />
          <rect x="11.8" y="43.4" width="16.4" height="9.6" rx="0.8" className="ny-bottle__frame" />
          <path
            d="M20 45.2l.9 2 2.2.2-1.7 1.5.5 2.1-1.9-1.1-1.9 1.1.5-2.1-1.7-1.5 2.2-.2Z"
            className="ny-bottle__crest"
          />
        </svg>
        <svg className="ny-bottle__foam" viewBox="0 0 40 64">
          <path d="M14.6 13.4C13 10.6 15.8 8.6 17.6 10 18.4 7.6 21.8 7.6 22.6 10 24.6 8.8 27 10.8 25.4 13.4 26.6 15.6 25.6 21 24.4 26.4 23.8 28.6 22.6 28 22.6 26 22.6 22 21.4 19.6 20 19.6S17.6 23 17.2 30C17 32.4 15.4 32 15.4 30 15.4 24 13.6 16 14.6 13.4Z" />
        </svg>
        <svg className="ny-bottle__cork" viewBox="0 0 14 13">
          <defs>
            <linearGradient id={`${id}k`} x1="0" x2="1">
              <stop offset="0" stopColor="#a67a45" />
              <stop offset="0.4" stopColor="#ecd0a2" />
              <stop offset="1" stopColor="#a07340" />
            </linearGradient>
          </defs>
          <path
            d="M1.6 5.4C1.6 1.6 12.4 1.6 12.4 5.4 12.4 7 10.8 7.4 10.4 8.2V12.4H3.6V8.2C3.2 7.4 1.6 7 1.6 5.4Z"
            fill={`url(#${id}k)`}
          />
          <path d="M3.6 10.4H10.4M5 8L4 3.6M9 8L10 3.6M7 8.2V2.8" className="ny-bottle__wire" />
          <ellipse cx="7" cy="3.3" rx="3.6" ry="1.2" className="ny-bottle__cap" />
        </svg>
      </div>
      {fizz > 0 && (
        <span className="ny-bottle__fizz" key={`f${fizz}`}>
          {FIZZ.map((i) => (
            <i key={i} className={`ny-bottle__bubble ny-bottle__bubble--${i}`} />
          ))}
        </span>
      )}
      {pops > 0 && (
        <span className="ny-bottle__burst" key={`p${pops}`}>
          {SPRAY.map((i) => (
            <i key={i} className={`ny-bottle__drop ny-bottle__drop--${i}`} />
          ))}
          {BITS.map((i) => (
            <b key={i} className={`ny-bottle__bit ny-bottle__bit--${i}`} />
          ))}
        </span>
      )}
    </div>
  );
};
