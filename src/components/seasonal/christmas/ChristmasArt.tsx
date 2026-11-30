import { useId } from 'react';
import './christmas.css';

interface ArtProps {
  className?: string;
  style?: React.CSSProperties;
}

const BULB_COLORS = ['#ffcf5a', '#e0464f', '#5fd38a', '#fff3d6'];
const BULBS = [
  { x: 14, y: 13 },
  { x: 42, y: 22 },
  { x: 72, y: 22 },
  { x: 102, y: 13 },
];

export const LightString = ({ className, offset = 0 }: ArtProps & { offset?: number }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} viewBox="0 0 120 44" aria-hidden="true" overflow="visible">
      <defs>
        {BULB_COLORS.map((color, i) => (
          <radialGradient key={color} id={`${id}g${i}`}>
            <stop offset="0" stopColor={color} stopOpacity="0.75" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <path d="M0 2Q30 30 60 20T120 2" className="xmas-wire" />
      {BULBS.map((bulb, i) => {
        const colorIndex = (i + offset) % BULB_COLORS.length;
        const color = BULB_COLORS[colorIndex];
        return (
          <g
            key={i}
            className={`xmas-bulb xmas-bulb--${(i + offset) % 3}`}
            transform={`translate(${bulb.x} ${bulb.y}) rotate(${i % 2 ? 8 : -8})`}
          >
            <circle
              cx="0"
              cy="11"
              r="13"
              fill={`url(#${id}g${colorIndex})`}
              className="xmas-halo"
            />
            <rect x="-2.6" y="-1" width="5.2" height="5" rx="1.2" className="xmas-cap" />
            <path
              d="M0 3.5c3.6 0 5 4 5 7.6 0 3.6-2.4 6.4-5 6.4s-5-2.8-5-6.4C-5 7.5-3.6 3.5 0 3.5Z"
              fill={color}
            />
            <ellipse cx="-1.6" cy="8" rx="1.2" ry="2.4" fill="#fff" opacity="0.55" />
          </g>
        );
      })}
    </svg>
  );
};

export const Bauble = ({
  className,
  style,
  tone = 'red',
}: ArtProps & { tone?: 'red' | 'gold' }) => {
  const id = useId().replace(/:/g, '');
  const stops =
    tone === 'red' ? ['#ff8a8f', '#d22b36', '#6d0a14'] : ['#fff1bf', '#e2ad3c', '#7a5212'];
  return (
    <svg className={className} style={style} viewBox="0 0 60 74" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}b`} cx="36%" cy="34%" r="70%">
          <stop offset="0" stopColor={stops[0]} />
          <stop offset="0.5" stopColor={stops[1]} />
          <stop offset="1" stopColor={stops[2]} />
        </radialGradient>
        <linearGradient id={`${id}c`} x1="0" x2="1">
          <stop offset="0" stopColor="#8a6a2a" />
          <stop offset="0.5" stopColor="#f6dc8e" />
          <stop offset="1" stopColor="#8a6a2a" />
        </linearGradient>
      </defs>
      <path d="M30 1v5" className="xmas-ribbon-loop" />
      <rect x="23" y="6" width="14" height="8" rx="1.6" fill={`url(#${id}c)`} />
      <circle cx="30" cy="42" r="27" fill={`url(#${id}b)`} />
      <path
        d="M4.6 38c8 4 42.8 4 50.8 0M5.4 48c8 4 41.2 4 49.2 0"
        fill="none"
        stroke={tone === 'red' ? '#f6d48a' : '#fff6da'}
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
      <ellipse
        cx="20"
        cy="30"
        rx="6"
        ry="9"
        fill="#fff"
        opacity="0.32"
        transform="rotate(-28 20 30)"
      />
      <circle cx="17" cy="25" r="2" fill="#fff" opacity="0.8" />
    </svg>
  );
};

const DeerBody = ({ glow }: { glow?: string }) => (
  <>
    <path
      d="M14 12C13 8 14 4 17 1M14.5 7l-4.5-3M15.5 4l4-.5M10 13C8 9 8 5 9.5 2M8.6 8l-4-2"
      className="xs-antler"
    />
    <path
      d="M16 35c0-5 5-8 13-8h16c7 0 11 3 11 8s-4 8-11 8H28c-7 0-12-3-12-8Z"
      className="xs-fur"
    />
    <path
      d="M19 38c3 3.5 7 5 11 5h14c4 0 7-1.2 9.5-3.5-3 1.5-7 2-11.5 2H30c-4.5 0-8-1.2-11-3.5Z"
      className="xs-belly"
    />
    <path
      d="M30 28C26 22 22 17 19 14 17 12 13 11.5 10 13l-6 4.5c-2 1.5-1.5 4 1 4.2l6-.5c2.5 3.5 4.5 8 6 13Z"
      className="xs-fur"
    />
    <path d="M17 14.5l6-4-.8 6.5Z" className="xs-ear" />
    <path d="M55.5 31.5c2-2.5 4-3.5 5.5-3.5.3 2.5-.7 4.5-3 6Z" className="xs-tail" />
    <path d="M18.5 27.5l8-6.5" className="xs-collar" />
    <circle cx="19.5" cy="29.5" r="2" className="xs-bell" />
    <circle cx="10.5" cy="16.2" r="1" className="xs-eye" />
    {glow ? (
      <>
        <circle cx="4" cy="19.5" r="7" fill={`url(#${glow})`} />
        <circle cx="4" cy="19.5" r="2.6" className="xs-nose" />
      </>
    ) : (
      <circle cx="4.4" cy="19.6" r="1.7" className="xs-snout" />
    )}
  </>
);

const SleighBody = ({ red }: { red: string }) => (
  <>
    <path d="M58 26C55 17 59 8 66 6.5 74 5 82 12 80 26Z" className="xs-sack" />
    <path d="M63 8.5c3-2 6-2.5 9-1.5" className="xs-sack-tie" />
    <rect
      x="60"
      y="1"
      width="7"
      height="7"
      rx="1"
      transform="rotate(-12 63 4)"
      className="xs-gift"
    />
    <path d="M62.8 1.5l1.5 6.8M60 5.6l6.8-1.5" className="xs-gift-bow" />
    <path d="M38 26C38 16 43 11 50 11s12 5 12 15Z" fill={red} />
    <path d="M47 17l-11 5" fill="none" stroke={red} strokeWidth="5" strokeLinecap="round" />
    <circle cx="35.5" cy="22.3" r="2.4" className="xs-mitt" />
    <circle cx="48" cy="8" r="4.6" className="xs-skin" />
    <path d="M43.3 8.5c0 6 2.5 9.5 5 9.5s4.8-3 4.8-8.5c-2.5 2-7 2-9.8-1Z" className="xs-white" />
    <path d="M43.4 5.5c.5-5.5 7-7.5 10-3.5l6 6.5-6.5-2Z" fill={red} />
    <rect x="42.6" y="4.3" width="11" height="2.6" rx="1.3" className="xs-white" />
    <circle cx="59.6" cy="8.8" r="2" className="xs-white" />
    <path
      d="M6 15C6 28 13 41 28 41H70C79 41 85 35 85 26V9C85 6.5 83 5 80.5 5H74C74 16 69 25 58 25H30C21 25 17 20 15.5 12 14.8 8 6.5 8.5 6 15Z"
      fill={red}
    />
    <path
      d="M6 15C6.5 8.5 14.8 8 15.5 12 17 20 21 25 30 25H58C69 25 74 16 74 5H80.5C83 5 85 6.5 85 9"
      className="xs-trim"
    />
    <path d="M14 33C19 37 24 37.5 30 37.5H68" className="xs-trim xs-trim--soft" />
    <path d="M30 41v8M68 41v8M8 44c-5-1-7 5-1 5.5h72c7 0 11-3 13-8" className="xs-runner" />
  </>
);

const SleighDefs = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ef4b55" />
      <stop offset="1" stopColor="#8e1220" />
    </linearGradient>
    <radialGradient id={`${id}n`}>
      <stop offset="0" stopColor="#ff5a5a" stopOpacity="0.85" />
      <stop offset="1" stopColor="#ff5a5a" stopOpacity="0" />
    </radialGradient>
  </defs>
);

