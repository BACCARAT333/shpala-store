const app = window.Telegram?.WebApp;
const active = Boolean(app && app.platform !== "unknown");
const overview = document.querySelector("#overview");
const edit = document.querySelector("#edit");
const form = document.querySelector("#admin-form");
const search = document.querySelector("#search");
const list = document.querySelector("#catalog");
const notice = document.querySelector("#notice");
const confirmation = document.querySelector("#remove");
const fields = ["name", "category", "size", "condition", "price", "post", "availability"];
const stock = {available: "В наличии", reserved: "Бронь", sold: "Продано"};
let items = [];
let version;
let selected;
let sending = false;

if (active) {
  app.ready();
  app.expand();
} else {
  notice.textContent = "Открой «Админку» кнопкой в чате с ботом, чтобы применить изменения.";
  document.querySelector("#new").disabled = true;
}

function send(action, extra = {}) {
  if (!active || sending) return;
  const data = JSON.stringify({admin: action, version, index: selected, ...extra});
  if (new TextEncoder().encode(data).length > 4096) {
    notice.textContent = "Сократи текст в полях карточки.";
    return;
  }
  sending = true;
  try {
    app.sendData(data);
  } catch {
    sending = false;
    notice.textContent = "Telegram не принял отправку. Попробуй ещё раз.";
  }
}

function openItem(index) {
  const item = items[index];
  selected = index;
  for (const field of fields) form.elements[field].value = item[field] || (field === "category" ? "Другое" : "");
  form.elements.hidden.checked = Boolean(item.hidden);
  form.elements.collage.checked = Boolean(item.collage);
  document.querySelector("#photo").src = item.photo;
  overview.hidden = true;
  edit.hidden = false;
  document.querySelector("#back").focus();
  document.querySelector("#save").disabled = !active;
  for (const button of edit.querySelectorAll("[data-admin]")) {
    button.disabled = !active || (button.dataset.admin === "up" && index === 0) ||
      (button.dataset.admin === "down" && index === items.length - 1);
  }
}

function render() {
  list.replaceChildren();
  const query = search.value.trim().toLocaleLowerCase("ru");
  items.forEach((item, index) => {
    if (!item.name.toLocaleLowerCase("ru").includes(query)) return;
    const row = document.querySelector("#entry").content.cloneNode(true);
    row.querySelector("img").src = item.photo;
    row.querySelector("strong").textContent = item.name;
    row.querySelector("small").textContent = [item.hidden ? "Скрыта" : stock[item.availability], item.size, item.price].filter(Boolean).join(" · ");
    row.querySelector("button").addEventListener("click", () => openItem(index));
    list.append(row);
  });
  document.querySelector("#catalog-summary").textContent = query ? `Найдено ${list.children.length} из ${items.length}` : `Карточек на сайте и в скрытых — ${items.length}`;
}

async function load() {
  try {
    const response = await fetch(`products.js?admin=${Date.now()}`, {cache: "no-store"});
    if (!response.ok) throw new Error();
    const match = (await response.text()).match(/^\s*const catalogVersion = (\d+);\s*const products = ([\s\S]+);\s*$/);
    const data = JSON.parse(match[2]);
    if (!Array.isArray(data) || data.some(item => typeof item?.name !== "string" || typeof item?.photo !== "string")) throw new Error();
    version = Number(match[1]);
    items = data;
    render();
  } catch {
    document.querySelector("#catalog-summary").textContent = "Каталог недоступен. Открой админку заново.";
  }
}

search.addEventListener("input", render);
document.querySelector("#back").addEventListener("click", () => {
  edit.hidden = true;
  overview.hidden = false;
  search.focus();
});
document.querySelector("#new").addEventListener("click", () => send("new"));
for (const button of edit.querySelectorAll("[data-admin]")) {
  button.addEventListener("click", () => {
    if (button.dataset.admin !== "ask") return send(button.dataset.admin);
    document.querySelector("#remove-name").textContent = items[selected].name;
    confirmation.showModal();
  });
}
document.querySelector("#delete").addEventListener("click", () => send("delete", {confirmed: true}));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  send("edit", {
    ...Object.fromEntries(fields.map(field => [field, form.elements[field].value.trim()])),
    hidden: form.elements.hidden.checked,
    collage: form.elements.collage.checked,
  });
});
load();
