const draftKey = "shpala-store:catalog-draft";
let sourceVersion = typeof catalogVersion === "number" ? catalogVersion : 0;
const list = document.querySelector("#items");
const status = document.querySelector("#status");
const dialog = document.querySelector("#item-dialog");
const form = document.querySelector("#item-form");
const error = document.querySelector("#item-error");
const save = form.querySelector("[type=submit]");
const cancel = document.querySelector("#cancel");
const add = document.querySelector("#add");
const refresh = document.querySelector("#refresh");
const preview = dialog.querySelector(".editor-preview");
const fields = ["name", "category", "size", "condition", "price", "post", "availability"];
let published = products;
let items = published.slice();
let editing = -1;
let previewUrl;

try {
  const draft = JSON.parse(localStorage.getItem(draftKey));
  if (draft?.version === sourceVersion && Array.isArray(draft.items)) items = draft.items;
} catch {
  // shortcut: editing still works without browser storage, download to keep a draft.
}

function render(focusIndex) {
  list.replaceChildren();
  items.forEach((item, index) => {
    const row = document.querySelector("#editor-item").content.cloneNode(true);
    row.querySelector("img").src = item.photo;
    row.querySelector("h2").textContent = item.name;
    row.querySelector("p").textContent = [
      item.botKey ? "Из Telegram" : "",
      item.category || "Другое",
      item.size,
      item.hidden ? "Скрыто" : item.collage ? "В коллаже" : "",
    ].filter(Boolean).join(" · ");

    for (const button of row.querySelectorAll("button")) {
      const action = button.dataset.action;
      if (action === "edit") {
        button.addEventListener("click", () => openItem(index));
      } else if (action === "remove") {
        button.addEventListener("click", () => {
          if (!confirm(`Удалить «${item.name}» из черновика?`)) return;
          items.splice(index, 1);
          keepDraft(Math.min(index, items.length - 1));
        });
      } else {
        const next = index + (action === "up" ? -1 : 1);
        button.disabled = !items[next];
        button.setAttribute("aria-label", action === "up" ? "Переместить выше" : "Переместить ниже");
        button.addEventListener("click", () => {
          [items[index], items[next]] = [items[next], items[index]];
          keepDraft(next);
        });
      }
    }
    list.append(row);
  });
  if (focusIndex === undefined) return;
  const nextFocus = list.children[focusIndex]?.querySelector("[data-action=edit]") || add;
  nextFocus.focus({ preventScroll: true });
}

function keepDraft(focusIndex) {
  render(focusIndex);
  try {
    localStorage.setItem(draftKey, JSON.stringify({ version: sourceVersion, items }));
    status.textContent = "Черновик сохранён в этом браузере. Скачай каталог для публикации.";
  } catch {
    status.textContent = "Черновик открыт в этой вкладке. Скачай каталог перед закрытием.";
  }
}

function openItem(index) {
  editing = index;
  const item = items[index] || {};
  form.reset();
  error.textContent = "";
  document.querySelector("#item-title").textContent = item.name || "Новая вещь";
  save.textContent = item.name ? "Сохранить вещь" : "Добавить в подборку";
  for (const field of fields) {
    form.elements[field].value = item[field] || (field === "category" ? "Верх" : "");
  }
  form.elements.photo.required = !item.photo;
  form.elements.collage.checked = Boolean(item.collage);
  form.elements.hidden.checked = Boolean(item.hidden);
  showPreview(item.photo);
  dialog.showModal();
}

function showPreview(url) {
  preview.hidden = !url;
  const image = preview.querySelector("img");
  if (url) image.src = url;
  else image.removeAttribute("src");
}

form.elements.photo.addEventListener("change", () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  const file = form.elements.photo.files[0];
  previewUrl = file ? URL.createObjectURL(file) : undefined;
  showPreview(previewUrl || items[editing]?.photo);
});