const REINS = 'M236 40C214 36 198 37 176 42M146 41C132 37 124 37 114 42M84 46C70 40 62 40 52 44';
const TEAM = [
  { x: 2, y: 10 },
  { x: 64, y: 4 },
  { x: 126, y: 9 },
];

export const Sleigh = ({ className, style }: ArtProps) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} style={style} viewBox="0 0 300 78" aria-hidden="true">
      <SleighDefs id={id} />
      <path d={REINS} className="xs-rein" />
      {TEAM.map((deer, i) => (
        <g key={i} transform={`translate(${deer.x} ${deer.y})`}>
          <path d="M26 41l-10 2-6 4M48 40l10 3 6 6" className="xs-leg xs-leg--far" />
          <DeerBody glow={i === 0 ? `${id}n` : undefined} />
          <path d="M23 41l-9 6-6-2M51 40l7 8 2 7" className="xs-leg" />
        </g>
      ))}
      <g transform="translate(200 20)">
        <SleighBody red={`url(#${id}r)`} />
      </g>
    </svg>
  );
};

const Leg = ({ pos }: { pos: string }) => (
  <svg className={`xmas-leg xmas-leg--${pos}`} viewBox="0 0 12 24">
    <path d="M6 3l.7 9-1.2 8.5" className={`xs-leg${pos.endsWith('far') ? ' xs-leg--far' : ''}`} />
    <path d="M5.6 19.4l-.2 1.6" className="xs-hoof" />
  </svg>
);

