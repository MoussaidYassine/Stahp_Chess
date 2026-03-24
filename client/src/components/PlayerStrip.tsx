import type { Color } from 'chess-powers-shared';
import { formatSeconds } from '../utils/time';

interface Props {
  name: string;
  color: Color | null;
  isActive: boolean;
  secondsLeft?: number;
}

export default function PlayerStrip({ name, color, isActive, secondsLeft }: Props) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%',
        background: color === 'white' ? '#e8e6e3' : '#302d2a',
        border: `2px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 700, fontSize: 15,
        color: color === 'white' ? '#1a1a1a' : '#e8e6e3',
        transition: 'border-color 0.2s',
      }}>
        {name.charAt(0).toUpperCase()}
      </div>
      <div>
        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{name}</div>
        {color && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {color.charAt(0).toUpperCase() + color.slice(1)}
          </span>
        )}
      </div>
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
        {typeof secondsLeft === 'number' && (
          <span style={{
            fontVariantNumeric: 'tabular-nums',
            fontWeight: 700,
            color: isActive ? 'var(--accent)' : 'var(--text)',
          }}>
            {formatSeconds(secondsLeft)}
          </span>
        )}
        {isActive && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 12, color: 'var(--accent)', fontWeight: 600,
          }}>
            <span className="pulse-dot" />
            Your turn
          </div>
        )}
      </div>
    </div>
  );
}
