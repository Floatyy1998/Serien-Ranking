import { useId } from 'react';
import { buildFirework, type ShellKind } from './firework';
import { buildMirrorBall } from './mirrorBall';
import { buildSkyline, SKYLINE_HEIGHT, SKYLINE_WIDTH } from './skyline';
import { buildCoil, buildSwag } from './streamer';
import './newyear.css';

interface ArtProps {
  className?: string;
  style?: React.CSSProperties;
}

export type NewYearTone = 'gold' | 'rose' | 'ice' | 'pearl';

export const Sparkle = ({ className, style }: ArtProps) => (
  <svg className={className} style={style} viewBox="-10 -10 20 20" aria-hidden="true">
    <path d="M0-10C.8-3 3-.8 10 0 3 .8.8 3 0 10-.8 3-3 .8-10 0-3-.8-.8-3 0-10Z" />
  </svg>
);

function lazy<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}

const swags = lazy(() => ({
  front: buildSwag({ span: 120, top: 4, drop: 15, band: 6.4, twists: 4 }),
  rear: buildSwag({ span: 120, top: 3.5, drop: 8, band: 4.6, twists: 6, phase: Math.PI / 2 }),
}));
const COIL_LENGTH = { long: 168, short: 96 };
const coils = lazy(() => ({
  long: buildCoil({ length: 168, turns: 5.5, radius: 6.4, band: 7, lean: 2, taper: 0.4 }),
  short: buildCoil({ length: 96, turns: 3.5, radius: 6, band: 6.6, lean: -2, taper: 0.35 }),
}));
const FRONT_TONES: NewYearTone[] = ['gold', 'rose', 'gold', 'ice'];
const REAR_TONES: NewYearTone[] = ['ice', 'pearl', 'rose', 'pearl'];

const Ribbon = ({ art, tone }: { art: { front: string; back: string }; tone: NewYearTone }) => (
  <g className={`ny-ribbon ny-ribbon--${tone}`}>
    <path d={art.back} className="ny-ribbon__back" />
    <path d={art.front} className="ny-ribbon__front" />
  </g>
);

export const StreamerCoil = ({
  size = 'long',
  tone = 'gold',
  className,
}: ArtProps & { size?: 'long' | 'short'; tone?: NewYearTone }) => (
  <svg
    className={`ny-coil ${className ?? ''}`}
    viewBox={`-10 -3 20 ${COIL_LENGTH[size] + 6}`}
    aria-hidden="true"
  >
    <Ribbon art={coils()[size]} tone={tone} />
  </svg>
);

export const StreamerGarland = ({ count = 18, className }: ArtProps & { count?: number }) => (
  <div className={`ny-garland ${className ?? ''}`} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <svg key={i} className="ny-garland__segment" viewBox="0 0 120 34">
        <Ribbon art={swags().rear} tone={REAR_TONES[i % REAR_TONES.length]} />
        <Ribbon art={swags().front} tone={FRONT_TONES[i % FRONT_TONES.length]} />
        <circle cx="0" cy="4" r="2.6" className="ny-garland__pin" />
        <circle cx="-0.8" cy="3.2" r="0.9" className="ny-garland__pin-light" />
      </svg>
    ))}
  </div>
);

const mirrorBall = lazy(() => buildMirrorBall(7));

export const MirrorBall = ({ className, style }: ArtProps) => {
  const id = useId().replace(/:/g, '');
  const ball = mirrorBall();
  return (
    <div className={`ny-ball ${className ?? ''}`} style={style} aria-hidden="true">
      <svg className="ny-ball__base" viewBox="-30 -35 60 65">
        <defs>
          <radialGradient id={`${id}s`} cx="34%" cy="28%" r="80%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.26" />
            <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#04050e" stopOpacity="0.7" />
          </radialGradient>
          <linearGradient id={`${id}m`} x1="0" x2="1">
            <stop offset="0" stopColor="#7d6327" />
            <stop offset="0.5" stopColor="#ffe9ad" />
            <stop offset="1" stopColor="#8a6a2a" />
          </linearGradient>
          <clipPath id={`${id}c`}>
            <circle r="27" />
          </clipPath>
        </defs>
        <rect x="-3.4" y="-33.4" width="6.8" height="7" rx="1.6" fill={`url(#${id}m)`} />
        <circle r="27.5" className="ny-ball__grout" />
        <g clipPath={`url(#${id}c)`}>
          {ball.tiles.map((tile, i) => (
            <path key={i} d={tile.d} fill={tile.fill} />
          ))}
        </g>
        <circle r="27" fill={`url(#${id}s)`} />
      </svg>
      {ball.glints.map((d, i) => (
        <svg key={i} className={`ny-ball__glint ny-ball__glint--${i}`} viewBox="-30 -35 60 65">
          <path d={d} />
        </svg>
      ))}
      <Sparkle className="ny-ball__flare ny-ball__flare--a" />
      <Sparkle className="ny-ball__flare ny-ball__flare--b" />
    </div>
  );
};

