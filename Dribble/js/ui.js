import { formatHeight } from './game.js';

let toastTimeout = null;

export function renderGrid(guesses, config, container) {
  container.innerHTML = '';

  if (guesses.length === 0) return;

  const table = document.createElement('div');
  table.className = 'guess-grid';

  // Header row
  const header = document.createElement('div');
  header.className = 'guess-row guess-header';
  const playerHeader = document.createElement('div');
  playerHeader.className = 'guess-cell header-cell';
  playerHeader.textContent = 'Player';
  header.appendChild(playerHeader);
  config.attributes.forEach((attr) => {
    const cell = document.createElement('div');
    cell.className = 'guess-cell header-cell';
    cell.textContent = attr.label;
    header.appendChild(cell);
  });
  table.appendChild(header);

  // Guess rows
  guesses.forEach((guess, rowIdx) => {
    const row = document.createElement('div');
    row.className = 'guess-row';
    row.style.animationDelay = `${rowIdx * 0.05}s`;

    // Player name cell
    const nameCell = document.createElement('div');
    nameCell.className = `guess-cell name-cell ${guess.isCorrect ? 'correct' : ''}`;
    nameCell.textContent = guess.player.name;
    row.appendChild(nameCell);

    // Attribute cells
    guess.attributes.forEach((attr, colIdx) => {
      const cell = document.createElement('div');
      cell.className = `guess-cell ${attr.feedback}`;
      cell.style.animationDelay = `${colIdx * 0.1}s`;

      let display = attr.guessValue;
      if (attr.direction) {
        display += attr.direction === 'up' ? ' ↑' : ' ↓';
      }
      cell.textContent = display;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });

  container.appendChild(table);
}

export function setupAutocomplete(input, dropdown, onSelect, getMatches) {
  let selectedIdx = -1;
  let currentMatches = [];

  function render(matches) {
    currentMatches = matches;
    selectedIdx = -1;
    dropdown.innerHTML = '';
    if (matches.length === 0) {
      dropdown.classList.remove('visible');
      return;
    }
    dropdown.classList.add('visible');
    matches.forEach((player, idx) => {
      const item = document.createElement('div');
      item.className = 'autocomplete-item';
      item.textContent = player.name;
      item.addEventListener('mousedown', (e) => {
        e.preventDefault();
        onSelect(player);
        input.value = '';
        dropdown.classList.remove('visible');
      });
      dropdown.appendChild(item);
    });
  }

  let debounceTimer;
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const matches = getMatches(input.value);
      render(matches);
    }, 150);
  });

  input.addEventListener('keydown', (e) => {
    if (!dropdown.classList.contains('visible')) {
      if (e.key === 'Enter') {
        const matches = getMatches(input.value);
        if (matches.length === 1) {
          onSelect(matches[0]);
          input.value = '';
          dropdown.classList.remove('visible');
          e.preventDefault();
        }
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = Math.min(selectedIdx + 1, currentMatches.length - 1);
      updateSelection();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = Math.max(selectedIdx - 1, 0);
      updateSelection();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIdx >= 0) {
        onSelect(currentMatches[selectedIdx]);
      } else if (currentMatches.length > 0) {
        onSelect(currentMatches[0]);
      }
      input.value = '';
      dropdown.classList.remove('visible');
    } else if (e.key === 'Escape') {
      dropdown.classList.remove('visible');
    }
  });

  input.addEventListener('blur', () => {
    setTimeout(() => dropdown.classList.remove('visible'), 200);
  });

  function updateSelection() {
    const items = dropdown.querySelectorAll('.autocomplete-item');
    items.forEach((item, idx) => {
      item.classList.toggle('selected', idx === selectedIdx);
    });
  }
}

export function showModal(modal) {
  modal.classList.add('visible');
}

export function hideModal(modal) {
  modal.classList.remove('visible');
}

export function renderGameEnd(modal, won, guesses, targetPlayer, dayIndex, maxGuesses, sport, onShare) {
  const content = modal.querySelector('.modal-content');
  const sportLabel = sport === 'soccer' ? 'Soccer' : 'Basketball';

  let html = `<button class="modal-close" id="modal-close">&times;</button>`;

  if (won) {
    html += `<h2>You got it!</h2>`;
    html += `<p class="result-text">${sportLabel} #${dayIndex} — ${guesses.length}/${maxGuesses}</p>`;
  } else {
    html += `<h2>Better luck tomorrow!</h2>`;
    html += `<p class="result-text">The answer was <strong>${targetPlayer.name}</strong></p>`;
  }

  // Player details
  html += `<div class="target-details">`;
  if (sport === 'soccer') {
    html += `<span>${targetPlayer.club}</span>`;
    html += `<span>${targetPlayer.league}</span>`;
    html += `<span>${targetPlayer.position}</span>`;
    html += `<span>${targetPlayer.nationality}</span>`;
    html += `<span>Age ${targetPlayer.age}</span>`;
    html += `<span>#${targetPlayer.jerseyNumber}</span>`;
  } else {
    html += `<span>${targetPlayer.team}</span>`;
    html += `<span>${targetPlayer.conference}</span>`;
    html += `<span>${targetPlayer.position}</span>`;
    html += `<span>${formatHeight(targetPlayer.height)}</span>`;
    html += `<span>Age ${targetPlayer.age}</span>`;
    html += `<span>#${targetPlayer.jerseyNumber}</span>`;
  }
  html += `</div>`;

  // Stats
  html += `<button class="share-btn" id="share-btn">Share Result</button>`;

  // Countdown
  html += `<p class="countdown-label">Next puzzle in</p>`;
  html += `<p class="countdown" id="countdown"></p>`;

  content.innerHTML = html;

  // Wire share button
  document.getElementById('share-btn').addEventListener('click', onShare);

  // Wire close button
  document.getElementById('modal-close').addEventListener('click', () => hideModal(modal));

  // Countdown timer
  updateCountdown();
  const interval = setInterval(updateCountdown, 1000);

  function updateCountdown() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const diff = tomorrow - now;
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const el = document.getElementById('countdown');
    if (el) {
      el.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    } else {
      clearInterval(interval);
    }
  }

  showModal(modal);
}

export function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('visible'), 2000);
}