async function compressPhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error("Выбери JPG, PNG или WebP размером до 15 МБ.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("Фото не открылось. Попробуй другой файл.");
    }
    const scale = Math.min(1, 1080 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#f6f5f0";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .78);
  } finally {
    URL.revokeObjectURL(url);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.textContent = "";
  const item = Object.fromEntries(fields.map((field) => [field, form.elements[field].value.trim()]));
  const post = item.post.match(/^https:\/\/t\.me\/(?:s\/)?shpalastorebrands\/([1-9]\d*)\/?(?:[?#].*)?$/i);
  if (!item.name || (item.post && !post)) {
    error.textContent = "Укажи название, а если добавляешь ссылку, выбери конкретный пост канала @shpalastorebrands.";
    return;
  }
  item.post = post ? `https://t.me/shpalastorebrands/${post[1]}` : "";
  item.collage = form.elements.collage.checked;
  item.hidden = form.elements.hidden.checked;

  const previous = items[editing];
  if (previous?.botKey) item.botKey = previous.botKey;
  const file = form.elements.photo.files[0];
  item.photo = previous?.photo;
  if (!file && previous?.photoBackground) item.photoBackground = previous.photoBackground;
  save.disabled = cancel.disabled = true;
  try {
    if (file) item.photo = await compressPhoto(file);
    if (!item.photo) throw new Error("Добавь фото вещи.");
    const position = editing < 0 ? items.length : editing;
    items[position] = item;
    dialog.close();
    keepDraft(position);
  } catch (reason) {
    error.textContent = reason.message;
  } finally {
    save.disabled = cancel.disabled = false;
  }
});

add.addEventListener("click", () => openItem(-1));
cancel.addEventListener("click", () => dialog.close());
dialog.addEventListener("cancel", (event) => {
  if (save.disabled) event.preventDefault();
});
dialog.addEventListener("close", () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
  showPreview();
});

document.querySelector("#reset").addEventListener("click", () => {
  if (!confirm("Сбросить правки в браузере и открыть опубликованную подборку?")) return;
  items = published.slice();
  keepDraft();
});

async function fetchPublished() {
  const response = await fetch(`products.js?catalog=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Каталог сейчас недоступен.");
  const match = (await response.text()).match(/^\s*const catalogVersion = (\d+);\s*const products = ([\s\S]+);\s*$/);
  if (!match) throw new Error("Не удалось прочитать каталог.");
  const latest = JSON.parse(match[2]);
  if (!Array.isArray(latest) || latest.some((item) => typeof item?.name !== "string" || typeof item?.photo !== "string")) {
    throw new Error("Не удалось прочитать карточки.");
  }
  return { version: Number(match[1]), items: latest };
}

async function refreshPublished(manual = false) {
  refresh.disabled = true;
  try {
    const latest = await fetchPublished();
    if (dialog.open) return;
    if (latest.version !== sourceVersion) {
      if (JSON.stringify(items) !== JSON.stringify(published) &&
          (!manual || !confirm("На сайте есть новые данные. Заменить несохранённый черновик опубликованной подборкой?"))) {
        status.textContent = "На сайте есть новые карточки. Чтобы загрузить их, нажми «Обновить с сайта».";
        return;
      }
      sourceVersion = latest.version;
      published = latest.items;
      items = published.slice();
      render();
    }
    if (manual) status.textContent = "Показана актуальная подборка с сайта.";
  } catch {
    if (manual) status.textContent = "Не удалось обновить каталог. Попробуй ещё раз.";
  } finally {
    refresh.disabled = false;
  }
}

document.querySelector("#download").addEventListener("click", async () => {
  if (!refresh.hidden) {
    try {
      if ((await fetchPublished()).version !== sourceVersion) {
        status.textContent = "На сайте появился более свежий каталог. Обнови список перед выгрузкой, чтобы сохранить новые карточки.";
        return;
      }
    } catch {
      status.textContent = "Не удалось сверить каталог с сайтом. Попробуй ещё раз.";
      return;
    }
  }
  const code = `const catalogVersion = ${Date.now()};\nconst products = ${JSON.stringify(items, null, 2)};\n`;
  const file = new Blob([code], { type: "text/javascript;charset=utf-8" });
  if (file.size > 4 * 1024 * 1024) {
    status.textContent = "Каталог больше 4 МБ. Уменьши размер нескольких фото или сократи подборку.";
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "products.js";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  status.textContent = "Загрузи products.js в корень репозитория на GitHub и сохрани изменения.";
});

render();
if (location.protocol === "https:" || location.protocol === "http:") {
  refresh.hidden = false;
  refresh.addEventListener("click", () => refreshPublished(true));
  refreshPublished();
}
