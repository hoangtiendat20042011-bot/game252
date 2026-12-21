(function () {
  "use strict";

  const usersKey = "game252-users";
  const currentKey = "game252-current";
  const dialog = document.getElementById("authDialog");
  const profile = document.getElementById("profileButton");
  const heroAvatar = document.getElementById("heroAvatar");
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
      heroAvatar.textContent = "G";
      return;
    }

    guest.hidden = true;
    account.hidden = false;
    const initial = user.name.charAt(0).toUpperCase();
    if (user.avatar) {
      profile.innerHTML = `<img src="${user.avatar}" alt="${user.name}">`;
      document.getElementById("accountAvatar").innerHTML = `<img src="${user.avatar}" alt="${user.name}">`;
      const image = document.createElement("img");
      image.src = user.avatar;
      image.alt = "";
      heroAvatar.replaceChildren(image);
    } else {
      profile.textContent = initial;
      document.getElementById("accountAvatar").textContent = initial;
      heroAvatar.textContent = initial;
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
    const form = event.currentTarget;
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
    form.reset();
    renderProfile();
    toast("Tạo tài khoản thành công");
  });

  document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const identity = document.getElementById("loginIdentity").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const user = users().find((item) => item.username === identity || item.email === identity);
    if (!user) return toast("Không tìm thấy tài khoản");
    const credentials = await passwordHash(password, user.salt);
    if (credentials.hash !== user.hash) return toast("Mật khẩu không chính xác");
    localStorage.setItem(currentKey, user.username);
    form.reset();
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

  document.getElementById("exportAccountsButton").addEventListener("click", () => {
    const accounts = users().map(({ name, username, email }) => ({ name, username, email }));
    if (!accounts.length) return toast("Chưa có tài khoản để xuất");

    const file = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), accounts }, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `game252-accounts-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Đã xuất ${accounts.length} tài khoản`);
  });

  document.getElementById("avatarInput").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    const user = current();
    if (!file || !user) {
      toast(!user ? "Hãy đăng nhập trước khi đổi ảnh" : "Chưa chọn ảnh");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast("Vui lòng chọn tệp ảnh");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Ảnh tối đa 5 MB");
      return;
    }

    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("read"));
        reader.readAsDataURL(file);
      });

      const imageDataUrl = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
          const size = 256;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("canvas"));
            return;
          }
          const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
          const width = image.naturalWidth * scale;
          const height = image.naturalHeight * scale;
          context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        image.onerror = () => reject(new Error("image"));
        image.src = dataUrl;
      });

      const list = users();
      const savedUser = list.find((item) => item.username === user.username);
      if (!savedUser) {
        toast("Không tìm thấy tài khoản để lưu ảnh");
        return;
      }
      savedUser.avatar = imageDataUrl;
      try {
        save(list);
      } catch {
        toast("Dung lượng trình duyệt đã đầy");
        return;
      }
      renderProfile();
      toast("Đã thay đổi ảnh đại diện");
    } catch (error) {
      toast(error.message === "canvas" ? "Trình duyệt không hỗ trợ xử lý ảnh" : "Không thể đọc ảnh đã chọn");
    } finally {
      event.target.value = "";
    }
  });

  document.getElementById("changeAvatarButton").addEventListener("click", () => {
    if (!current()) {
      toast("Hãy đăng nhập trước khi đổi ảnh");
      return;
    }
    document.getElementById("avatarInput").click();
  });

  renderProfile();
})();
