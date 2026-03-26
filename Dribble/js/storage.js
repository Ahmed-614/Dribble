import { getTodayString } from './game.js';

function gameKey(sport) {
  return `dribble-${sport}-${getTodayString()}`;
}

function statsKey(sport) {
  return `dribble-stats-${sport}`;
}

export function saveGameState(sport, state) {
  const data = {
    guesses: state.guesses.map((g) => g.player.id),
    gameOver: state.gameOver,
    won: state.won,
  };
  localStorage.setItem(gameKey(sport), JSON.stringify(data));
}

export function loadGameState(sport) {
  const raw = localStorage.getItem(gameKey(sport));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function loadStats(sport) {
  const raw = localStorage.getItem(statsKey(sport));
  if (!raw) {
    return { played: 0, won: 0, streak: 0, maxStreak: 0, distribution: [0, 0, 0, 0, 0, 0, 0, 0] };
  }
  try {
    return JSON.parse(raw);
  } catch {
    return { played: 0, won: 0, streak: 0, maxStreak: 0, distribution: [0, 0, 0, 0, 0, 0, 0, 0] };
  }
}

export function saveStats(sport, won, numGuesses) {
  const stats = loadStats(sport);
  stats.played++;
  if (won) {
    stats.won++;
    stats.streak++;
    stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
    stats.distribution[numGuesses - 1]++;
  } else {
    stats.streak = 0;
  }
  localStorage.setItem(statsKey(sport), JSON.stringify(stats));
}
