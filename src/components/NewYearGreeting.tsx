import React, { memo } from "react";
import "./NewYearGreeting.css";

const rays = Array.from({ length: 12 }, (_, i) => {
  const angle = i * Math.PI / 6;
  const length = i % 2 === 0 ? 28 : 21;
  return {
    x1: 50 + Math.cos(angle) * 11, y1: 50 + Math.sin(angle) * 11,
    x2: 50 + Math.cos(angle) * length, y2: 50 + Math.sin(angle) * length,
    x3: 50 + Math.cos(angle) * (length + 8), y3: 50 + Math.sin(angle) * (length + 8),
  };
});

function Firework({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" className={className} viewBox="0 0 100 100">
      <g className="ao-ny-burst">
        {rays.map((ray, i) => (
          <g key={i} stroke={i % 2 === 0 ? "#ffe500" : "#a8e43a"} fill="#fff7b0">
            <line x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx={ray.x3} cy={ray.y3} r="1.4" stroke="none" />
          </g>
        ))}
        <circle cx="50" cy="50" r="2.8" fill="#fff" />
      </g>
    </svg>
  );
}

// The animation plays once, then rests; nothing intercepts header controls.
export default memo(function NewYearGreeting() {
  return (
    <div className="ao-new-year" lang="en">
      <div className="ao-ny-fireworks" aria-hidden="true">
        <Firework className="ao-ny-firework ao-ny-left" />
        <Firework className="ao-ny-firework ao-ny-left-small" />
        <Firework className="ao-ny-firework ao-ny-right" />
        <Firework className="ao-ny-firework ao-ny-right-small" />
      </div>
      <div className="ao-ny-copy">
        <span className="ao-ny-greeting">Happy New Year</span>
        <span className="ao-ny-year">2027</span>
      </div>
    </div>
  );
});
