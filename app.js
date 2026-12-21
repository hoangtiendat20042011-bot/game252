"use strict";

const games = [
  { name: "Tiến Lên Miền Nam", category: "Bài lá", cover: "cover-green", icon: "♠", rating: "4.9", players: "12K" },
  { name: "Neon Drift", category: "Đua xe", cover: "cover-cyan", icon: "◆", rating: "4.8", players: "8.4K" },
  { name: "Shadow Arena", category: "Hành động", cover: "cover-red", icon: "✦", rating: "4.7", players: "9.1K" },
  { name: "Puzzle Matrix", category: "Câu đố", cover: "cover-yellow", icon: "◎", rating: "4.9", players: "15K" },
  { name: "Battle Tactics", category: "Chiến thuật", cover: "cover-green", icon: "♟", rating: "4.6", players: "6.7K" },
  { name: "Rocket League Mini", category: "Thể thao", cover: "cover-cyan", icon: "⚽", rating: "4.8", players: "10K" },
  { name: "Galaxy Runner", category: "Hành động", cover: "cover-purple", icon: "▲", rating: "4.5", players: "5.3K" },
  { name: "Block Master", category: "Câu đố", cover: "cover-yellow", icon: "■", rating: "4.7", players: "11K" }
];

const gameGrid = document.getElementById("gameGrid");
const searchInput = document.getElementById("searchInput");
const gameDialog = document.getElementById("gameDialog");
let activeGameTimer = null;

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2200);
}

function renderGames() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = games.filter((game) =>
    !query || `${game.name} ${game.category}`.toLowerCase().includes(query)
  );

  gameGrid.innerHTML = visible.map((game, index) => `
    <article class="game-card" data-name="${game.name}">
      <div class="game-cover">
        <span class="game-badge">${index < 2 ? "HOT" : "NEW"}</span>
        <div class="game-cover-inner ${game.cover}">
          <span>${game.icon}</span>
        </div>
      </div>
      <div class="game-info">
        <h3>${game.name}</h3>
        <div class="game-meta">
          <span>${game.category}</span>
          <span>★ ${game.rating} · ${game.players}</span>
          <button class="play-card" aria-label="Chơi ${game.name}" data-game="${game.name}">
            <svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7V5z"/></svg>
          </button>
        </div>
      </div>
    </article>
  `).join("");

  gameGrid.querySelectorAll(".play-card").forEach((button) => {
    button.addEventListener("click", () => openGame(button.dataset.game));
  });
}

function openGame(name) {
  clearTimeout(activeGameTimer);
  const game = games.find((item) => item.name === name) || games[0];
  document.getElementById("dialogCategory").textContent = game.category;
  document.getElementById("dialogTitle").textContent = game.name;
  if (game.name === "Tiến Lên Miền Nam") {
    renderTienLenHome();
  } else {
    startTicTacToe();
  }
  gameDialog.showModal();
}

function renderTienLenHome() {
  const stage = document.getElementById("gameStage");
  stage.innerHTML = `
    <section class="tienlen-home">
      <div class="tienlen-emblem" aria-hidden="true">♠</div>
      <p class="tienlen-kicker">BÀI LÁ VIỆT NAM</p>
      <h3>TIẾN LÊN <span>MIỀN NAM</span></h3>
      <p class="tienlen-intro">Đấu với 3 người chơi máy. Chọn bài hợp lệ, chặn lượt và đánh hết 13 lá trước.</p>
      <div class="tienlen-rules">
        <span>4 người · 52 lá</span>
        <span>3♠ đi trước</span>
        <span>Đơn · đôi · sám · sảnh</span>
      </div>
      <button class="tienlen-start" type="button" data-tienlen-start>Bắt đầu chơi <span>→</span></button>
      <p class="tienlen-hint">Luật cơ bản Tiến Lên Miền Nam; không cược tiền.</p>
    </section>
  `;
  stage.querySelector("[data-tienlen-start]").addEventListener("click", startTienLen);
}

