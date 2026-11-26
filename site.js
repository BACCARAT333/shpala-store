const seller = "https://t.me/Shpala_Store";
const catalogue = document.querySelector("#products");
const template = document.querySelector("#product-template");
const collage = document.querySelector("#collage");

for (const item of products) {
  const card = template.content.cloneNode(true);
  const image = card.querySelector("img");
  const meta = card.querySelector(".product-meta");
  const publication = card.querySelector(".product-post");
  const contact = card.querySelector(".product-contact");

  image.src = item.photo;
  image.alt = item.name;
  if (item.photoBackground) {
    card.querySelector(".product-photo").style.backgroundColor = item.photoBackground;
  }

  card.querySelector("h3").textContent = item.name;
  for (const [label, value] of [["Размер", item.size], ["Состояние", item.condition]]) {
    if (!value) continue;
    const tag = document.createElement("span");
    tag.textContent = `${label}: ${value}`;
    meta.append(tag);
  }
  card.querySelector(".product-price").textContent = item.price || "Уточнить цену";
  publication.href = item.post;
  publication.setAttribute("aria-label", `Смотреть публикацию — ${item.name}`);
  const message = new URLSearchParams({
    text: `Здравствуйте! Подскажите, пожалуйста, есть ли в наличии «${item.name}» и какая цена? ${item.post}`,
  });
  contact.href = `${seller}?${message}`;
  contact.setAttribute("aria-label", `Уточнить наличие — ${item.name}`);
  catalogue.append(card);
}

for (const item of products.filter((product) => product.collage).slice(0, 3)) {
  const frame = document.createElement("div");
  const photo = new Image();
  photo.src = item.photo;
  photo.alt = "";
  photo.decoding = "async";
  frame.className = "collage-frame";
  frame.append(photo);
  collage.append(frame);
}
