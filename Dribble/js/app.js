import {
  getDailyPlayer,
  evaluateGuess,
  searchPlayers,
  findPlayerByName,
  SPORT_CONFIG,
  MAX_GUESSES,
  getPlayers,
} from './game.js';
import { saveGameState, loadGameState, saveStats } from './storage.js';
import { generateShareText, copyToClipboard } from './share.js';
import { renderGrid, setupAutocomplete, renderGameEnd, showToast, hideModal } from './ui.js';

// State
let state = {
  sport: 'soccer',
  targetPlayer: null,
  dayIndex: 0,
  guesses: [],
  gameOver: false,
  won: false,
};

// DOM refs
const searchInput = document.getElementById('search-input');
const dropdown = document.getElementById('autocomplete-dropdown');
const gridContainer = document.getElementById('grid-container');
const guessCounter = document.getElementById('guess-counter');
const modal = document.getElementById('modal');
const tabs = document.querySelectorAll('.tab');

function init() {
  setupTabs();
  setupAutocomplete(searchInput, dropdown, handleGuess, getMatches);
  modal.querySelector('.modal-backdrop').addEventListener('click', () => hideModal(modal));
  loadGame(state.sport);
}

function setupTabs() {
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const sport = tab.dataset.sport;
      if (sport === state.sport) return;
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      state.sport = sport;
      loadGame(sport);
    });
  });
}

function loadGame(sport) {
  const { player, dayIndex } = getDailyPlayer(sport);
  state.targetPlayer = player;
  state.dayIndex = dayIndex;
  state.guesses = [];
  state.gameOver = false;
  state.won = false;

  // Set grid columns based on sport
  const cols = SPORT_CONFIG[sport].attributes.length;
  document.documentElement.style.setProperty('--cols', cols);

  // Restore saved state
  const saved = loadGameState(sport);
  if (saved) {
    const players = getPlayers(sport);
    saved.guesses.forEach((id) => {
      const p = players.find((pl) => pl.id === id);
      if (p) {
        const result = evaluateGuess(p, state.targetPlayer, sport);
        state.guesses.push(result);
      }
    });
    state.gameOver = saved.gameOver;
    state.won = saved.won;
  }

  renderUI();

  if (state.gameOver) {
    searchInput.disabled = true;
    setTimeout(() => {
      showEndModal();
    }, 500);
  } else {
    searchInput.disabled = false;
    searchInput.value = '';
    searchInput.focus();
  }
}

function getMatches(query) {
  const excludeIds = state.guesses.map((g) => g.player.id);
  return searchPlayers(query, state.sport, excludeIds);
}

function handleGuess(player) {
  if (state.gameOver) return;

  // Check if already guessed
  if (state.guesses.some((g) => g.player.id === player.id)) {
    showToast('Already guessed!');
    return;
  }

  const result = evaluateGuess(player, state.targetPlayer, state.sport);
  state.guesses.push(result);

  if (result.isCorrect) {
    state.won = true;
    state.gameOver = true;
    saveGameState(state.sport, state);
    saveStats(state.sport, true, state.guesses.length);
    renderUI();
    searchInput.disabled = true;
    setTimeout(() => showEndModal(), 800);
    return;
  }

  if (state.guesses.length >= MAX_GUESSES) {
    state.gameOver = true;
    saveGameState(state.sport, state);
    saveStats(state.sport, false, state.guesses.length);
    renderUI();
    searchInput.disabled = true;
    setTimeout(() => showEndModal(), 800);
    return;
  }

  saveGameState(state.sport, state);
  renderUI();
  searchInput.value = '';
  searchInput.focus();
}

function renderUI() {
  const config = SPORT_CONFIG[state.sport];
  renderGrid(state.guesses, config, gridContainer);
  guessCounter.textContent = `${state.guesses.length} / ${MAX_GUESSES}`;
}

function showEndModal() {
  renderGameEnd(
    modal,
    state.won,
    state.guesses,
    state.targetPlayer,
    state.dayIndex,
    MAX_GUESSES,
    state.sport,
    handleShare
  );
}

async function handleShare() {
  const text = generateShareText(state.sport, state.dayIndex, state.guesses, state.won, MAX_GUESSES);
  const success = await copyToClipboard(text);
  if (success) {
    showToast('Copied to clipboard!');
  } else {
    showToast('Failed to copy');
  }
}

document.addEventListener('DOMContentLoaded', init);
