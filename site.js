const seller = "https://t.me/Shpala_Store";
const catalogue = document.querySelector("#products");
const template = document.querySelector("#product-template");
const heroGallery = document.querySelector("#hero-gallery");
const gallery = document.querySelector("#photo-dialog");
function renderCatalogue(catalogueItems, version) {
  if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    const draftKey = "shpala-store:catalog-draft";
    try {
      const draft = JSON.parse(localStorage.getItem(draftKey));
      if (draft?.version === version && Array.isArray(draft.items)) catalogueItems = draft.items;
    } catch {
      // shortcut: show the saved catalogue when browser storage is unavailable.
    }
    window.addEventListener("storage", (event) => {
      if (event.key === draftKey) location.reload();
    });
  }
  const visibleProducts = catalogueItems.filter((item) => !item.hidden);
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
    let filterAnimation;

    function applyFilter(button, category, animate = true) {
      for (const option of filters.children) {
        option.setAttribute("aria-pressed", option === button);
      }
      let shown = 0;
      for (const card of cards) {
        const visible = category === "" || card.dataset.category === category;
        card.hidden = !visible;
        if (visible) shown += 1;
      }
      count.textContent = `Показано ${shown} из ${cards.length}`;
      if (animate && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
        filterAnimation?.cancel();
        filterAnimation = catalogue.animate(
          [{ opacity: 0.76, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
          { duration: 240, easing: "ease-out" },
        );
      }
    }

    for (const category of ["", ...categories]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter";
      button.textContent = category || "Все вещи";
      button.addEventListener("click", () => applyFilter(button, category));
      filters.append(button);
    }
    applyFilter(filters.firstElementChild, "", false);
    tools.hidden = false;
  }

  document.querySelector(".catalog-empty").hidden = visibleProducts.length > 0;

  const featured = [
    ...visibleProducts.filter((item) => item.collage),
    ...visibleProducts.filter((item) => !item.collage),
  ].slice(0, 3);
  heroGallery.dataset.count = featured.length;
  for (const [index, item] of featured.entries()) {
    const frame = document.createElement("div");
    const photo = new Image();
    photo.src = item.photo;
    photo.alt = "";
    photo.decoding = "async";
    if (index === 0) photo.fetchPriority = "high";
    frame.className = "hero-image";
    if (item.photoBackground) {
      frame.style.backgroundColor = item.photoBackground;
      frame.classList.add("hero-image--original");
    }
    frame.append(photo);
    heroGallery.append(frame);
  }
}

// Use a fresh URL because the host caches catalogue responses between updates.
const catalogueScript = document.createElement("script");
catalogueScript.src = location.protocol === "file:" ? "products.js" : `products.js?catalog=${Date.now()}`;
catalogueScript.addEventListener("load", () => {
  if (typeof products !== "undefined" && Array.isArray(products)) {
    renderCatalogue(products, typeof catalogVersion === "number" ? catalogVersion : 0);
  } else {
    document.querySelector(".catalog-empty").hidden = false;
  }
});
catalogueScript.addEventListener("error", () => {
  document.querySelector(".catalog-empty").hidden = false;
});
document.head.append(catalogueScript);

if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      entry.target.animate(
        [{ opacity: 0.65, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
        { duration: 500, easing: "cubic-bezier(.22, 1, .36, 1)" },
      );
    }
  }, { threshold: 0.2 });
  document.querySelectorAll(".section-heading, .about-copy, .order-steps").forEach((section) => reveal.observe(section));
}
