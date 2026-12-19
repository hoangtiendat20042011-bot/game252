const games = [
  { name: "Cyber Clash", category: "Hành động", cover: "cover-purple", icon: "⚔", rating: "4.9", players: "12K", playable: "tic" },
  { name: "Neon Drift", category: "Đua xe", cover: "cover-cyan", icon: "◆", rating: "4.8", players: "8.4K", playable: "tic" },
  { name: "Shadow Arena", category: "Hành động", cover: "cover-red", icon: "✦", rating: "4.7", players: "9.1K", playable: "tic" },
  { name: "Puzzle Matrix", category: "Câu đố", cover: "cover-yellow", icon: "◎", rating: "4.9", players: "15K", playable: "tic" },
  { name: "Battle Tactics", category: "Chiến thuật", cover: "cover-green", icon: "♟", rating: "4.6", players: "6.7K", playable: "tic" },
  { name: "Rocket League Mini", category: "Thể thao", cover: "cover-cyan", icon: "⚽", rating: "4.8", players: "10K", playable: "tic" },
  { name: "Galaxy Runner", category: "Hành động", cover: "cover-purple", icon: "▲", rating: "4.5", players: "5.3K", playable: "tic" },
  { name: "Block Master", category: "Câu đố", cover: "cover-yellow", icon: "■", rating: "4.7", players: "11K", playable: "tic" }
];

const gameGrid = document.getElementById("gameGrid");
const searchInput = document.getElementById("searchInput");
const gameDialog = document.getElementById("gameDialog");
let activeCategory = "Tất cả";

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
    (activeCategory === "Tất cả" || game.category === activeCategory) &&
    (!query || `${game.name} ${game.category}`.toLowerCase().includes(query))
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
  const game = games.find((item) => item.name === name) || games[0];
  document.getElementById("dialogCategory").textContent = game.category;
  document.getElementById("dialogTitle").textContent = game.name;
  startTicTacToe();
  gameDialog.showModal();
}

function startTicTacToe() {
  const stage = document.getElementById("ticGame");
  let board = Array(9).fill("");
  let finished = false;

  function winner() {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a,b,c] of lines) {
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
        const result = winner();
        if (!result) {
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

document.querySelectorAll(".category-card").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".category-card").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    activeCategory = button.dataset.category;
    renderGames();
  });
});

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
      activeCategory = "Tất cả";
      renderGames();
      showToast("Đang xem game xu hướng");
    } else if (button.dataset.section === "new") {
      showToast("Kho game mới nhất");
    } else {
      document.querySelector(".games-section").scrollIntoView({ behavior: "smooth" });
    }
  });
});

document.getElementById("exploreButton").addEventListener("click", () => {
  document.querySelector(".category-section").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("playFeatured").addEventListener("click", () => openGame(games[0].name));
document.getElementById("viewAllCategories").addEventListener("click", () => {
  activeCategory = "Tất cả";
  document.querySelectorAll(".category-card").forEach((item) => item.classList.toggle("active", item.dataset.category === "Tất cả"));
  renderGames();
});
document.getElementById("sortButton").addEventListener("click", () => showToast("Đang sắp xếp theo độ nổi bật"));
document.getElementById("closeDialog").addEventListener("click", () => gameDialog.close());
gameDialog.addEventListener("click", (event) => {
  if (event.target === gameDialog) gameDialog.close();
});

renderGames();
