const seller = "https://t.me/Shpala_Store";
const catalogue = document.querySelector("#products");
const template = document.querySelector("#product-template");
const collage = document.querySelector("#collage");
const gallery = document.querySelector("#photo-dialog");
const visibleProducts = products.filter((item) => !item.hidden);
const availabilityLabels = { available: "В наличии", reserved: "Бронь", sold: "Продано" };

for (const item of visibleProducts) {
  const card = template.content.cloneNode(true);
  const product = card.querySelector(".product");
  const photoButton = card.querySelector(".product-photo");
  const image = photoButton.querySelector("img");
  const meta = card.querySelector(".product-meta");
  const publication = card.querySelector(".product-post");
  const contact = card.querySelector(".product-contact");

  product.dataset.category = item.category || "Другое";
  image.src = item.photo;
  image.alt = "";
  photoButton.setAttribute("aria-label", `Увеличить фото — ${item.name}`);
  photoButton.style.backgroundColor = item.photoBackground || "";
  photoButton.addEventListener("click", () => {
    gallery.querySelector("h2").textContent = item.name;
    const enlarged = gallery.querySelector("img");
    enlarged.alt = item.name;
    enlarged.src = item.photo;
    gallery.showModal();
  });

  card.querySelector("h3").textContent = item.name;
  for (const [label, value] of [["Размер", item.size], ["Состояние", item.condition]]) {
    if (!value) continue;
    const tag = document.createElement("span");
    tag.textContent = `${label}: ${value}`;
    meta.append(tag);
  }
  if (Object.hasOwn(availabilityLabels, item.availability)) {
    const stock = document.createElement("span");
    stock.className = "stock";
    stock.dataset.stock = item.availability;
    stock.textContent = availabilityLabels[item.availability];
    meta.prepend(stock);
  }
  const sold = item.availability === "sold";
  card.querySelector(".product-price").textContent = item.price || "Уточнить цену";
  card.querySelector(".product-price").hidden = sold && !item.price;
  publication.hidden = !item.post;
  if (item.post) publication.href = item.post;
  publication.setAttribute("aria-label", `Смотреть публикацию — ${item.name}`);
  const question = sold ? `есть ли что-нибудь похожее на «${item.name}»` :
    `есть ли в наличии «${item.name}»${item.price ? "" : " и сколько стоит эта вещь"}`;
  const message = new URLSearchParams({
    text: `Здравствуйте! Подскажите, пожалуйста, ${question}?${item.post ? ` ${item.post}` : ""}`,
  });
  contact.href = `${seller}?${message}`;
  const contactLabel = sold ? "Спросить о похожем" : "Уточнить наличие";
  contact.firstElementChild.textContent = contactLabel;
  contact.setAttribute("aria-label", `${contactLabel} — ${item.name}`);
  catalogue.append(card);
}

const cards = [...catalogue.children];
const categories = [...new Set(cards.map((card) => card.dataset.category))];
if (categories.length > 1) {
  const tools = document.querySelector("#catalog-tools");
  const filters = tools.querySelector(".filters");
  const count = tools.querySelector(".catalog-count");

  function applyFilter(button, category) {
    for (const option of filters.children) {
      option.setAttribute("aria-pressed", option === button);
    }
    for (const card of cards) {
      card.hidden = category !== "" && card.dataset.category !== category;
    }
    count.textContent = `Показано ${cards.filter((card) => !card.hidden).length} из ${cards.length}`;
  }

  for (const category of ["", ...categories]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter";
    button.textContent = category || "Все вещи";
    button.addEventListener("click", () => applyFilter(button, category));
    filters.append(button);
  }
  applyFilter(filters.firstElementChild, "");
  tools.hidden = false;
}

document.querySelector(".catalog-empty").hidden = visibleProducts.length > 0;

const featured = [
  ...visibleProducts.filter((item) => item.collage),
  ...visibleProducts.filter((item) => !item.collage),
].slice(0, 3);
collage.dataset.count = featured.length;
for (const item of featured) {
  const frame = document.createElement("div");
  const photo = new Image();
  photo.src = item.photo;
  photo.alt = "";
  photo.decoding = "async";
  frame.className = "collage-frame";
  frame.append(photo);
  collage.querySelector(".collage-photos").append(frame);
}

if (matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  const scene = collage.querySelector(".collage-scene");
  collage.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const { left, top, width, height } = collage.getBoundingClientRect();
    scene.style.setProperty("--turn-x", `${(0.5 - (event.clientY - top) / height) * 12}deg`);
    scene.style.setProperty("--turn-y", `${((event.clientX - left) / width - 0.5) * 14}deg`);
  });
  collage.addEventListener("pointerleave", () => scene.removeAttribute("style"));
}
