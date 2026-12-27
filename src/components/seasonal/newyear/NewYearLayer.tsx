import { Firework, StreamerCoil, StreamerGarland } from './NewYearArt';
import '../seasonal.css';
import './newyear.css';

export const GlitterFall = ({ className = '' }: { className?: string }) => (
  <div className={`ny-dust ${className}`}>
    <div className="ny-dust__sway ny-dust__sway--far">
      <div className="ny-dust__layer ny-dust__layer--far" />
    </div>
    <div className="ny-dust__sway ny-dust__sway--near">
      <div className="ny-dust__layer ny-dust__layer--near" />
    </div>
  </div>
);

export const NewYearLayer = () => (
  <div className="season-layer ny-layer" aria-hidden="true">
    <div className="ny-glow" />
    <GlitterFall />

    <Firework kind="willow" tone="gold" className="ny-show ny-show--a" />
    <Firework kind="chrysanthemum" tone="rose" className="ny-show ny-show--b" />
    <Firework kind="peony" tone="ice" className="ny-show ny-show--c" />

    <StreamerCoil className="ny-edge ny-edge--left" />
    <StreamerGarland />
  </div>
);