export const FlyingSleigh = () => {
  const id = useId().replace(/:/g, '');
  return (
    <div className="xmas-team" aria-hidden="true">
      <svg className="xmas-team__reins" viewBox="0 0 300 78">
        <path d={REINS} className="xs-rein" />
      </svg>
      {TEAM.map((deer, i) => (
        <div
          key={i}
          className={`xmas-team__deer xmas-team__deer--${i}`}
          style={{ left: `${deer.x / 3}%`, top: `${(deer.y / 78) * 100}%` }}
        >
          <Leg pos="front-far" />
          <Leg pos="rear-far" />
          <svg className="xmas-team__body" viewBox="0 0 66 62">
            {i === 0 && <SleighDefs id={id} />}
            <DeerBody glow={i === 0 ? `${id}n` : undefined} />
          </svg>
          <Leg pos="front" />
          <Leg pos="rear" />
        </div>
      ))}
      <div className="xmas-team__sleigh">
        <svg viewBox="0 0 92 52">
          <SleighDefs id={`${id}s`} />
          <SleighBody red={`url(#${id}sr)`} />
        </svg>
      </div>
    </div>
  );
};

export const PineTree = ({ className, style, star }: ArtProps & { star?: boolean }) => (
  <svg className={className} style={style} viewBox="0 0 60 90" aria-hidden="true">
    <path d="M30 6L8 40h10L4 62h12L0 84h60L44 62h12L42 40h10Z" className="xmas-pine" />
    <path d="M14 84q16-6 32-2M10 62q18-5 38-1M18 40q12-4 24 0" className="xmas-pine-snow" />
    <rect x="26" y="84" width="8" height="6" className="xmas-trunk" />
    {star && (
      <path
        d="M30 0l2.4 5 5.4.6-4 3.6 1.2 5.4L30 12l-5 2.6 1.2-5.4-4-3.6 5.4-.6Z"
        className="xmas-star"
      />
    )}
  </svg>
);
