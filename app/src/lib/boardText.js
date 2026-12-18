import { getRoleTheme } from './boardModel';
import { analyzeSentenceRoles } from './grammarEngine';
import { resolveFontCss } from './richTextEditor';

const ROLE_COLORS = {
  Subject: 'subject',
  'Subject + Be': 'subject',
  'Subject + Helper': 'subject',
  'Helper (Be)': 'helper',
  Helper: 'helper',
  'Main Verb': 'verb',
  Object: 'object',
  'Adverb of Time': 'object',
};

// Use the same annotations in the classroom, magnifier, recorder and exports.
export function grammarLayout(text, fontSize, boardTheme) {
  const lines = analyzeSentenceRoles(text).map(line => line.map(segment => {
    const palette = ROLE_COLORS[segment.role];
    // Darken the green and amber swatches for small labels on white.
    let color = palette ? getRoleTheme(palette, boardTheme).color
      : boardTheme === 'dark' ? '#CBD5E1' : '#526075';
    if (boardTheme === 'light' && palette === 'object') color = '#A14C05';
    if (boardTheme === 'light' && palette === 'verb') color = '#047857';
    return { ...segment, color };
  }));
  return {
    lines,
    labelSize: Math.max(11, Math.round(fontSize * 0.36)),
    labelGap: Math.max(3, Math.round(fontSize * 0.12)),
  };
}

function drawGrammarText(ctx, item, boardTheme, size) {
  const { lines, labelSize, labelGap } = grammarLayout(item.text, size, boardTheme);
  const font = ctx.font;
  const color = ctx.fillStyle;
  const labelFont = `700 ${labelSize}px ${resolveFontCss('sans')}`;
  const autoWidth = !item.resizeMode || item.resizeMode === 'auto-width';
  const limit = Math.max(1, (autoWidth ? 1600 : item.boxWidth || 360) - 24);
  const gap = size * 0.3;
  const rows = [];
  for (const line of lines) {
    let row = { width: 0, words: [] };
    rows.push(row);
    for (const segment of line) {
      ctx.font = font;
      const textWidth = ctx.measureText(segment.text).width;
      ctx.font = labelFont;
      const labelWidth = segment.role ? ctx.measureText(segment.role).width : 0;
      const width = Math.max(textWidth, labelWidth);
      if (row.words.length && row.width + gap + width > limit) {
        row = { width: 0, words: [] };
        rows.push(row);
      }
      row.width += (row.words.length ? gap : 0) + width;
      row.words.push({ ...segment, width, textWidth });
    }
  }

  const boxWidth = autoWidth ? rows.reduce((max, row) => Math.max(max, row.width), 0) : limit;
  const lineHeight = size * 1.375;
  let top = item.y + 6;
  ctx.textAlign = 'center';
  for (const row of rows) {
    if (!row.words.length) {
      top += lineHeight + 8;
      continue;
    }
    const space = Math.max(0, boxWidth - row.width);
    const offset = item.textAlign === 'center' ? space / 2 : item.textAlign === 'right' ? space : 0;
    const extra = item.textAlign === 'justify' && row.words.length > 1 ? space / (row.words.length - 1) : 0;
    let x = item.x + 12 + offset;
    for (const word of row.words) {
      const center = x + word.width / 2;
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.fillText(word.text, center, top + size);
      if (word.role) {
        const underline = top + lineHeight + size * 0.06;
        ctx.fillStyle = word.color;
        ctx.fillRect(center - word.textWidth / 2, underline, word.textWidth, 2);
        ctx.font = labelFont;
        ctx.fillText(word.role, center, underline + 2 + labelSize + labelGap);
      }
      x += word.width + gap + extra;
    }
    top += lineHeight + size * 0.06 + 2 + labelSize + labelGap + 8;
  }
}

export function drawBoardText(ctx, item, boardTheme) {
  ctx.save();
  const size = item.fontSize || 36;
  ctx.font = `${item.fontWeight || 600} ${size}px ${resolveFontCss(item.fontFamily)}`;
  ctx.fillStyle = item.color || getRoleTheme(item.role, boardTheme).color;
  if (item.showGrammarRoles) {
    drawGrammarText(ctx, item, boardTheme, size);
  } else {
    const lines = String(item.text || '').split('\n');
    const maxLineW = lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
    const boxW = (item.resizeMode || 'auto-width') === 'auto-width'
      ? Math.max(240, maxLineW + 24)
      : item.boxWidth || 360;
    let drawX = item.x + 12;
    ctx.textAlign = 'left';
    if (item.textAlign === 'center') {
      ctx.textAlign = 'center';
      drawX = item.x + boxW / 2;
    } else if (item.textAlign === 'right') {
      ctx.textAlign = 'right';
      drawX = item.x + boxW - 12;
    }
    lines.forEach((line, index) => {
      ctx.fillText(line, drawX, item.y + size + 6 + index * size * 1.35);
    });
  }
  ctx.restore();
}
