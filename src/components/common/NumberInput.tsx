import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface NumberInputProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
  className?: string;
  showSteppers?: boolean;
  title?: string;
  widthClass?: string;
}

/**
 * Reliable numeric input that allows clearing and typing multi-digit numbers
 * (e.g. changing 28 -> 35) without clamping mid-keystroke.
 */
export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  min = 1,
  max = 9999,
  step = 1,
  onChange,
  className = '',
  showSteppers = false,
  title,
  widthClass = 'w-14',
}) => {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const clamp = (n: number) => Math.max(min, Math.min(max, n));

  const commit = (raw: string) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = clamp(parsed);
    setDraft(String(clamped));
    if (clamped !== value) onChange(clamped);
  };

  const bump = (delta: number) => {
    const next = clamp(Number((value + delta).toFixed(2)));
    setDraft(String(next));
    onChange(next);
  };

  const inputEl = (
    <input
      type="text"
      inputMode="decimal"
      title={title}
      value={draft}
      onFocus={(e) => {
        setFocused(true);
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '' || raw === '-' || /^-?\d*\.?\d*$/.test(raw)) {
          setDraft(raw);
          const parsed = parseFloat(raw);
          if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        commit(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(draft);
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setDraft(String(value));
          e.currentTarget.blur();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          bump(step);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          bump(-step);
        }
      }}
      className={`px-1.5 py-0.5 border border-slate-300 rounded bg-white text-slate-900 tabular-nums text-center focus:outline-none focus:border-blue-600 ${widthClass} ${className}`}
    />
  );

  if (!showSteppers) return inputEl;

  return (
    <div className="inline-flex items-center gap-0.5 shrink-0">
      <button
        type="button"
        onClick={() => bump(-step)}
        disabled={value <= min}
        className="w-6 h-6 flex items-center justify-center rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-35 cursor-pointer shrink-0"
        title="Decrease"
      >
        <Minus className="w-3 h-3" />
      </button>
      {inputEl}
      <button
        type="button"
        onClick={() => bump(step)}
        disabled={value >= max}
        className="w-6 h-6 flex items-center justify-center rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-35 cursor-pointer shrink-0"
        title="Increase"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
};
