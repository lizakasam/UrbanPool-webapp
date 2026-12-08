const GRID_TOPS = [5, 13, 22, 32, 43, 54, 65, 76, 87, 95];
const SPEED_LINES = [
  { top: 12, delay: 0, dur: 2.8 },
  { top: 30, delay: 0, dur: 3.3 },
  { top: 52, delay: 0, dur: 2.5 },
  { top: 70, delay: 0, dur: 3.6 },
  { top: 85, delay: 0, dur: 2.9 },
];

export default function AnimatedBackground() {
  return (
    <div className="bg-layer" aria-hidden="true">
      {GRID_TOPS.map((top, i) => (
        <div
          key={i}
          className="grid-line"
          style={{ top: `${top}%`, animationDelay: `${i * 0.4}s` }}
        />
      ))}
      {SPEED_LINES.map((sl, i) => (
        <div
          key={i}
          className="speed-line"
          style={{
            top: `${sl.top}%`,
            animationDelay: `${sl.delay}s`,
            animationDuration: `${sl.dur}s`,
          }}
        />
      ))}
    </div>
  );
}
