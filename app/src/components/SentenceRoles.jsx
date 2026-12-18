import { memo } from 'react';
import { grammarLayout } from '../lib/boardText';

// Shared rendering of the existing Shift+U view, also used inside the lens.
export default memo(function SentenceRoles({ text, fontSize, align, boardTheme }) {
  const { lines, labelSize, labelGap } = grammarLayout(text, fontSize, boardTheme);
  const justifyContent = { center: 'center', right: 'flex-end', justify: 'space-between' }[align] || 'flex-start';
  return (
    <div className="flex flex-col gap-2">
      {lines.map((line, index) => (
        <div
          key={index}
          className="flex flex-wrap items-start gap-x-[0.3em] gap-y-2 leading-snug"
          style={{ justifyContent }}
        >
          {!line.length && <span aria-hidden="true" className="h-[1.375em]" />}
          {line.map(({ text: phrase, role, color }, i) => role ? (
            <span key={i} className="inline-flex flex-col items-center max-w-full">
              <span className="border-b-2 pb-[0.06em] max-w-full [overflow-wrap:anywhere]" style={{ borderColor: color }}>
                {phrase}
              </span>
              <span
                className="font-sans font-bold leading-none whitespace-nowrap"
                style={{ color, fontSize: labelSize, marginTop: labelGap }}
              >
                {role}
              </span>
            </span>
          ) : <span key={i}>{phrase}</span>)}
        </div>
      ))}
    </div>
  );
});
