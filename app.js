(() => {
  const PRODUCTS = [
    { id: "sunrise", name: "Sunrise Squeeze", desc: "Jeruk sunkist · wortel · madu", price: 28000, category: "Best seller", emoji: "🍊", color: "#f4c27e" },
    { id: "berry", name: "Berry Happy", desc: "Stroberi · pisang · yogurt", price: 32000, category: "Best seller", emoji: "🍓", color: "#e9bec0" },
    { id: "green", name: "Green Goodness", desc: "Bayam · apel hijau · nanas", price: 30000, category: "Jus buah", emoji: "🥝", color: "#bdcf99" },
    { id: "mango", name: "Mango Mellow", desc: "Mangga harum manis · jeruk", price: 29000, category: "Jus buah", emoji: "🥭", color: "#f0d48a" },
    { id: "tropic", name: "Tropic Thunder", desc: "Nanas · mangga · markisa", price: 31000, category: "Smoothie", emoji: "🍍", color: "#edd39a" },
    { id: "blue", name: "Blueberry Bliss", desc: "Blueberry · pisang · oat milk", price: 35000, category: "Smoothie", emoji: "🫐", color: "#c5c2df" },
  ];
  const STORAGE_KEY = "sari-segar-state-v1";
  const rupiah = (number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(number);
  const safeText = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const emptyState = () => ({ cart: {}, orders: [] });
  const loadState = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return emptyState();
      const cart = {};
      if (saved.cart && typeof saved.cart === "object") {
        PRODUCTS.forEach((product) => {
          const quantity = Number(saved.cart[product.id]);
          if (Number.isInteger(quantity) && quantity > 0) cart[product.id] = Math.min(quantity, 99);
        });
      }
      const orders = Array.isArray(saved.orders) ? saved.orders.filter((order) => order && typeof order.id === "string" && Array.isArray(order.items)) : [];
      return { cart, orders };
    } catch (error) {
      console.error("Tidak dapat membaca data toko dari penyimpanan browser.", error);
      return emptyState();
    }
  };
  let state = loadState();
  let activeFilter = "Semua";
  let toastTimer;
  const byId = (id) => document.getElementById(id);
  const overlay = byId("overlay");
  const cartPanel = byId("cartPanel");
  const modals = [byId("checkoutModal"), byId("historyModal"), byId("receiptModal")];
  const productById = (id) => PRODUCTS.find((product) => product.id === id);

  function showToast(message) {
    const toast = byId("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      showToast("Penyimpanan browser penuh atau tidak tersedia.");
      console.error("Gagal menyimpan data toko ke penyimpanan browser.", error);
      return false;
    }
  }

  function animateCards() {
    if (!window.gsap || !window.ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.from(".product-card", { y: 35, opacity: 0, duration: .65, stagger: .1, ease: "power2.out", scrollTrigger: { trigger: ".product-grid", start: "top 88%" } });
  }

  function renderProducts() {
    const products = activeFilter === "Semua" ? PRODUCTS : PRODUCTS.filter((product) => product.category === activeFilter);
    byId("productGrid").innerHTML = products.map((product) => `
      <article class="product-card">
        <div class="product-image" style="background:${product.color}">
          <span class="product-badge">${product.category === "Best seller" ? "✳ " : ""}${safeText(product.category.toUpperCase())}</span>
          <span class="product-art" aria-hidden="true">${product.emoji}</span>
          <button class="add-product" data-add="${product.id}" aria-label="Tambah ${safeText(product.name)} ke keranjang">+</button>
        </div>
        <div class="product-info"><div><h3>${safeText(product.name)}</h3><p>${safeText(product.desc)}</p></div><strong class="product-price">${rupiah(product.price)}</strong></div>
      </article>`).join("");
    animateCards();
  }

  function renderCart() {
    const entries = Object.entries(state.cart).filter(([id, quantity]) => productById(id) && quantity > 0);
    const count = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
    const total = entries.reduce((sum, [id, quantity]) => sum + productById(id).price * quantity, 0);
    byId("cartCount").textContent = count;
    byId("cartHeadingCount").textContent = `(${count})`;
    byId("cartSubtotal").textContent = rupiah(total);
    byId("checkoutTotal").textContent = rupiah(total);
    byId("checkoutButton").disabled = count === 0;
    byId("checkoutButton").style.opacity = count === 0 ? ".5" : "1";
    byId("cartItems").innerHTML = count ? entries.map(([id, quantity]) => {
      const product = productById(id);
      return `<article class="cart-item">
        <div class="cart-thumb" style="background:${product.color}">${product.emoji}</div>
        <div><h3>${safeText(product.name)}</h3><p>${rupiah(product.price)}</p><div class="quantity-control"><button data-quantity="${id}" data-delta="-1" aria-label="Kurangi ${safeText(product.name)}">−</button><span>${quantity}</span><button data-quantity="${id}" data-delta="1" aria-label="Tambah ${safeText(product.name)}">+</button></div></div>
        <strong class="cart-item-price">${rupiah(product.price * quantity)}</strong>
      </article>`;
    }).join("") : `<div class="cart-empty"><span>🥤</span>Keranjangmu masih kosong.<br>Yuk, pilih yang segar-segar!</div>`;
  }

  function renderHistory() {
    const sorted = [...state.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    byId("historyList").innerHTML = sorted.length ? sorted.map((order) => {
      const date = new Date(order.createdAt);
      const dateLabel = Number.isNaN(date.getTime()) ? "Tanggal tidak tersedia" : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
      const summary = order.items.map((item) => `${safeText(item.name)} × ${item.quantity}`).join(" · ");
      const customerName = safeText(order.customer?.name || "Pelanggan");
      const phone = safeText(order.customer?.phone || "");
      return `<article class="history-order"><div><h3>${customerName} <span class="order-status">· Tersimpan</span></h3><time>${dateLabel} · ${safeText(order.id)}</time></div><p>${summary}<br>${rupiah(Number(order.total) || 0)} · ${phone}</p><button class="secondary-button" data-receipt="${safeText(order.id)}">Lihat struk</button></article>`;
    }).join("") : `<div class="history-empty">Belum ada pesanan di browser ini.<br>Pesanan pertamamu menunggu di menu!</div>`;
  }

  function renderReceipt(order) {
    const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(order.createdAt));
    const customer = order.customer || {};
    byId("receiptContent").innerHTML = `
      <div class="receipt-brand"><a class="brand" href="#"><span class="brand-mark">s<span>.</span></span><span>Sari Segar<small>JUICE BAR & KITCHEN</small></span></a></div>
      <div class="receipt-meta"><div><span>No. pesanan</span><strong>${safeText(order.id)}</strong></div><div><span>Waktu</span><strong>${safeText(date)}</strong></div><div><span>Pelanggan</span><strong>${safeText(customer.name || "Pelanggan")}</strong></div><div><span>WhatsApp</span><strong>${safeText(customer.phone || "-")}</strong></div><div><span>Alamat</span><strong>${safeText(customer.address || "-")}</strong></div></div>
      <div class="receipt-products">${order.items.map((item) => `<div class="receipt-product"><span>${safeText(item.name)} × ${Number(item.quantity) || 0}</span><span>${rupiah((Number(item.price) || 0) * (Number(item.quantity) || 0))}</span></div>`).join("")}</div>
      <div class="receipt-total"><span>Total pembayaran</span><span>${rupiah(Number(order.total) || 0)}</span></div>
      <div class="receipt-thanks">Dibuat segar, khusus untukmu. Terima kasih! ♡</div>`;
  }

  function openLayer(target) {
    overlay.classList.add("open");
    document.body.classList.add("no-scroll");
    cartPanel.classList.remove("open");
    cartPanel.setAttribute("aria-hidden", "true");
    modals.forEach((modal) => {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    });
    if (target === cartPanel) {
      cartPanel.classList.add("open");
      cartPanel.setAttribute("aria-hidden", "false");
    } else {
      target.classList.add("open");
      target.setAttribute("aria-hidden", "false");
      const input = target.querySelector("input");
      if (input) setTimeout(() => input.focus(), 180);
    }
  }

  function closeLayers() {
    overlay.classList.remove("open");
    document.body.classList.remove("no-scroll");
    cartPanel.classList.remove("open");
    cartPanel.setAttribute("aria-hidden", "true");
    modals.forEach((modal) => {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    });
  }

  function setQuantity(id, next) {
    if (next > 0) state.cart[id] = Math.min(next, 99);
    else delete state.cart[id];
    persist();
    renderCart();
  }

  function makeOrderId() {
    const date = new Date();
    return `SS${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  }

  document.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add]");
    if (add) {
      const product = productById(add.dataset.add);
      if (!product) return;
      setQuantity(product.id, (state.cart[product.id] || 0) + 1);
      showToast(`${product.name} masuk keranjang!`);
      return;
    }
    const quantity = event.target.closest("[data-quantity]");
    if (quantity) {
      setQuantity(quantity.dataset.quantity, (state.cart[quantity.dataset.quantity] || 0) + Number(quantity.dataset.delta));
      return;
    }
    const receiptButton = event.target.closest("[data-receipt]");
    if (receiptButton) {
      const order = state.orders.find((entry) => entry.id === receiptButton.dataset.receipt);
      if (order) {
        renderReceipt(order);
        openLayer(byId("receiptModal"));
      }
      return;
    }
    if (event.target.closest("[data-close]")) closeLayers();
  });

  byId("openCart").addEventListener("click", () => { renderCart(); openLayer(cartPanel); });
  byId("checkoutButton").addEventListener("click", () => {
    if (!Object.keys(state.cart).length) return;
    renderCart();
    openLayer(byId("checkoutModal"));
  });
  [byId("historyNav"), byId("historyIcon"), byId("mobileHistory")].forEach((button) => button.addEventListener("click", () => { renderHistory(); openLayer(byId("historyModal")); }));
  overlay.addEventListener("click", closeLayers);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeLayers(); });
  byId("printReceipt").addEventListener("click", () => window.print());
  byId("checkoutForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    const items = Object.entries(state.cart).map(([id, quantity]) => {
      const product = productById(id);
      return product && { id, name: product.name, price: product.price, quantity };
    }).filter(Boolean);
    if (!items.length) {
      showToast("Keranjangmu kosong. Pilih jus dulu, ya.");
      closeLayers();
      return;
    }
    const order = {
      id: makeOrderId(),
      createdAt: new Date().toISOString(),
      customer: {
        name: String(formData.get("name")).trim(),
        phone: String(formData.get("phone")).trim(),
        address: String(formData.get("address")).trim(),
      },
      items,
      total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    };
    const previousCart = state.cart;
    state.orders.push(order);
    state.cart = {};
    if (!persist()) {
      state.orders.pop();
      state.cart = previousCart;
      renderCart();
      return;
    }
    renderCart();
    renderHistory();
    renderReceipt(order);
    form.reset();
    openLayer(byId("receiptModal"));
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    state = loadState();
    renderCart();
    renderHistory();
    renderProducts();
  });

  function initMotion() {
    if (!window.gsap || !window.ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.from(".hero-copy > *", { y: 24, opacity: 0, duration: .75, stagger: .12, ease: "power2.out", delay: .15 });
    gsap.from(".hero-art .fruit, .hero-art .juice-glass, .hero-art .hero-sticker", { y: 34, opacity: 0, rotate: 8, duration: .85, stagger: .1, ease: "back.out(1.4)", delay: .35 });
    gsap.utils.toArray(".parallax-layer").forEach((layer) => {
      const speed = Number(layer.dataset.speed) || .1;
      gsap.to(layer, { yPercent: speed * -150, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    });
    gsap.from(".promise-strip div", { y: 16, opacity: 0, duration: .5, stagger: .1, scrollTrigger: { trigger: ".promise-strip", start: "top 92%" } });
    gsap.from(".story-photo", { x: -40, opacity: 0, duration: .8, scrollTrigger: { trigger: ".story-section", start: "top 78%" } });
    gsap.from(".story-copy > *", { x: 30, opacity: 0, duration: .65, stagger: .12, scrollTrigger: { trigger: ".story-copy", start: "top 82%" } });
    gsap.from(".quote-section > *", { y: 20, opacity: 0, duration: .65, stagger: .12, scrollTrigger: { trigger: ".quote-section", start: "top 90%" } });
  }

  document.querySelectorAll(".filter-chip").forEach((chip) => chip.addEventListener("click", () => {
    activeFilter = chip.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((item) => item.classList.toggle("active", item === chip));
    renderProducts();
  }));
  renderProducts();
  renderCart();
  renderHistory();
  initMotion();
})();
