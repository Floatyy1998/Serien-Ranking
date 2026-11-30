import { useEffect, useId, useRef, useState } from 'react';
import { hapticSuccess, hapticTap } from '../../../lib/interaction/haptics';
import './christmas.css';

type Reaction = 'hat' | 'wave' | 'jiggle' | 'crumble' | 'rise';

const CYCLE: Reaction[] = ['hat', 'wave', 'jiggle'];
const REACTION_MS: Record<Reaction, number> = {
  hat: 800,
  wave: 1100,
  jiggle: 700,
  crumble: 2800,
  rise: 700,
};
const CRUMBLE_AFTER = 6;
const STREAK_WINDOW_MS = 1400;
const FLAKES = [0, 1, 2, 3, 4, 5, 6];

export const DockSnowman = () => {
  const id = useId().replace(/:/g, '');
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [burst, setBurst] = useState(0);
  const taps = useRef({ count: 0, last: 0, step: 0 });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const play = (next: Reaction) => {
    setReaction(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (next === 'crumble') play('rise');
      else setReaction(null);
    }, REACTION_MS[next]);
  };

  const poke = () => {
    if (reaction === 'crumble' || reaction === 'rise') return;
    const now = Date.now();
    const state = taps.current;
    state.count = now - state.last < STREAK_WINDOW_MS ? state.count + 1 : 1;
    state.last = now;
    setBurst((n) => n + 1);

    if (state.count >= CRUMBLE_AFTER) {
      state.count = 0;
      hapticSuccess();
      play('crumble');
      return;
    }
    hapticTap();
    play(CYCLE[state.step % CYCLE.length]);
    state.step += 1;
  };

  const snow = `url(#${id}s)`;

  return (
    <div
      className={`xmas-snowman${reaction ? ` xmas-snowman--${reaction}` : ''}`}
      aria-hidden="true"
      onClick={poke}
    >
      <div className="xmas-snowman__figure">
        <svg className="xmas-snowman__arm xmas-snowman__arm--left" viewBox="0 0 12 12">
          <path d="M11 10L2.5 3M5.5 5.5L3 8.5M4 4.2L5 1.2" className="xsm-twig" />
        </svg>
        <svg className="xmas-snowman__arm xmas-snowman__arm--right" viewBox="0 0 12 12">
          <path d="M1 10L9.5 3M6.5 5.5L9 8.5M8 4.2L7 1.2" className="xsm-twig" />
        </svg>
        <svg className="xmas-snowman__body" viewBox="0 0 40 52">
          <defs>
            <radialGradient id={`${id}s`} cx="38%" cy="30%" r="80%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.6" stopColor="#f1f4f8" />
              <stop offset="1" stopColor="#b9c9dc" />
            </radialGradient>
          </defs>
          <path d="M3 52C5 47 11 45.5 20 45.5S35 47 37 52Z" fill="#f4f6f9" />
          <circle cx="20" cy="39" r="11.5" fill={snow} />
          <circle cx="20" cy="25" r="8.4" fill={snow} />
          <circle cx="20" cy="13" r="6.4" fill={snow} />
          <path
            d="M14.2 17c3.6 2.2 8 2.2 11.6 0l.8 2.6c-4 2.4-9.2 2.4-13.2 0Z"
            className="xsm-scarf"
          />
          <path d="M23 19.4l3.4-.6 1.6 7-3.4.8Z" className="xsm-scarf xsm-scarf--tail" />
          <circle cx="20" cy="24.5" r="1" className="xsm-coal" />
          <circle cx="20" cy="29" r="1" className="xsm-coal" />
          <circle cx="17.6" cy="11.4" r="0.9" className="xsm-coal" />
          <circle cx="22.4" cy="11.4" r="0.9" className="xsm-coal" />
          <path d="M17.4 15.2q2.6 1.5 5.2 0" className="xsm-smile" />
          <path d="M19.6 12.6l7.8 1.6-7.8 1.2Z" className="xsm-carrot" />
        </svg>
        <svg className="xmas-snowman__hat" viewBox="0 0 18 10">
          <rect x="4" y="0.5" width="10" height="7.5" rx="1" className="xsm-hat" />
          <rect x="4" y="5" width="10" height="2" className="xsm-hat-band" />
          <rect x="1" y="7.6" width="16" height="2" rx="1" className="xsm-hat" />
        </svg>
      </div>
      <svg className="xmas-snowman__pile" viewBox="0 0 40 14">
        <path d="M1 14C2 8 8 5 13 7 16 2 25 2 28 7 33 5 38 9 39 14Z" fill="#f4f6f9" />
        <path d="M22 4.5l7.8 1.6-7.8 1.2Z" className="xsm-carrot" />
        <rect
          x="6"
          y="6.5"
          width="9"
          height="5"
          rx="1"
          className="xsm-hat"
          transform="rotate(-24 10 9)"
        />
      </svg>
      {burst > 0 && (
        <span className="xmas-snowman__puff" key={burst}>
          {FLAKES.map((i) => (
            <i key={i} className={`xmas-snowman__flake xmas-snowman__flake--${i}`} />
          ))}
        </span>
      )}
    </div>
  );
};
