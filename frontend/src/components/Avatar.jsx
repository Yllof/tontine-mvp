import { getAvatarColor } from '../utils/format.js';

const STATUS_DOT = {
  active:      '#10b981',
  suspended:   '#ef4444',
  pending_kyc: '#f59e0b'
};

const SIZES = {
  sm: { box: 32, font: 13, dot: 9,  border: 2 },
  md: { box: 40, font: 15, dot: 11, border: 2 },
  lg: { box: 56, font: 20, dot: 13, border: 2 },
  xl: { box: 72, font: 26, dot: 16, border: 3 }
};

export default function Avatar({ name = '?', size = 'md', status }) {
  const { box, font, dot, border } = SIZES[size] || SIZES.md;
  const color = getAvatarColor(name);
  const dotColor = STATUS_DOT[status];

  return (
    <div className="relative flex-shrink-0" style={{ width: box, height: box }}>
      <div
        style={{ width: box, height: box, background: color, fontSize: font }}
        className="rounded-full flex items-center justify-center font-bold text-white select-none"
      >
        {name[0]?.toUpperCase()}
      </div>
      {dotColor && (
        <span
          style={{
            width: dot, height: dot,
            background: dotColor,
            border: `${border}px solid #ffffff`,
            position: 'absolute', bottom: 0, right: 0,
            borderRadius: '50%',
            boxShadow: `0 0 4px ${dotColor}66`
          }}
        />
      )}
    </div>
  );
}
