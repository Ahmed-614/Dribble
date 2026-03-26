import { SOCCER_PLAYERS } from './data/soccer-players.js';
import { BASKETBALL_PLAYERS } from './data/basketball-players.js';

// Seeded PRNG (Mulberry32)
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SPORT_CONFIG = {
  soccer: {
    attributes: [
      { key: 'club', label: 'Club' },
      { key: 'league', label: 'League' },
      { key: 'position', label: 'Position' },
      { key: 'nationality', label: 'Nation' },
      { key: 'age', label: 'Age', numeric: true, closeRange: 2 },
      { key: 'jerseyNumber', label: '#', numeric: true, closeRange: 5 },
    ],
    closeRules: {
      club: (guess, target, gPlayer, tPlayer) =>
        gPlayer.league === tPlayer.league ? 'close' : 'wrong',
    },
  },
  basketball: {
    attributes: [
      { key: 'team', label: 'Team' },
      { key: 'conference', label: 'Conf' },
      { key: 'division', label: 'Div' },
      { key: 'position', label: 'Pos' },
      { key: 'height', label: 'Height', numeric: true, closeRange: 2, format: 'height' },
      { key: 'age', label: 'Age', numeric: true, closeRange: 2 },
      { key: 'jerseyNumber', label: '#', numeric: true, closeRange: 5 },
    ],
    closeRules: {
      team: (guess, target, gPlayer, tPlayer) =>
        gPlayer.conference === tPlayer.conference ? 'close' : 'wrong',
    },
  },
};

export const MAX_GUESSES = 8;

export function getPlayers(sport) {
  return sport === 'soccer' ? SOCCER_PLAYERS : BASKETBALL_PLAYERS;
}

export function getTodayString() {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

export function getDailyPlayer(sport) {
  const players = getPlayers(sport);
  const epoch = new Date('2026-03-25').getTime();
  const today = new Date(getTodayString()).getTime();
  const dayIndex = Math.floor((today - epoch) / 86400000);
  const seed = dayIndex * 2654435761 + (sport === 'soccer' ? 0 : 7919);
  const rng = mulberry32(seed);

  // Fisher-Yates partial shuffle to pick one
  const idx = Math.floor(rng() * players.length);
  return { player: players[idx], dayIndex: Math.abs(dayIndex) };
}

export function findPlayerByName(name, sport) {
  const players = getPlayers(sport);
  const lower = name.toLowerCase().trim();
  return players.find(
    (p) =>
      p.name.toLowerCase() === lower ||
      p.aliases.some((a) => a.toLowerCase() === lower)
  );
}

export function searchPlayers(query, sport, excludeIds = []) {
  const players = getPlayers(sport);
  const lower = query.toLowerCase().trim();
  if (!lower) return [];
  return players
    .filter((p) => {
      if (excludeIds.includes(p.id)) return false;
      return (
        p.name.toLowerCase().includes(lower) ||
        p.aliases.some((a) => a.toLowerCase().includes(lower))
      );
    })
    .slice(0, 8);
}

export function formatHeight(inches) {
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}

export function formatValue(key, value, format) {
  if (format === 'height') return formatHeight(value);
  return String(value);
}

export function evaluateGuess(guessedPlayer, targetPlayer, sport) {
  const config = SPORT_CONFIG[sport];
  const isCorrect = guessedPlayer.id === targetPlayer.id;

  const attributes = config.attributes.map((attr) => {
    const guessVal = guessedPlayer[attr.key];
    const targetVal = targetPlayer[attr.key];
    let feedback, direction;

    if (guessVal === targetVal) {
      feedback = 'correct';
    } else if (attr.numeric) {
      const diff = Math.abs(guessVal - targetVal);
      feedback = diff <= attr.closeRange ? 'close' : 'wrong';
      direction = targetVal > guessVal ? 'up' : 'down';
    } else if (config.closeRules[attr.key]) {
      feedback = config.closeRules[attr.key](guessVal, targetVal, guessedPlayer, targetPlayer);
    } else {
      feedback = 'wrong';
    }

    return {
      key: attr.key,
      label: attr.label,
      guessValue: formatValue(attr.key, guessVal, attr.format),
      feedback,
      direction,
    };
  });

  return { attributes, isCorrect, player: guessedPlayer };
}
