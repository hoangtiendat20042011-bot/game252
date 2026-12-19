(function () {
  "use strict";

  const usersKey = "game252-users";
  const currentKey = "game252-current";
  const dialog = document.getElementById("authDialog");
  const profile = document.getElementById("profileButton");
  let recovery = null;

  function users() {
    try {
      return JSON.parse(localStorage.getItem(usersKey) || "[]");
    } catch {
      return [];
    }
  }

  function save(usersList) {
    localStorage.setItem(usersKey, JSON.stringify(usersList));
  }

  function current() {
    const username = localStorage.getItem(currentKey);
    return users().find((user) => user.username === username) || null;
  }

  function hex(bytes) {
    return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  async function passwordHash(password, existingSalt) {
    const encoder = new TextEncoder();
    const salt = existingSalt
      ? new Uint8Array(existingSalt.match(/.{1,2}/g).map((value) => parseInt(value, 16)))
      : crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const result = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
      key,
      256
    );
    return { salt: hex(salt), hash: hex(new Uint8Array(result)) };
  }

  function toast(message) {
    const element = document.getElementById("toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(window.__game252Toast);
    window.__game252Toast = setTimeout(() => element.classList.remove("show"), 2200);
  }

  function switchTab(name) {
    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.authTab === name);
    });
    document.querySelectorAll(".auth-form").forEach((form) => {
      form.classList.toggle("active", form.dataset.authForm === name);
    });
  }

  function renderProfile() {
    const user = current();
    const guest = document.getElementById("guestAuth");
    const account = document.getElementById("accountPanel");
    if (!user) {
      guest.hidden = false;
      account.hidden = true;
      profile.textContent = "G";
      return;
    }

    guest.hidden = true;
    account.hidden = false;
    const initial = user.name.charAt(0).toUpperCase();
    if (user.avatar) {
      profile.innerHTML = `<img src="${user.avatar}" alt="${user.name}">`;
      document.getElementById("accountAvatar").innerHTML = `<img src="${user.avatar}" alt="${user.name}">`;
    } else {
      profile.textContent = initial;
      document.getElementById("accountAvatar").textContent = initial;
    }
    document.getElementById("accountName").textContent = user.name;
    document.getElementById("accountEmail").textContent = user.email;
    document.getElementById("accountGames").textContent = user.played || 0;
    document.getElementById("accountLevel").textContent = Math.max(1, Math.floor((user.played || 0) / 5) + 1);
  }

  function openAccountDialog() {
    renderProfile();
    if (!current()) switchTab("login");
    if (!dialog.open) dialog.showModal();
  }

  window.openAccountDialog = openAccountDialog;

  profile.addEventListener("click", openAccountDialog);
  document.getElementById("closeAuth").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchTab(tab.dataset.authTab));
  });
  document.querySelectorAll("[data-switch-auth]").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.switchAuth));
  });

  document.getElementById("registerForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = document.getElementById("registerName").value.trim();
    const username = document.getElementById("registerUsername").value.trim().toLowerCase();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;
    const list = users();
    if (list.some((user) => user.username === username)) return toast("Tài khoản đã tồn tại");
    if (list.some((user) => user.email === email)) return toast("Email đã được sử dụng");

    const credentials = await passwordHash(password);
    list.push({ name, username, email, salt: credentials.salt, hash: credentials.hash, played: 0 });
    save(list);
    localStorage.setItem(currentKey, username);
    event.currentTarget.reset();
    renderProfile();
    toast("Tạo tài khoản thành công");
  });

  document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const identity = document.getElementById("loginIdentity").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const user = users().find((item) => item.username === identity || item.email === identity);
    if (!user) return toast("Không tìm thấy tài khoản");
    const credentials = await passwordHash(password, user.salt);
    if (credentials.hash !== user.hash) return toast("Mật khẩu không chính xác");
    localStorage.setItem(currentKey, user.username);
    event.currentTarget.reset();
    renderProfile();
    toast(`Xin chào, ${user.name}`);
  });

  document.getElementById("recoverForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const email = document.getElementById("recoverEmail").value.trim().toLowerCase();
    const user = users().find((item) => item.email === email);
    if (!user) return toast("Không tìm thấy email trong tài khoản này");
    recovery = { username: user.username, code: String(Math.floor(100000 + Math.random() * 900000)) };
    document.getElementById("recoverEmailStep").hidden = true;
    document.getElementById("recoverCodeStep").hidden = false;
    toast(`Mã khôi phục tạm thời: ${recovery.code}`);
  });

  document.getElementById("finishRecovery").addEventListener("click", async () => {
    if (!recovery) return;
    const code = document.getElementById("recoverCode").value.trim();
    const password = document.getElementById("recoverPassword").value;
    if (code !== recovery.code) return toast("Mã khôi phục không chính xác");
    if (password.length < 8) return toast("Mật khẩu mới tối thiểu 8 ký tự");
    const list = users();
    const user = list.find((item) => item.username === recovery.username);
    if (!user) return;
    const credentials = await passwordHash(password);
    user.salt = credentials.salt;
    user.hash = credentials.hash;
    save(list);
    recovery = null;
    document.getElementById("recoverEmailStep").hidden = false;
    document.getElementById("recoverCodeStep").hidden = true;
    document.getElementById("recoverForm").reset();
    switchTab("login");
    toast("Đặt lại mật khẩu thành công");
  });

  document.getElementById("logoutButton").addEventListener("click", () => {
    localStorage.removeItem(currentKey);
    renderProfile();
    switchTab("login");
    toast("Đã đăng xuất");
  });

  document.getElementById("avatarInput").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    const user = current();
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast("Vui lòng chọn tệp ảnh");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Ảnh tối đa 5 MB");
      return;
    }

    try {
      const source = await createImageBitmap(file);
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d");
      const scale = Math.max(size / source.width, size / source.height);
      const width = source.width * scale;
      const height = source.height * scale;
      context.drawImage(source, (size - width) / 2, (size - height) / 2, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);

      const list = users();
      const savedUser = list.find((item) => item.username === user.username);
      if (!savedUser) return;
      savedUser.avatar = dataUrl;
      save(list);
      renderProfile();
      toast("Đã thay đổi ảnh đại diện");
    } catch {
      toast("Không thể đọc ảnh đã chọn");
    } finally {
      event.target.value = "";
    }
  });

  renderProfile();
})();
