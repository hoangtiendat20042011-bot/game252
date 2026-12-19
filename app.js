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

    const AUTH_USERS_KEY = "game252-users";
    const AUTH_CURRENT_KEY = "game252-current";
    const authDialog = document.getElementById("authDialog");
    const profileButton = document.getElementById("profileButton");
    let recoveryContext = null;

    function getAuthUsers() {
      try {
        return JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || "[]");
      } catch {
        return [];
      }
    }

    function saveAuthUsers(users) {
      localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
    }

    function getCurrentUser() {
      const username = localStorage.getItem(AUTH_CURRENT_KEY);
      if (!username) return null;
      return getAuthUsers().find((user) => user.username === username) || null;
    }

    function bytesToHex(bytes) {
      return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    async function hashPassword(password, saltHex) {
      const encoder = new TextEncoder();
      const salt = saltHex
        ? new Uint8Array(saltHex.match(/.{1,2}/g).map((byte) => parseInt(byte, 16)))
        : crypto.getRandomValues(new Uint8Array(16));
      const keyMaterial = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
        keyMaterial,
        256
      );
      return { salt: bytesToHex(salt), hash: bytesToHex(new Uint8Array(bits)) };
    }

    function setAuthTab(tabName) {
      document.querySelectorAll(".auth-tab").forEach((tab) =>
        tab.classList.toggle("active", tab.dataset.authTab === tabName)
      );
      document.querySelectorAll(".auth-form").forEach((form) =>
        form.classList.toggle("active", form.dataset.authForm === tabName)
      );
    }

    function renderProfile() {
      const user = getCurrentUser();
      const guestAuth = document.getElementById("guestAuth");
      const accountPanel = document.getElementById("accountPanel");

      if (!user) {
        guestAuth.hidden = false;
        accountPanel.hidden = true;
        profileButton.textContent = "G";
        profileButton.setAttribute("aria-label", "Đăng nhập hoặc đăng ký");
        return;
      }

      guestAuth.hidden = true;
      accountPanel.hidden = false;
      const initial = user.name.trim().charAt(0).toUpperCase() || "G";
      profileButton.textContent = initial;
      profileButton.setAttribute("aria-label", `Tài khoản ${user.name}`);
      document.getElementById("accountAvatar").textContent = initial;
      document.getElementById("accountName").textContent = user.name;
      document.getElementById("accountEmail").textContent = user.email;
      document.getElementById("accountGames").textContent = user.played || 0;
      document.getElementById("accountLevel").textContent = Math.max(1, Math.floor((user.played || 0) / 5) + 1);
    }

    function openAccountDialog() {
      renderProfile();
      setAuthTab("login");
      const dialog = document.getElementById("authDialog");
      if (!dialog.open) dialog.showModal();
    }

    profileButton.addEventListener("click", () => {
      renderProfile();
      setAuthTab("login");
      authDialog.showModal();
    });

    document.getElementById("closeAuth").addEventListener("click", () => authDialog.close());
    authDialog.addEventListener("click", (event) => {
      if (event.target === authDialog) authDialog.close();
    });

    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => setAuthTab(tab.dataset.authTab));
    });

    document.querySelectorAll("[data-switch-auth]").forEach((button) => {
      button.addEventListener("click", () => setAuthTab(button.dataset.switchAuth));
    });

    document.getElementById("registerForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const name = document.getElementById("registerName").value.trim();
      const username = document.getElementById("registerUsername").value.trim().toLowerCase();
      const email = document.getElementById("registerEmail").value.trim().toLowerCase();
      const password = document.getElementById("registerPassword").value;
      const users = getAuthUsers();

      if (users.some((user) => user.username === username)) {
        showToast("Tài khoản đã tồn tại");
        return;
      }
      if (users.some((user) => user.email === email)) {
        showToast("Email đã được sử dụng");
        return;
      }

      const credentials = await hashPassword(password);
      users.push({ name, username, email, salt: credentials.salt, hash: credentials.hash, played: 0 });
      saveAuthUsers(users);
      localStorage.setItem(AUTH_CURRENT_KEY, username);
      event.currentTarget.reset();
      renderProfile();
      showToast("Tạo tài khoản thành công");
    });

    document.getElementById("loginForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const identity = document.getElementById("loginIdentity").value.trim().toLowerCase();
      const password = document.getElementById("loginPassword").value;
      const user = getAuthUsers().find((item) =>
        item.username === identity || item.email === identity
      );

      if (!user) {
        showToast("Không tìm thấy tài khoản");
        return;
      }

      const credentials = await hashPassword(password, user.salt);
      if (credentials.hash !== user.hash) {
        showToast("Mật khẩu không chính xác");
        return;
      }

      localStorage.setItem(AUTH_CURRENT_KEY, user.username);
      event.currentTarget.reset();
      renderProfile();
      showToast(`Xin chào, ${user.name}`);
    });

    document.getElementById("recoverForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const email = document.getElementById("recoverEmail").value.trim().toLowerCase();
      const user = getAuthUsers().find((item) => item.email === email);

      if (!user) {
        showToast("Không tìm thấy email trong tài khoản này");
        return;
      }

      recoveryContext = {
        username: user.username,
        code: String(Math.floor(100000 + Math.random() * 900000))
      };
      document.getElementById("recoverEmailStep").hidden = true;
      document.getElementById("recoverCodeStep").hidden = false;
      showToast(`Mã khôi phục tạm thời: ${recoveryContext.code}`);
    });

    document.getElementById("finishRecovery").addEventListener("click", async () => {
      if (!recoveryContext) return;
      const code = document.getElementById("recoverCode").value.trim();
      const password = document.getElementById("recoverPassword").value;

      if (code !== recoveryContext.code) {
        showToast("Mã khôi phục không chính xác");
        return;
      }
      if (password.length < 8) {
        showToast("Mật khẩu mới tối thiểu 8 ký tự");
        return;
      }

      const users = getAuthUsers();
      const user = users.find((item) => item.username === recoveryContext.username);
      if (!user) return;
      const credentials = await hashPassword(password);
      user.salt = credentials.salt;
      user.hash = credentials.hash;
      saveAuthUsers(users);
      recoveryContext = null;
      document.getElementById("recoverEmailStep").hidden = false;
      document.getElementById("recoverCodeStep").hidden = true;
      document.getElementById("recoverForm").reset();
      setAuthTab("login");
      showToast("Đặt lại mật khẩu thành công");
    });

    document.getElementById("logoutButton").addEventListener("click", () => {
      localStorage.removeItem(AUTH_CURRENT_KEY);
      renderProfile();
      setAuthTab("login");
      showToast("Đã đăng xuất");
    });

    function openGame(name) {
      const currentUser = getCurrentUser();
      if (currentUser) {
        const users = getAuthUsers();
        const user = users.find((item) => item.username === currentUser.username);
        if (user) {
          user.played = (user.played || 0) + 1;
          saveAuthUsers(users);
          renderProfile();
        }
      }
      const game = games.find((item) => item.name === name) || games[0];
      document.getElementById("dialogCategory").textContent = game.category;
      document.getElementById("dialogTitle").textContent = game.name;
      startTicTacToe();
      gameDialog.showModal();
    }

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
