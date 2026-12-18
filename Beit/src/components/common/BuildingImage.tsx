import { useState } from "react";

// Change this link to use another picture.
// Or save your own image in /public (for example /public/building.jpg) and use "/building.jpg".
const BUILDING_IMAGE =
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=70";

// A simple drawn city, shown if the picture cannot be loaded
const BUILDINGS = [
  { x: 10, w: 70, h: 260 },
  { x: 90, w: 60, h: 190 },
  { x: 160, w: 90, h: 340 },
  { x: 260, w: 65, h: 220 },
  { x: 335, w: 60, h: 290 },
];

function SkylineFallback() {
  return (
    <svg
      className="auth-visual-img"
      viewBox="0 0 400 600"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f3d3e" />
          <stop offset="1" stopColor="#0a0f14" />
        </linearGradient>
      </defs>
      <rect width="400" height="600" fill="url(#sky)" />
      {BUILDINGS.map((b, i) => (
        <g key={b.x}>
          <rect x={b.x} y={600 - b.h} width={b.w} height={b.h} fill={i % 2 ? "#2e6f73" : "#1b5659"} />
          {Array.from({ length: Math.floor((b.h - 20) / 22) }).map((_, row) =>
            Array.from({ length: Math.floor((b.w - 10) / 16) }).map((_, col) => (
              <rect
                key={`${row}-${col}`}
                x={b.x + 8 + col * 16}
                y={600 - b.h + 12 + row * 22}
                width="8"
                height="12"
                fill="#eadcc8"
                opacity={(row + col + i) % 3 === 0 ? 0.9 : 0.25}
              />
            ))
          )}
        </g>
      ))}
    </svg>
  );
}

export default function BuildingImage() {
  const [failed, setFailed] = useState(false);

  if (failed) return <SkylineFallback />;

  return (
    <img
      className="auth-visual-img"
      src={BUILDING_IMAGE}
      alt=""
      onError={() => setFailed(true)}
    />
  );
}