function startTienLen() {
  const stage = document.getElementById("gameStage");
  clearTimeout(activeGameTimer);
  const suits = [
    { id: "S", label: "♠", order: 0, red: false },
    { id: "C", label: "♣", order: 1, red: false },
    { id: "D", label: "♦", order: 2, red: true },
    { id: "H", label: "♥", order: 3, red: true }
  ];
  const ranks = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];
  const names = ["Bạn", "Máy 1", "Máy 2", "Máy 3"];
  const openingCardId = "0-S";
  const state = {
    hands: [[], [], [], []],
    currentPlayer: 0,
    leader: null,
    currentPlay: null,
    trickPlays: [],
    passes: 0,
    firstMove: true,
    selected: new Set(),
    winner: null,
    message: ""
  };

  function cardPower(card) {
    return card.rank * 4 + suits.find((suit) => suit.id === card.suit).order;
  }

  function sortCards(cards) {
    return cards.sort((a, b) => cardPower(a) - cardPower(b));
  }

  function cardText(card) {
    return `${ranks[card.rank]}${suits.find((suit) => suit.id === card.suit).label}`;
  }

  function cardContents(card) {
    const suit = suits.find((item) => item.id === card.suit);
    return `<span class="tl-card-rank">${ranks[card.rank]}</span><span class="tl-card-suit ${suit.red ? "red" : ""}">${suit.label}</span>`;
  }

  function cardFace(card) {
    const suit = suits.find((item) => item.id === card.suit);
    return `<span class="tl-card ${suit.red ? "red" : ""}">${cardContents(card)}</span>`;
  }

  function getCombo(cards) {
    if (!cards.length) return null;
    const sorted = sortCards([...cards]);
    if (sorted.length === 1) return { type: "single", length: 1, highCard: sorted[0] };

    const byRank = new Map();
    sorted.forEach((card) => byRank.set(card.rank, (byRank.get(card.rank) || []).concat(card)));
    if (byRank.size === 1) {
      const count = sorted.length;
      if (count === 2) return { type: "pair", length: count, highCard: sorted[count - 1] };
      if (count === 3) return { type: "triple", length: count, highCard: sorted[count - 1] };
      if (count === 4) return { type: "four-kind", length: count, highCard: sorted[count - 1] };
      return null;
    }

    const rankValues = [...byRank.keys()].sort((a, b) => a - b);
    const consecutive = rankValues.every((rank, index) => rank < 12 && (index === 0 || rank === rankValues[index - 1] + 1));
    if (consecutive && rankValues.length === sorted.length) {
      return { type: "straight", length: sorted.length, highCard: byRank.get(rankValues[rankValues.length - 1]).slice(-1)[0] };
    }

    const pairs = [...byRank.values()].every((group) => group.length === 2);
    if (pairs && sorted.length >= 6 && sorted.length % 2 === 0 && consecutive) {
      return { type: "pair-run", length: sorted.length, highCard: byRank.get(rankValues[rankValues.length - 1]).slice(-1)[0] };
    }
    return null;
  }

  function beats(candidate, previous) {
    if (!previous) return true;
    if (candidate.type === previous.type && candidate.length === previous.length) {
      return cardPower(candidate.highCard) > cardPower(previous.highCard);
    }
    if (previous.type === "single" && previous.highCard.rank === 12) {
      return candidate.type === "four-kind" || (candidate.type === "pair-run" && candidate.length === 6);
    }
    if (previous.type === "pair" && previous.highCard.rank === 12) {
      return candidate.type === "pair-run" && candidate.length >= 8;
    }
    return false;
  }

  function combinations(cards, size) {
    const results = [];
    function collect(start, selected) {
      if (selected.length === size) {
        results.push(selected);
        return;
      }
      for (let index = start; index <= cards.length - (size - selected.length); index++) {
        collect(index + 1, selected.concat(cards[index]));
      }
    }
    collect(0, []);
    return results;
  }

  function getPossiblePlays(hand) {
    const plays = [];
    const seen = new Set();
    function add(cards) {
      const combo = getCombo(cards);
      if (!combo) return;
      const key = cards.map((card) => card.id).sort().join(",");
      if (seen.has(key)) return;
      seen.add(key);
      plays.push({ cards, combo });
    }

    hand.forEach((card) => add([card]));
    const groups = new Map();
    hand.forEach((card) => groups.set(card.rank, (groups.get(card.rank) || []).concat(card)));
    groups.forEach((group) => {
      for (let size = 2; size <= Math.min(4, group.length); size++) {
        combinations(group, size).forEach(add);
      }
    });

    for (let start = 0; start < 12; start++) {
      const straight = [];
      const pairRun = [];
      for (let rank = start; rank < 12; rank++) {
        const group = groups.get(rank);
        if (!group || !group.length) break;
        straight.push(group[0]);
        if (straight.length >= 3) add([...straight]);
        if (group.length < 2) break;
        pairRun.push(group[0], group[1]);
        if (pairRun.length >= 6) add([...pairRun]);
      }
    }
    return plays;
  }

  function comboName(combo) {
    return {
      single: "lá lẻ",
      pair: "đôi",
      triple: "sám cô",
      "four-kind": "tứ quý",
      straight: "sảnh",
      "pair-run": "đôi thông"
    }[combo.type];
  }

  function render() {
    const isHumanTurn = state.currentPlayer === 0 && state.winner === null;
    const canPass = Boolean(state.currentPlay) && state.leader !== state.currentPlayer && state.winner === null;
    const opponents = [1, 2, 3].map((player) => `
      <div class="tl-opponent ${state.currentPlayer === player ? "active" : ""}">
        <strong>${names[player]}</strong>
        <span>${state.hands[player].length} lá</span>
        <div class="tl-card-backs" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>
    `).join("");
    const playedCards = state.trickPlays.length
      ? `<div class="tl-trick-log">${state.trickPlays.map((play) => `<div class="tl-last-play"><span>${names[play.player]} · ${comboName(play.combo)}</span><div>${play.cards.map(cardFace).join("")}</div></div>`).join("")}</div>`
      : '<div class="tl-empty-table">Chưa có bài trên bàn — hãy đánh một bộ hợp lệ.</div>';
    const hand = state.hands[0].map((card) => `
      <button class="tl-card-button ${suits.find((suit) => suit.id === card.suit).red ? "red" : ""} ${state.selected.has(card.id) ? "selected" : ""}" type="button" data-tl-card="${card.id}" aria-label="${cardText(card)}" aria-pressed="${state.selected.has(card.id)}" ${isHumanTurn ? "" : "disabled"}>
        ${cardContents(card)}
      </button>
    `).join("");
    const outcome = state.winner === null ? "" : state.winner === 0 ? "Bạn đã thắng ván bài!" : `${names[state.winner]} đã về nhất.`;

    stage.innerHTML = `
      <section class="tienlen-table">
        <div class="tl-opponents">${opponents}</div>
        <div class="tl-play-area">
          ${playedCards}
          <p class="tl-message" role="status" aria-live="polite">${outcome || state.message}</p>
        </div>
        <div class="tl-player">
          <div class="tl-player-heading"><strong>Bài của bạn</strong><span>${state.hands[0].length} lá · Đã chọn: <b data-tl-selected>${state.selected.size}</b></span></div>
          <div class="tl-hand">${hand}</div>
          <div class="tl-controls">
            ${state.winner === null ? `
              <button class="tl-action primary" type="button" data-tl-play ${isHumanTurn ? "" : "disabled"}>Đánh bài</button>
              <button class="tl-action" type="button" data-tl-pass ${canPass && isHumanTurn ? "" : "disabled"}>Bỏ lượt</button>
            ` : `
              <strong class="tl-result">${outcome}</strong>
              <button class="tl-action primary" type="button" data-tl-new>Ván mới</button>
              <button class="tl-action" type="button" data-tl-home>Trang chủ</button>
            `}
          </div>
        </div>
      </section>
    `;

    stage.querySelectorAll("[data-tl-card]").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.tlCard;
        if (state.selected.has(id)) state.selected.delete(id);
        else state.selected.add(id);
        button.classList.toggle("selected", state.selected.has(id));
        button.setAttribute("aria-pressed", String(state.selected.has(id)));
        stage.querySelector("[data-tl-selected]").textContent = state.selected.size;
      });
    });
    stage.querySelector("[data-tl-play]")?.addEventListener("click", playHumanCards);
    stage.querySelector("[data-tl-pass]")?.addEventListener("click", () => passTurn(0));
    stage.querySelector("[data-tl-new]")?.addEventListener("click", startTienLen);
    stage.querySelector("[data-tl-home]")?.addEventListener("click", renderTienLenHome);
  }

  function finishIfEmpty(player) {
    if (state.hands[player].length === 0) {
      state.winner = player;
      state.selected.clear();
      state.message = "";
      clearTimeout(activeGameTimer);
      return true;
    }
    return false;
  }

  function playCards(player, cards, combo) {
    const ids = new Set(cards.map((card) => card.id));
    state.hands[player] = state.hands[player].filter((card) => !ids.has(card.id));
    state.currentPlay = { player, cards, combo };
    state.trickPlays.push(state.currentPlay);
    state.leader = player;
    state.passes = 0;
    state.firstMove = false;
    state.selected.clear();
    if (!finishIfEmpty(player)) {
      state.currentPlayer = (player + 1) % 4;
      state.message = `${names[player]} đánh ${comboName(combo)}.`;
    }
    render();
    scheduleCpuTurn();
  }

  function playHumanCards() {
    if (state.currentPlayer !== 0 || state.winner !== null) return;
    const cards = state.hands[0].filter((card) => state.selected.has(card.id));
    if (!cards.length) {
      state.message = "Hãy chọn lá bài muốn đánh.";
      render();
      return;
    }
    const combo = getCombo(cards);
    if (!combo) {
      state.message = "Bộ bài chưa hợp lệ. Hãy chọn lá lẻ, đôi, sám, sảnh hoặc đôi thông.";
      render();
      return;
    }
    if (state.firstMove && !cards.some((card) => card.id === openingCardId)) {
      state.message = "Lượt đầu tiên phải có lá 3♠.";
      render();
      return;
    }
    if (!beats(combo, state.currentPlay?.combo)) {
      state.message = "Bộ bài này chưa chặn được lượt đang có.";
      render();
      return;
    }
    playCards(0, cards, combo);
  }

  function passTurn(player) {
    if (!state.currentPlay || state.leader === player || state.currentPlayer !== player) return;
    state.passes++;
    if (state.passes === 3) {
      state.currentPlayer = state.leader;
      state.currentPlay = null;
      state.trickPlays = [];
      state.passes = 0;
      state.message = `${names[state.leader]} được mở lượt mới.`;
    } else {
      state.currentPlayer = (player + 1) % 4;
      state.message = `${names[player]} bỏ lượt.`;
    }
    state.selected.clear();
    render();
    scheduleCpuTurn();
  }

  function scheduleCpuTurn() {
    clearTimeout(activeGameTimer);
    if (state.winner !== null || state.currentPlayer === 0) return;
    activeGameTimer = setTimeout(playCpuTurn, 600);
  }

  function playCpuTurn() {
    const player = state.currentPlayer;
    let plays = getPossiblePlays(state.hands[player]);
    if (state.firstMove) plays = plays.filter((play) => play.cards.some((card) => card.id === openingCardId));
    if (state.currentPlay) plays = plays.filter((play) => beats(play.combo, state.currentPlay.combo));

    plays.sort((a, b) => a.cards.length - b.cards.length || cardPower(a.combo.highCard) - cardPower(b.combo.highCard));
    if (!plays.length) {
      passTurn(player);
      return;
    }
    playCards(player, plays[0].cards, plays[0].combo);
  }

  const deck = [];
  ranks.forEach((_, rank) => suits.forEach((suit) => deck.push({ id: `${rank}-${suit.id}`, rank, suit: suit.id })));
  for (let index = deck.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]];
  }
  deck.forEach((card, index) => state.hands[index % 4].push(card));
  state.hands.forEach(sortCards);
  state.currentPlayer = state.hands.findIndex((hand) => hand.some((card) => card.id === openingCardId));
  state.message = state.currentPlayer === 0
    ? "Bạn có lá 3♠ — hãy chọn bộ bài mở đầu."
    : `${names[state.currentPlayer]} có lá 3♠ và sẽ đánh trước.`;
  render();
  scheduleCpuTurn();
}