const shells = lazy(() => ({
  chrysanthemum: buildFirework('chrysanthemum', 11),
  willow: buildFirework('willow', 23),
  peony: buildFirework('peony', 37),
}));

export const Firework = ({
  kind = 'chrysanthemum',
  tone = 'gold',
  className,
  style,
}: ArtProps & { kind?: ShellKind; tone?: NewYearTone }) => {
  const id = useId().replace(/:/g, '');
  const art = shells()[kind];
  return (
    <div className={`ny-fw ny-fw--${tone} ${className ?? ''}`} style={style} aria-hidden="true">
      <span className="ny-fw__rocket" />
      <span className="ny-fw__flash" />
      <svg className="ny-fw__shell" viewBox="-56 -56 112 136">
        <defs>
          <radialGradient id={`${id}o`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="52">
            <stop offset="0.14" className="ny-fw__stop-a" stopOpacity="0" />
            <stop offset="0.58" className="ny-fw__stop-a" stopOpacity="0.55" />
            <stop offset="0.9" className="ny-fw__stop-a" />
            <stop offset="1" stopColor="#fff" />
          </radialGradient>
          <radialGradient id={`${id}i`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="28">
            <stop offset="0.1" className="ny-fw__stop-b" stopOpacity="0" />
            <stop offset="1" className="ny-fw__stop-b" stopOpacity="0.95" />
          </radialGradient>
          <radialGradient id={`${id}h`}>
            <stop offset="0" className="ny-fw__stop-a" stopOpacity="0.55" />
            <stop offset="1" className="ny-fw__stop-a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={art.inner} fill={`url(#${id}i)`} />
        <path d={art.outer} fill={`url(#${id}o)`} />
        {art.glows.map((glow, i) => (
          <circle key={i} cx={glow.x} cy={glow.y} r={glow.r} fill={`url(#${id}h)`} />
        ))}
        {art.tips.map((tip, i) => (
          <circle key={i} cx={tip.x} cy={tip.y} r={tip.r} className="ny-fw__tip" />
        ))}
      </svg>
      <svg className="ny-fw__glitter" viewBox="-56 -56 112 136">
        {art.glitter.map((dot, i) => (
          <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} className="ny-fw__dot" />
        ))}
        <path d={art.stars} className="ny-fw__star" />
      </svg>
    </div>
  );
};

const skyline = lazy(() => buildSkyline(5));
const SKYLINE_TILES = [0, 1, 2, 3, 4, 5];

export const Skyline = ({ className }: ArtProps) => {
  const city = skyline();
  return (
    <div className={`ny-skyline ${className ?? ''}`} aria-hidden="true">
      {SKYLINE_TILES.map((i) => (
        <svg key={i} viewBox={`0 0 ${SKYLINE_WIDTH} ${SKYLINE_HEIGHT}`}>
          <path d={city.far} className="ny-city ny-city--far" />
          <path d={city.farLit} className="ny-city__lit ny-city__lit--far" />
          <circle cx={city.beacon.x} cy={city.beacon.y} r="1.3" className="ny-city__beacon" />
          <path d={city.near} className="ny-city" />
          <path d={city.warm} className="ny-city__lit" />
          <path d={city.cool} className="ny-city__lit ny-city__lit--cool" />
        </svg>
      ))}
    </div>
  );
};
