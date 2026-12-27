// Position a single marker inside the current verse. Measuring ranges keeps
// normal word wrapping, punctuation and the accessible lyrics text intact.
let segmenter;
function cuesFor(line, end, row, words) {
  if (words.length) {
    return line.words.flatMap(({ text, startMs, endMs }, i) => {
      const start = text.search(/\S/u);
      return start < 0 ? [] : [{ node: words[i].firstChild, start, stop: text.trimEnd().length, startMs, endMs }];
    });
  }

  // Line-only sources give no word boundaries. Distribute the available time
  // by word length and leave long instrumental gaps free of bouncing.
  const cues = [];
  let weight = 0;
  if (typeof Intl.Segmenter === "function") {
    segmenter ??= new Intl.Segmenter(undefined, { granularity: "word" });
    for (const { segment, index, isWordLike } of segmenter.segment(line.text)) {
      if (!isWordLike) continue;
      cues.push({ start: index, stop: index + segment.length, weight });
      weight += Math.sqrt(Math.min(12, segment.length));
    }
  } else {
    for (const match of line.text.matchAll(/\S+/gu)) {
      cues.push({ start: match.index, stop: match.index + match[0].length, weight: weight++ });
    }
  }
  const span = Math.min(end - line.startMs, 650 * cues.length);
  if (!cues.length || span / cues.length < 70) return [];
  return cues.map(cue => ({ ...cue, node: row.firstChild,
    startMs: line.startMs + span * cue.weight / weight, endMs: line.startMs + span }));
}

export function createBouncingBall() {
  const ball = document.createElement("span");
  ball.className = "aura-lyric-ball";
  ball.setAttribute("aria-hidden", "true");
  const range = document.createRange();
  let previous, bounce;

  function clear() {
    bounce?.cancel();
    bounce = previous = undefined;
    ball.remove();
    range.selectNodeContents(ball);
  }

  function move(entry, line, end, time, jumped) {
    const { row, words } = entry;
    const cues = entry.ballCues ??= cuesFor(line, end, row, words);
    const next = cues.findIndex(cue => cue.startMs > time);
    const index = (next < 0 ? cues.length : next) - 1;
    const cue = cues[index];
    const until = Math.min(cues[index + 1]?.startMs ?? end, cue?.endMs ?? Infinity);
    if (!cue || time >= until) {
      clear();
      return cues[index + 1]?.startMs ?? Infinity;
    }
    if (previous?.cue === cue && !jumped) return until;

    range.setStart(cue.node, cue.start);
    range.setEnd(cue.node, cue.stop);
    const rect = range.getClientRects()[0];
    const box = row.getBoundingClientRect();
    if (!rect?.width || !box.width || !box.height) {
      clear();
      return until;
    }
    // The row itself may still be scaling up as the sheet slides.
    const sy = row.offsetHeight / box.height;
    const x = (rect.left + rect.width / 2 - box.left) * row.offsetWidth / box.width;
    const top = (rect.top - box.top) * sy;
    const y = top - Math.max(2, rect.height * sy * .065);
    const contiguous = !jumped && previous?.row === row && previous.index + 1 === index &&
      Math.abs(previous.y - y) < rect.height * .65;
    const dx = contiguous ? previous.x - x : 0;
    const dy = contiguous ? previous.y - y : 0;
    previous = { row, index, x, y, cue };
    bounce?.cancel();
    if (ball.parentNode !== row) row.append(ball);
    ball.style.left = x + "px";
    ball.style.top = y + "px";
    ball.dataset.timing = words.length ? "word" : "estimated";
    const height = Math.min(15, rect.height * sy * (top > rect.height * sy ? .11 : .3));
    if (typeof ball.animate === "function" && (!jumped || index === 0)) {
      try {
        // Horizontal speed stays constant at the apex. At a line wrap,
        // drop onto the next word instead of travelling across the text.
        const arc = Array.from({ length: 9 }, (_, i) => {
          const t = i / 8;
          const lift = contiguous ? 4 * t * (1 - t) : 1 - t * t;
          return {
            offset: .86 * t, opacity: contiguous ? 1 : Math.min(1, t * 3),
            translate: dx * (1 - t) + "px " + (dy * (1 - t) - lift * height) + "px",
            scale: i === 8 ? "1.18 .82" : "1 1",
          };
        });
        arc.push({ offset: 1, translate: "0px 0px", scale: "1 1", opacity: 1 });
        bounce = ball.animate(arc, { duration: Math.min(205, Math.max(60, (until - time) * .5)) });
      } catch { /* A stationary marker still identifies the current word. */ }
    }
    return until;
  }
  return { clear, move };
}