function startTicTacToe() {
  const gameStage = document.getElementById("gameStage");
  gameStage.innerHTML = '<div class="tic-game" id="ticGame"></div>';
  const stage = document.getElementById("ticGame");
  let board = Array(9).fill("");
  let finished = false;

  function winner() {
    const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    for (const [a, b, c] of lines) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    }
    return board.every(Boolean) ? "draw" : null;
  }

  function paint() {
    const result = winner();
    stage.innerHTML = board.map((value, index) =>
      `<button class="tic-cell" data-index="${index}" aria-label="Ô ${index + 1}">${value}</button>`
    ).join("") + `<div class="tic-status">${result === "draw" ? "Hòa!" : result ? `${result} chiến thắng!` : "Lượt của bạn: X"}</div>` +
      `<button class="tic-reset">Chơi lại</button>`;

    stage.querySelectorAll(".tic-cell").forEach((cell) => {
      cell.addEventListener("click", () => {
        if (finished) return;
        const index = Number(cell.dataset.index);
        if (board[index]) return;
        board[index] = "X";
        if (!winner()) {
          const empty = board.map((value, i) => value ? null : i).filter((value) => value !== null);
          if (empty.length) board[empty[Math.floor(Math.random() * empty.length)]] = "O";
        }
        finished = Boolean(winner());
        paint();
      });
    });

    stage.querySelector(".tic-reset").addEventListener("click", () => {
      board = Array(9).fill("");
      finished = false;
      paint();
    });
  }

  paint();
}

searchInput.addEventListener("input", renderGames);

document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("light");
  showToast(document.body.classList.contains("light") ? "Đã bật giao diện sáng" : "Đã bật giao diện tối");
});

document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    if (button.dataset.section === "trending") {
      showToast("Đang xem game xu hướng");
    } else if (button.dataset.section === "new") {
      showToast("Kho game mới nhất");
    }
  });
});

document.getElementById("playFeatured").addEventListener("click", () => openGame(games[0].name));
document.getElementById("sortButton").addEventListener("click", () => showToast("Đang sắp xếp theo độ nổi bật"));
document.getElementById("closeDialog").addEventListener("click", () => {
  clearTimeout(activeGameTimer);
  gameDialog.close();
});
gameDialog.addEventListener("click", (event) => {
  if (event.target === gameDialog) {
    clearTimeout(activeGameTimer);
    gameDialog.close();
  }
});

renderGames();
