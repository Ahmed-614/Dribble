const EMOJI_MAP = {
  correct: '🟩',
  close: '🟨',
  wrong: '⬛',
};

export function generateShareText(sport, dayIndex, guesses, won, maxGuesses) {
  const sportLabel = sport === 'soccer' ? 'Soccer' : 'Basketball';
  const score = won ? `${guesses.length}/${maxGuesses}` : `X/${maxGuesses}`;
  const header = `Dribble ${sportLabel} #${dayIndex} ${score}`;

  const grid = guesses
    .map((g) => g.attributes.map((a) => EMOJI_MAP[a.feedback]).join(''))
    .join('\n');

  return `${header}\n\n${grid}`;
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}
