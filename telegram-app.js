const telegramApp = window.Telegram?.WebApp;
const draft = new URLSearchParams(location.search).get("draft");
const canPublish = /^[a-zA-Z0-9_-]{16}$/.test(draft || "") && Boolean(telegramApp && telegramApp.platform !== "unknown");
const form = document.querySelector("#card-form");
const preview = document.querySelector("#app-preview");
const fields = ["name", "category", "size", "condition", "price", "post"];
const labels = {category: "Категория", size: "Размер", condition: "Состояние", price: "Цена", post: "Публикация"};
const publishButton = document.querySelector("#publish");
const status = document.querySelector("#publish-status");
let payload;

if (canPublish) {
  telegramApp.ready();
  telegramApp.expand();
  document.querySelector("#app-entry").textContent = "Фото уже в чате. Заполни карточку перед публикацией.";
  try {
    const saved = JSON.parse(localStorage.getItem("shpala:mini-app-draft"));
    if (saved?.draft === draft) {
      for (const field of fields) form.elements[field].value = saved[field] || "";
      if (saved.price || saved.post) form.querySelector("details").open = true;
    }
  } catch {
    // shortcut: if storage is blocked, fields remain available until the app closes.
  }
} else {
  document.querySelector("#app-status").textContent = "Для публикации пришли фото @SHPALAstore_bot и открой форму кнопкой «Заполнить карточку».";
  publishButton.disabled = true;
}

form.addEventListener("input", () => {
  form.elements.name.setCustomValidity("");
  form.elements.post.setCustomValidity("");
  if (!canPublish) return;
  try {
    localStorage.setItem("shpala:mini-app-draft", JSON.stringify({draft, ...Object.fromEntries(new FormData(form))}));
  } catch {
    // Browsers may block local storage; the preview and publication still work.
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  payload = Object.fromEntries(fields.map((field) => [field, form.elements[field].value.trim()]));
  if (!payload.name) {
    form.elements.name.setCustomValidity("Укажи название вещи.");
    form.elements.name.reportValidity();
    return;
  }
  if (payload.post && !/^https:\/\/t\.me\/(?:s\/)?shpalastorebrands\/[1-9]\d*\/?(?:[?#].*)?$/i.test(payload.post)) {
    form.querySelector("details").open = true;
    form.elements.post.setCustomValidity("Укажи ссылку на пост канала @shpalastorebrands.");
    form.elements.post.reportValidity();
    return;
  }
  preview.querySelector("h3").textContent = payload.name;
  const list = preview.querySelector("dl");
  list.replaceChildren();
  for (const [name, label] of Object.entries(labels)) {
    const value = payload[name] || (name === "price" ? "Уточнить цену" : "");
    if (!value) continue;
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    list.append(row);
  }
  status.textContent = canPublish ? "" : "Открой форму из чата с ботом, чтобы опубликовать вещь.";
  preview.showModal();
});

publishButton.addEventListener("click", () => {
  if (!canPublish || !payload) return;
  const data = JSON.stringify({draft, ...payload});
  if (new TextEncoder().encode(data).length > 4096) {
    status.textContent = "Карточка слишком длинная. Сократи поля.";
    return;
  }
  publishButton.disabled = true;
  status.textContent = "Отправляем карточку боту…";
  try {
    telegramApp.sendData(data);
  } catch {
    publishButton.disabled = false;
    status.textContent = "Telegram не принял отправку. Попробуй ещё раз.";
  }
});
