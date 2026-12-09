(() => {
  const JUICES = [
    { id: "sunrise", name: "Sunrise Squeeze", desc: "Jeruk sunkist · wortel · madu alami", price: 28000, category: "Immunity", emoji: "🍊", image: "assets/juice-citrus.jpg", color: "#f4c27e", size: "250 ml", stock: 12, bestSeller: true, ingredients: "Jeruk sunkist, wortel, nanas.", calories: "118 kkal", sugar: "18 g alami", benefit: "Sumber vitamin C", storage: "Simpan 2–4°C, nikmati maksimal 3 hari." },
    { id: "berry", name: "Berry Happy", desc: "Stroberi · blueberry · apel", price: 32000, category: "Skin Glow", emoji: "🍓", image: "assets/juice-berry.jpg", color: "#e9bec0", size: "250 ml", stock: 3, bestSeller: true, ingredients: "Stroberi, blueberry, apel merah.", calories: "126 kkal", sugar: "19 g alami", benefit: "Antioksidan dari buah", storage: "Simpan 2–4°C, nikmati maksimal 3 hari." },
    { id: "green", name: "Green Goodness", desc: "Bayam · apel hijau · nanas", price: 30000, category: "Detox", emoji: "🥬", image: "assets/juice-mix.jpg", color: "#bdcf99", size: "250 ml", stock: 2, bestSeller: true, ingredients: "Bayam, apel hijau, nanas, lemon.", calories: "96 kkal", sugar: "14 g alami", benefit: "Serat dan sayuran hijau", storage: "Simpan 2–4°C, nikmati maksimal 3 hari." },
    { id: "mango", name: "Mango Mellow", desc: "Mangga harum manis · jeruk", price: 29000, category: "Kids", emoji: "🥭", image: "assets/juice-mango.jpg", color: "#f0d48a", size: "250 ml", stock: 0, ingredients: "Mangga harum manis, jeruk.", calories: "132 kkal", sugar: "21 g alami", benefit: "Vitamin A dari mangga", storage: "Simpan 2–4°C, nikmati maksimal 3 hari." },
    { id: "tropic", name: "Tropic Thunder", desc: "Nanas · mangga · markisa", price: 31000, category: "Energy", emoji: "🍍", image: "assets/juice-orange.jpg", color: "#edd39a", size: "250 ml", stock: 8, ingredients: "Nanas, mangga, markisa.", calories: "121 kkal", sugar: "17 g alami", benefit: "Buah tropis sumber energi", storage: "Simpan 2–4°C, nikmati maksimal 3 hari." },
    { id: "blue", name: "Blueberry Bliss", desc: "Blueberry · pisang · oat milk", price: 35000, category: "Kids", emoji: "🫐", image: "assets/juice-mix.jpg", color: "#c5c2df", size: "250 ml", stock: 6, ingredients: "Blueberry, pisang, oat milk.", calories: "154 kkal", sugar: "16 g alami", benefit: "Serat dari buah dan oat", storage: "Simpan 2–4°C, nikmati maksimal 2 hari." },
  ];
  const EXTRAS = [
    { id: "plan3", name: "Fresh Start · 3 hari", desc: "6 botol · 250 ml", price: 459000, emoji: "🍏", color: "#d9e8bc", stock: 20, size: "Paket 3 hari" },
    { id: "plan7", name: "Full Reset · 7 hari", desc: "14 botol · 250 ml", price: 999000, emoji: "🍋", color: "#e9edbd", stock: 20, size: "Paket 7 hari" },
    { id: "cooler", name: "Cooler bag", desc: "Jaga jus tetap dingin", price: 8000, emoji: "🧊", color: "#c8dce2", stock: 30, size: "1 buah" },
  ];
  const PRODUCTS = [...JUICES, ...EXTRAS];
  const STORAGE_KEY = "sari-segar-state-v1";
  const FREE_SHIPPING_MINIMUM = 75000;
  const CUTOFF_HOUR = 14;
  const WHATSAPP_BUSINESS_NUMBER = "";
  const rupiah = (number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(number || 0);
  const safeText = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const byId = (id) => document.getElementById(id);
  const emptyCheckout = () => ({ step: 0, name: "", phone: "", address: "", area: "", deliveryMethod: "Same-Day Delivery", kitchenNote: "", courierNote: "", deliveryDate: "", deliverySlot: "", paymentMethod: "QRIS", latitude: "", longitude: "" });
  const initialStock = () => Object.fromEntries(PRODUCTS.map((product) => [product.id, product.stock]));
  const emptyState = () => ({ cart: {}, orders: [], checkout: emptyCheckout(), stock: initialStock(), reminders: [], coupon: "", theme: "light" });
  const productById = (id) => PRODUCTS.find((product) => product.id === id);
  const overlay = byId("overlay");
  const cartPanel = byId("cartPanel");
  const modals = ["detailModal", "checkoutModal", "quizModal", "historyModal", "receiptModal"].map(byId);
  let state;
  let activeFilter = "Semua";
  let receiptTimer = null;
  let toastTimer = null;
  let checkoutBusy = false;
  let entrancePlayed = false;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return emptyState();
      const base = emptyState();
      const cart = {};
      if (saved.cart && typeof saved.cart === "object") {
        Object.entries(saved.cart).forEach(([key, value]) => {
          if (typeof value === "number") {
            if (productById(key) && value > 0) cart[key] = { productId: key, quantity: Math.min(Math.floor(value), 99), options: {} };
            return;
          }
          if (!value || !productById(value.productId) || !Number.isInteger(Number(value.quantity)) || Number(value.quantity) < 1) return;
          cart[key] = { productId: value.productId, quantity: Math.min(Number(value.quantity), 99), options: value.options && typeof value.options === "object" ? value.options : {} };
        });
      }
      const stock = { ...base.stock };
      if (saved.stock && typeof saved.stock === "object") {
        PRODUCTS.forEach((product) => {
          const amount = Number(saved.stock[product.id]);
          if (Number.isInteger(amount) && amount >= 0) stock[product.id] = amount;
        });
      }
      return {
        cart,
        orders: Array.isArray(saved.orders) ? saved.orders.filter((order) => order && typeof order.id === "string" && Array.isArray(order.items)) : [],
        checkout: { ...base.checkout, ...(saved.checkout && typeof saved.checkout === "object" ? saved.checkout : {}) },
        stock,
        reminders: Array.isArray(saved.reminders) ? saved.reminders.filter((id) => typeof id === "string") : [],
        coupon: typeof saved.coupon === "string" ? saved.coupon : "",
        theme: saved.theme === "dark" ? "dark" : "light",
      };
    } catch (error) {
      console.error("Tidak dapat membaca data Sari Segar dari penyimpanan browser.", error);
      return emptyState();
    }
  }

  state = loadState();

  function showToast(message) {
    const toast = byId("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      showToast("Data belum tersimpan. Periksa ruang penyimpanan browser.");
      console.error("Gagal menyimpan data Sari Segar.", error);
      return false;
    }
  }

  function stockFor(id) {
    return Number.isInteger(state.stock[id]) ? state.stock[id] : productById(id)?.stock || 0;
  }

  function linePrice(line) {
    const booster = line.options?.booster;
    const extra = booster === "ginger" ? 4000 : booster === "chia" ? 5000 : 0;
    const size = line.options?.size;
    const sizeExtra = size === "500 ml" ? 18000 : size === "1 L" ? 62000 : 0;
    return (productById(line.productId)?.price || 0) + extra + sizeExtra;
  }

  function keyFor(productId, options = {}) {
    const signature = [options.size || "", options.sweetness || "", options.ice || "", options.booster || "", options.preorder ? "preorder" : "", options.subscription ? "weekly" : ""].join("|");
    return `${productId}::${signature}`;
  }

  function describeOptions(options = {}) {
    return [
      options.size,
      options.sweetness,
      options.ice,
      options.booster && options.booster !== "none" ? `Booster ${options.booster}` : "",
      options.preorder ? "Pre-order besok" : "",
      options.subscription ? "Preferensi mingguan · tanpa auto-charge" : "",
    ].filter(Boolean);
  }

  function cartLines() {
    return Object.entries(state.cart).map(([key, line]) => ({ key, ...line, product: productById(line.productId) })).filter((line) => line.product);
  }

  function cartCount() {
    return cartLines().reduce((sum, line) => sum + line.quantity, 0);
  }

  function totals(method = state.checkout.deliveryMethod) {
    const lines = cartLines();
    const subtotal = lines.reduce((sum, line) => sum + linePrice(line) * line.quantity, 0);
    let discount = 0;
    if (state.coupon === "SEGAR10") discount = Math.min(Math.round(subtotal * .1), 25000);
    const shippingFree = subtotal >= FREE_SHIPPING_MINIMUM || state.coupon === "SEGARFREE";
    const deliveryFee = shippingFree ? 0 : method === "Instant Delivery" ? 20000 : method === "Self Pick-Up" ? 0 : 12000;
    return { subtotal, discount, deliveryFee, total: Math.max(0, subtotal - discount + deliveryFee), shippingFree };
  }

  function stockStatus(product) {
    const count = stockFor(product.id);
    if (count === 0) return { text: "Habis · preorder", className: "soldout" };
    if (count <= 3) return { text: `Terbatas · ${count} botol`, className: "limited" };
    return { text: "Tersedia", className: "" };
  }

  function animateCards() {
    if (!window.gsap || !window.ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    if (!entrancePlayed) {
      entrancePlayed = true;
      gsap.from("#bestSellerGrid .product-card", { y: 22, opacity: 0, duration: .5, stagger: .08, ease: "power2.out", scrollTrigger: { trigger: "#bestSellerGrid", start: "top 88%", once: true } });
      gsap.from("#productGrid .product-card", { y: 22, opacity: 0, duration: .5, stagger: .08, ease: "power2.out", scrollTrigger: { trigger: "#productGrid", start: "top 88%", once: true } });
      return;
    }
    gsap.fromTo("#productGrid .product-card", { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .3, stagger: .04, ease: "power2.out", clearProps: "transform,opacity" });
  }

  function productCard(product, featured = false) {
    const stock = stockStatus(product);
    const soldOut = stockFor(product.id) === 0;
    const details = `<button type="button" data-detail="${product.id}">Detail</button>`;
    const orderAction = soldOut
      ? `<button type="button" data-preorder="${product.id}">Pre-order</button><button type="button" data-remind="${product.id}">Ingatkan</button>`
      : `<button type="button" data-add="${product.id}">Tambah +</button>`;
    return `<article class="product-card ${featured ? "featured-card" : ""}">
      <div class="product-image">
        <span class="product-badge">${safeText(product.category || "Paket")}</span>
        <span class="stock-status ${stock.className}">${stock.text}</span>
        <img class="product-photo" src="${safeText(product.image)}" alt="${safeText(product.name)} cold-pressed juice" loading="lazy" decoding="async">
        <button class="add-product" type="button" data-detail="${product.id}" aria-label="Lihat detail ${safeText(product.name)}">↗</button>
      </div>
      <div class="product-info"><div><h3>${safeText(product.name)}</h3><p>${safeText(product.desc)}</p></div><strong class="product-price">${rupiah(product.price)}</strong></div>
      <div class="product-meta"><span>${safeText(product.size)}</span><span>${safeText(product.benefit || "Paket cleanse")}</span></div>
      <div class="product-actions">${details}${orderAction}</div>
    </article>`;
  }

  function renderProducts() {
    const matching = activeFilter === "Semua" ? JUICES : JUICES.filter((product) => product.category === activeFilter);
    byId("productGrid").innerHTML = matching.length ? matching.map((product) => productCard(product)).join("") : `<p class="history-empty">Belum ada menu di kategori ini.</p>`;
    byId("bestSellerGrid").innerHTML = JUICES.filter((product) => product.bestSeller).map((product) => productCard(product, true)).join("");
    animateCards();
  }

  function renderCart() {
    const lines = cartLines();
    const count = cartCount();
    const amount = totals();
    byId("cartCount").textContent = count;
    byId("cartHeadingCount").textContent = `(${count})`;
    byId("mobileCartCount").textContent = `${count} item`;
    byId("mobileCartTotal").textContent = rupiah(amount.total);
    byId("cartItems").innerHTML = lines.length ? lines.map((line) => {
      const options = describeOptions(line.options).join(" · ");
      const encodedKey = encodeURIComponent(line.key);
      return `<article class="cart-item">
        <div class="cart-thumb" style="background:${line.product.color}">${line.product.emoji}</div>
        <div><h3>${safeText(line.product.name)}</h3><p>${rupiah(linePrice(line))} · ${safeText(line.options.size || line.product.size)}</p>${options ? `<p>${safeText(options)}</p>` : ""}<div class="quantity-control"><button type="button" data-quantity="${safeText(encodedKey)}" data-delta="-1" aria-label="Kurangi">−</button><span>${line.quantity}</span><button type="button" data-quantity="${safeText(encodedKey)}" data-delta="1" aria-label="Tambah">+</button><button type="button" data-remove="${safeText(encodedKey)}" aria-label="Hapus item">Hapus</button></div></div>
        <strong class="cart-item-price">${rupiah(linePrice(line) * line.quantity)}</strong>
      </article>`;
    }).join("") : `<div class="cart-empty"><span>🥤</span>Keranjangmu masih kosong.<br>Pilih yang segar-segar, yuk!</div>`;
    byId("cartTotals").innerHTML = `<div class="total-row"><span>Subtotal</span><b>${rupiah(amount.subtotal)}</b></div>${amount.discount ? `<div class="total-row"><span>Diskon promo</span><b>−${rupiah(amount.discount)}</b></div>` : ""}<div class="total-row"><span>Estimasi ongkir</span><b>${amount.deliveryFee ? rupiah(amount.deliveryFee) : "Gratis"}</b></div><div class="total-row grand-total"><span>Total sementara</span><b>${rupiah(amount.total)}</b></div>`;
    byId("checkoutButton").disabled = count === 0;
    const progress = Math.min(100, amount.subtotal / FREE_SHIPPING_MINIMUM * 100);
    byId("shippingProgressBar").style.width = `${progress}%`;
    byId("shippingProgressCopy").textContent = amount.shippingFree ? "Yeay, pesananmu dapat gratis ongkir!" : `Tambah ${rupiah(FREE_SHIPPING_MINIMUM - amount.subtotal)} lagi untuk gratis ongkir`;
    byId("promoCode").value = state.coupon;
    byId("promoMessage").textContent = state.coupon ? `Promo ${state.coupon} aktif.` : "";
  }

  function renderDetail(productId) {
    const product = productById(productId);
    if (!product) return;
    const stock = stockStatus(product);
    const noStock = stockFor(product.id) === 0;
    const facts = product.calories ? `<div class="detail-facts"><div><b>${safeText(product.calories)}</b><span>Kalori / botol</span></div><div><b>${safeText(product.sugar)}</b><span>Gula alami</span></div><div><b>${safeText(product.benefit)}</b><span>Kebaikan</span></div></div>` : "";
    byId("detailTitle").textContent = product.name;
    byId("detailContent").innerHTML = `<div class="detail-hero"><div class="detail-art"><img src="${safeText(product.image || "assets/juice-hero.jpg")}" alt="${safeText(product.name)} cold-pressed juice" loading="lazy" decoding="async"></div><div><div class="detail-price">${rupiah(product.price)} <small>· ${safeText(product.size)}</small></div><div class="detail-stock">${stock.text}</div><p class="detail-description">${safeText(product.desc)}. Dibuat fresh saat kamu pesan, tanpa gula tambahan atau pengawet.</p>${facts}</div></div>
      <p class="detail-ingredients"><b>Komposisi:</b> ${safeText(product.ingredients || product.desc)}<br><b>Saran penyimpanan:</b> ${safeText(product.storage || "Simpan di lemari es.")}</p>
      <div class="detail-options"><label>Ukuran<select id="detailSize"><option value="250 ml">250 ml · ${rupiah(product.price)}</option><option value="500 ml">500 ml · ${rupiah(product.price + 18000)}</option><option value="1 L">1 L · ${rupiah(product.price + 62000)}</option></select></label><label>Racikan<select id="detailSweetness"><option value="Original">Original</option><option value="Extra citrus">Extra citrus</option><option value="Extra greens">Extra greens</option></select></label><label>Sajian<select id="detailIce"><option value="Dingin">Dingin</option><option value="Es terpisah">Es terpisah</option><option value="Tanpa es">Tanpa es</option></select></label><label>Booster<select id="detailBooster"><option value="none">Tanpa booster</option><option value="ginger">Jahe + Rp4.000</option><option value="chia">Chia + Rp5.000</option></select></label></div>
      ${noStock ? `<button class="primary-button" type="button" data-preorder="${product.id}">Pre-order untuk besok <span>↗</span></button>` : `<button class="primary-button" type="button" data-detail-add="${product.id}">Tambah ke keranjang <span>↗</span></button>`}
      <p class="detail-storage">Nilai gizi merupakan estimasi dan dapat bervariasi sesuai bahan.</p>`;
  }

  function openLayer(target) {
    overlay.classList.add("open");
    document.body.classList.add("no-scroll");
    cartPanel.classList.remove("open");
    cartPanel.setAttribute("aria-hidden", "true");
    modals.forEach((modal) => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); });
    target.classList.add("open");
    target.setAttribute("aria-hidden", "false");
    const focusable = target.querySelector("input,button,select,textarea");
    if (focusable) setTimeout(() => focusable.focus(), 120);
  }

  function openCart() {
    overlay.classList.add("open");
    document.body.classList.add("no-scroll");
    modals.forEach((modal) => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); });
    cartPanel.classList.add("open");
    cartPanel.setAttribute("aria-hidden", "false");
    renderCart();
  }

  function closeLayers() {
    overlay.classList.remove("open");
    document.body.classList.remove("no-scroll");
    cartPanel.classList.remove("open");
    cartPanel.setAttribute("aria-hidden", "true");
    modals.forEach((modal) => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); });
    clearInterval(receiptTimer);
  }

  function setCartQuantity(key, quantity) {
    const previous = state.cart[key];
    if (quantity <= 0) delete state.cart[key];
    else {
      const line = state.cart[key];
      const product = line && productById(line.productId);
      if (!product) return;
      const otherQuantity = cartLines().filter((entry) => entry.productId === line.productId && entry.key !== key && !entry.options.preorder).reduce((sum, entry) => sum + entry.quantity, 0);
      if (!line.options.preorder && quantity + otherQuantity > stockFor(line.productId)) {
        showToast("Stok berubah. Kurangi jumlah atau pilih pre-order.");
        return;
      }
      state.cart[key].quantity = Math.min(quantity, 99);
    }
    if (!persist()) {
      if (previous) state.cart[key] = previous;
      else delete state.cart[key];
    }
    renderCart();
  }

  function addToCart(productId, options = {}) {
    const product = productById(productId);
    if (!product) return false;
    const preorder = Boolean(options.preorder);
    if (!preorder) {
      const alreadyAdded = cartLines().filter((line) => line.productId === productId && !line.options.preorder).reduce((sum, line) => sum + line.quantity, 0);
      if (alreadyAdded >= stockFor(productId)) {
        showToast("Stok menu ini habis. Pilih pre-order untuk besok.");
        return false;
      }
    }
    const key = keyFor(productId, options);
    const old = state.cart[key];
    state.cart[key] = { productId, quantity: (old?.quantity || 0) + 1, options };
    if (!persist()) {
      if (old) state.cart[key] = old;
      else delete state.cart[key];
      return false;
    }
    renderCart();
    showToast(preorder ? "Pre-order besok masuk keranjang." : `${product.name} ditambahkan ke keranjang.`);
    return true;
  }

  function applyCoupon() {
    const code = byId("promoCode").value.trim().toUpperCase();
    if (!code) {
      if (!state.coupon) {
        byId("promoMessage").textContent = "Masukkan kode promo terlebih dahulu.";
        return;
      }
      const previous = state.coupon;
      state.coupon = "";
      if (!persist()) state.coupon = previous;
      renderCart();
      byId("promoMessage").textContent = state.coupon ? `Promo ${state.coupon} tetap aktif.` : "Promo dihapus.";
      return;
    }
    if (!["SEGAR10", "SEGARFREE"].includes(code)) {
      byId("promoMessage").textContent = `Kode tidak ditemukan. Coba SEGAR10 atau SEGARFREE.${state.coupon ? ` Promo ${state.coupon} tetap aktif.` : ""}`;
      return;
    }
    const previous = state.coupon;
    state.coupon = code;
    if (!persist()) state.coupon = previous;
    renderCart();
    byId("promoMessage").textContent = state.coupon ? `Promo ${state.coupon} berhasil dipakai!` : "";
  }

  function jakartaTimeParts() {
    return Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date()).map((part) => [part.type, part.value]));
  }

  function jakartaDateValue(addDays = 0) {
    const parts = jakartaTimeParts();
    const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) + addDays));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
  }

  function earliestDeliveryDate() {
    const nextDayRequired = Number(jakartaTimeParts().hour) >= CUTOFF_HOUR || cartLines().some((line) => line.options.preorder);
    return jakartaDateValue(nextDayRequired ? 1 : 0);
  }

  function selectedMethod() {
    return byId("checkoutForm").querySelector('[name="deliveryMethod"]:checked')?.value || "Same-Day Delivery";
  }

  function updateScheduleOptions() {
    const dateInput = byId("deliveryDate");
    const slotInput = byId("deliverySlot");
    const minDate = earliestDeliveryDate();
    dateInput.min = minDate;
    if (!dateInput.value || dateInput.value < minDate) dateInput.value = state.checkout.deliveryDate && state.checkout.deliveryDate >= minDate ? state.checkout.deliveryDate : minDate;
    const today = jakartaDateValue();
    const currentHour = Number(jakartaTimeParts().hour);
    const isToday = dateInput.value === today;
    const method = selectedMethod();
    let slots;
    if (method === "Instant Delivery") {
      slots = isToday ? ["Secepatnya · estimasi 1–2 jam"] : ["Pagi · 08.00–10.00", "Siang · 12.00–14.00", "Sore · 16.00–18.00"];
    } else {
      slots = [
        { label: "Pagi · 08.00–10.00", hour: 8 },
        { label: "Siang · 12.00–14.00", hour: 12 },
        { label: "Sore · 16.00–18.00", hour: 16 },
      ].filter((slot) => !isToday || currentHour < slot.hour - 1).map((slot) => slot.label);
    }
    const previous = state.checkout.deliverySlot;
    slotInput.innerHTML = `<option value="">Pilih sesi</option>${slots.map((slot) => `<option value="${safeText(slot)}">${safeText(slot)}</option>`).join("")}`;
    if (slots.includes(previous)) slotInput.value = previous;
    byId("cutoffNote").textContent = cartLines().some((line) => line.options.preorder)
      ? "Ada item pre-order. Tanggal pengiriman paling awal adalah besok."
      : Number(jakartaTimeParts().hour) >= CUTOFF_HOUR
      ? "Batas pemesanan hari ini telah lewat. Slot paling awal tersedia mulai besok."
      : "Pesan sebelum pukul 14.00 WIB untuk memilih slot hari ini. Slot yang sudah lewat otomatis disembunyikan.";
  }

  function updateDeliveryFields() {
    const pickup = selectedMethod() === "Self Pick-Up";
    const address = byId("customerAddress");
    const area = byId("serviceArea");
    address.required = !pickup;
    area.required = !pickup;
    address.closest("label").hidden = pickup;
    area.closest("label").hidden = pickup;
    byId("useLocation").hidden = pickup;
    byId("locationFeedback").hidden = pickup;
    updateScheduleOptions();
    renderCheckoutSummary();
  }

  function captureDraft() {
    const formData = new FormData(byId("checkoutForm"));
    state.checkout = {
      ...state.checkout,
      name: String(formData.get("name") || ""),
      phone: String(formData.get("phone") || ""),
      address: String(formData.get("address") || ""),
      area: String(formData.get("area") || ""),
      deliveryMethod: String(formData.get("deliveryMethod") || "Same-Day Delivery"),
      kitchenNote: String(formData.get("kitchenNote") || ""),
      courierNote: String(formData.get("courierNote") || ""),
      deliveryDate: String(formData.get("deliveryDate") || ""),
      deliverySlot: String(formData.get("deliverySlot") || ""),
      paymentMethod: String(formData.get("paymentMethod") || "QRIS"),
      step: Number(state.checkout.step) || 0,
    };
    persist();
  }

  function restoreDraft() {
    const form = byId("checkoutForm");
    const values = state.checkout;
    const resumeStep = Math.max(0, Math.min(3, Number(values.step) || 0));
    ["name", "phone", "address", "area", "kitchenNote", "courierNote", "deliveryDate", "deliverySlot"].forEach((key) => {
      const input = form.elements.namedItem(key);
      if (input && values[key]) input.value = values[key];
    });
    ["deliveryMethod", "paymentMethod"].forEach((key) => {
      const selected = [...form.querySelectorAll(`[name="${key}"]`)].find((input) => input.value === values[key]);
      if (selected) selected.checked = true;
    });
    byId("checkoutForm").dataset.step = String(resumeStep);
    updateDeliveryFields();
    goToStep(resumeStep);
  }

  function goToStep(step) {
    state.checkout.step = Math.max(0, Math.min(3, step));
    document.querySelectorAll(".checkout-step").forEach((section) => {
      const active = Number(section.dataset.step) === state.checkout.step;
      section.hidden = !active;
      section.querySelectorAll("input,textarea,select").forEach((control) => {
        control.required = active && control.dataset.stepRequired === "true";
      });
    });
    byId("checkoutBack").hidden = state.checkout.step === 0;
    byId("checkoutNext").hidden = state.checkout.step === 3;
    byId("submitOrder").hidden = state.checkout.step !== 3;
    const labels = ["Pembeli", "Pengiriman", "Jadwal", "Bayar"];
    byId("checkoutProgress").innerHTML = labels.map((label, index) => `<div class="progress-step ${index <= step ? "active" : ""}">${index + 1}. ${label}</div>`).join("");
    if (state.checkout.step === 1) updateDeliveryFields();
    captureDraft();
    renderCheckoutSummary();
  }

  function validateStep(step) {
    const section = document.querySelector(`.checkout-step[data-step="${step}"]`);
    const controls = [...section.querySelectorAll("input,textarea,select")].filter((input) => !input.disabled && !input.hidden);
    if (step === 1 && selectedMethod() === "Self Pick-Up") {
      controls.filter((input) => input.id === "customerAddress" || input.id === "serviceArea").forEach((input) => { input.required = false; });
    }
    for (const control of controls) {
      if (!control.checkValidity()) {
        control.reportValidity();
        return false;
      }
    }
    if (step === 1 && selectedMethod() !== "Self Pick-Up") {
      const lat = Number(state.checkout.latitude);
      const lng = Number(state.checkout.longitude);
      if (state.checkout.latitude && (lat < -6.45 || lat > -6.05 || lng < 106.55 || lng > 107.05)) {
        byId("locationFeedback").textContent = "Lokasi di luar jangkauan perkiraan. Pilih area layanan atau ambil di outlet.";
        byId("locationFeedback").classList.add("error");
        return false;
      }
      if (!byId("serviceArea").value) {
        byId("serviceArea").reportValidity();
        return false;
      }
    }
    return true;
  }

  function deliveryFee(method, subtotal, coupon = state.coupon) {
    if (subtotal >= FREE_SHIPPING_MINIMUM || coupon === "SEGARFREE") return 0;
    return method === "Instant Delivery" ? 20000 : method === "Self Pick-Up" ? 0 : 12000;
  }

  function renderCheckoutSummary() {
    if (!byId("checkoutTotal")) return;
    const summary = totals(selectedMethod());
    const date = byId("deliveryDate")?.value || state.checkout.deliveryDate || "Pilih tanggal";
    const slot = byId("deliverySlot")?.value || state.checkout.deliverySlot || "Pilih sesi";
    const items = cartLines().map((line) => `${line.product.name} × ${line.quantity}`).join(", ");
    byId("checkoutReview").innerHTML = `<div><b>Pesanan:</b> ${safeText(items || "Keranjang kosong")}</div><div><b>Jadwal:</b> ${safeText(date)} · ${safeText(slot)}</div><div><b>Pengiriman:</b> ${safeText(selectedMethod())}${state.checkout.area ? ` · ${safeText(state.checkout.area)}` : ""}</div>`;
    byId("checkoutTotal").innerHTML = `<div class="total-row"><span>Subtotal</span><b>${rupiah(summary.subtotal)}</b></div>${summary.discount ? `<div class="total-row"><span>Diskon</span><b>−${rupiah(summary.discount)}</b></div>` : ""}<div class="total-row"><span>Ongkir</span><b>${summary.deliveryFee ? rupiah(summary.deliveryFee) : "Gratis"}</b></div><div class="total-row grand-total"><span>Total pembayaran</span><b>${rupiah(summary.total)}</b></div>`;
  }

  function openCheckout() {
    if (!cartCount()) {
      showToast("Keranjang masih kosong. Pilih jus dulu, ya.");
      return;
    }
    restoreDraft();
    openLayer(byId("checkoutModal"));
  }

  function makeOrderId() {
    const now = new Date();
    const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    return `SS${date}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  }

  function currentOrderStatus(order) {
    if (order.paymentMethod === "Bayar di outlet") return "Pesanan diterima · bayar di outlet";
    if (order.expiresAt && Date.now() > new Date(order.expiresAt).getTime() && order.paymentStatus !== "Dikonfirmasi") return "Batas pembayaran berakhir";
    return order.status || "Menunggu pembayaran";
  }

  function renderReceipt(order) {
    const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(order.createdAt));
    const deliveryDate = order.deliveryDate ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(`${order.deliveryDate}T00:00:00`)) : "-";
    const address = order.deliveryMethod === "Self Pick-Up" ? "Ambil di outlet Jakarta Selatan" : `${order.customer?.address || ""}${order.customer?.area ? `, ${order.customer.area}` : ""}`;
    byId("receiptContent").innerHTML = `<div class="receipt-brand"><a class="brand" href="#"><span class="brand-symbol">S<span>✳</span></span><span class="brand-name">sari<span>segar</span><small>COLD-PRESSED JUICE BAR</small></span></a></div>
      <div class="detail-track"><b>Nomor pesanan ${safeText(order.id)}</b><br>Status: ${safeText(currentOrderStatus(order))}<br>${safeText(deliveryDate)} · ${safeText(order.deliverySlot || "")}</div>
      <div class="receipt-meta"><div><span>Pelanggan</span><strong>${safeText(order.customer?.name || "Pelanggan")}</strong></div><div><span>WhatsApp</span><strong>${safeText(order.customer?.phone || "-")}</strong></div><div><span>Alamat</span><strong>${safeText(address)}</strong></div><div><span>Metode bayar</span><strong>${safeText(order.paymentMethod)}</strong></div><div><span>Dibuat</span><strong>${safeText(date)}</strong></div></div>
      <div class="receipt-products">${order.items.map((item) => { const options = describeOptions(item.options || {}); return `<div class="receipt-product"><span>${safeText(item.name)} × ${item.quantity}${options.length ? `<br><small>${safeText(options.join(" · "))}</small>` : ""}</span><span>${rupiah((Number(item.price) || 0) * (Number(item.quantity) || 0))}</span></div>`; }).join("")}</div>
      <div class="receipt-meta"><div><span>Subtotal</span><strong>${rupiah(order.subtotal)}</strong></div><div><span>Diskon</span><strong>${order.discount ? `−${rupiah(order.discount)}` : rupiah(0)}</strong></div><div><span>Ongkir</span><strong>${order.deliveryFee ? rupiah(order.deliveryFee) : "Gratis"}</strong></div></div>
      <div class="receipt-total"><span>Total pembayaran</span><span>${rupiah(order.total)}</span></div>
      ${order.expiresAt && order.paymentStatus !== "Dikonfirmasi" ? `<div class="payment-countdown" id="paymentCountdown"></div>` : ""}
      <div class="receipt-thanks">Dibuat segar, khusus untukmu. Terima kasih! ♡</div>`;
    clearInterval(receiptTimer);
    if (order.expiresAt && order.paymentStatus !== "Dikonfirmasi") {
      const update = () => {
        const remaining = Math.max(0, Math.floor((new Date(order.expiresAt).getTime() - Date.now()) / 1000));
        const timer = byId("paymentCountdown");
        if (!timer) return;
        timer.textContent = remaining ? `Batas konfirmasi pembayaran: ${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")} · Demo, tidak memproses pembayaran.` : "Waktu konfirmasi berakhir. Hubungi toko untuk bantuan.";
      };
      update();
      receiptTimer = setInterval(update, 1000);
    }
  }

  function renderTracking(order) {
    const status = currentOrderStatus(order);
    byId("trackMessage").innerHTML = `<div class="detail-track"><b>${safeText(order.id)}</b><br>Status: <span class="status-pill">${safeText(status)}</span><br>Jadwal: ${safeText(order.deliveryDate || "-")} · ${safeText(order.deliverySlot || "-")}<br>Total: ${rupiah(order.total)}<br><small>Status pembayaran/pengantaran pada versi demo tidak tersambung ke layanan kurir.</small></div>`;
  }

  function renderHistory() {
    const sorted = [...state.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    byId("historyList").innerHTML = sorted.length ? sorted.map((order) => {
      const date = new Date(order.createdAt);
      const label = Number.isNaN(date.getTime()) ? "Tanggal tidak tersedia" : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
      const name = safeText(order.customer?.name || "Pelanggan");
      return `<article class="history-order"><div><h3>${name} · ${safeText(order.id)}</h3><time>${label} · ${safeText(currentOrderStatus(order))}</time></div><p>${order.items.map((item) => `${safeText(item.name)} × ${item.quantity}`).join(" · ")}<br>${rupiah(order.total)}</p><div class="history-actions"><button class="secondary-button" type="button" data-track="${safeText(order.id)}">Lacak</button><button class="secondary-button" type="button" data-receipt="${safeText(order.id)}">Struk</button></div></article>`;
    }).join("") : `<div class="history-empty">Belum ada pesanan tersimpan.<br>Pesan jus segar pertamamu sekarang!</div>`;
  }

  function restoreTheme() {
    document.body.classList.toggle("dark", state.theme === "dark");
    byId("themeToggle").textContent = state.theme === "dark" ? "☼" : "◐";
    byId("themeToggle").setAttribute("aria-label", state.theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap");
  }

  function setLocationFeedback(text, error = false) {
    const feedback = byId("locationFeedback");
    feedback.textContent = text;
    feedback.classList.toggle("error", error);
  }

  function askForLocation() {
    if (!navigator.geolocation) {
      setLocationFeedback("Browser tidak mendukung lokasi. Pilih area layanan secara manual.", true);
      return;
    }
    setLocationFeedback("Memeriksa lokasi...");
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude } = position.coords;
      state.checkout.latitude = latitude.toFixed(5);
      state.checkout.longitude = longitude.toFixed(5);
      const inArea = latitude >= -6.45 && latitude <= -6.05 && longitude >= 106.55 && longitude <= 107.05;
      setLocationFeedback(inArea ? `Lokasi dalam jangkauan perkiraan (${latitude.toFixed(3)}, ${longitude.toFixed(3)}).` : "Lokasi di luar jangkauan perkiraan. Pilih area layanan atau ambil di outlet.", !inArea);
      persist();
    }, (error) => {
      const message = error.code === 1 ? "Izin lokasi ditolak. Pilih area layanan secara manual." : "Lokasi tidak tersedia. Pilih area layanan secara manual.";
      setLocationFeedback(message, true);
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
  }

  function handleSubmitOrder(event) {
    event.preventDefault();
    if (checkoutBusy) return;
    if (state.checkout.step !== 3 || !validateStep(3)) return;
    if (!cartLines().length) {
      showToast("Keranjang kosong. Tambahkan produk sebelum checkout.");
      closeLayers();
      return;
    }
    const selected = selectedMethod();
    if (selected !== "Self Pick-Up" && state.checkout.latitude) {
      const lat = Number(state.checkout.latitude);
      const lng = Number(state.checkout.longitude);
      if (lat < -6.45 || lat > -6.05 || lng < 106.55 || lng > 107.05) {
        goToStep(1);
        setLocationFeedback("Lokasi di luar jangkauan. Pilih area layanan yang tersedia atau ambil di outlet.", true);
        return;
      }
    }
    const lines = cartLines();
    const stockIssue = lines.find((line) => !line.options.preorder
      && lines.filter((item) => item.productId === line.productId && !item.options.preorder).reduce((sum, item) => sum + item.quantity, 0) > stockFor(line.productId));
    if (stockIssue) {
      showToast(`${stockIssue.product.name} stoknya berubah. Kurangi jumlah atau pilih pre-order.`);
      goToStep(0);
      return;
    }
    checkoutBusy = true;
    const submit = byId("submitOrder");
    submit.disabled = true;
    submit.classList.add("is-loading");
    submit.textContent = "Memproses pesanan…";
    setTimeout(() => {
      const formData = new FormData(byId("checkoutForm"));
      const subtotal = lines.reduce((sum, line) => sum + linePrice(line) * line.quantity, 0);
      let discount = state.coupon === "SEGAR10" ? Math.min(Math.round(subtotal * .1), 25000) : 0;
      const shipping = deliveryFee(selected, subtotal);
      const order = {
        id: makeOrderId(),
        createdAt: new Date().toISOString(),
        expiresAt: selected === "Self Pick-Up" || formData.get("paymentMethod") === "Bayar di outlet" ? null : new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        customer: { name: String(formData.get("name") || "").trim(), phone: String(formData.get("phone") || "").trim(), address: String(formData.get("address") || "").trim(), area: String(formData.get("area") || "") },
        items: lines.map((line) => ({ id: line.productId, name: line.product.name, quantity: line.quantity, price: linePrice(line), size: line.options.size || line.product.size, options: { ...line.options } })),
        subtotal, discount, deliveryFee: shipping, total: Math.max(0, subtotal - discount + shipping),
        deliveryMethod: selected, deliveryDate: String(formData.get("deliveryDate") || ""), deliverySlot: String(formData.get("deliverySlot") || ""),
        paymentMethod: String(formData.get("paymentMethod") || "QRIS"), paymentStatus: "Menunggu konfirmasi",
        status: "Menunggu konfirmasi pesanan", kitchenNote: String(formData.get("kitchenNote") || "").trim(), courierNote: String(formData.get("courierNote") || "").trim(),
      };
      const previousState = JSON.stringify(state);
      lines.forEach((line) => { if (!line.options.preorder) state.stock[line.productId] = Math.max(0, stockFor(line.productId) - line.quantity); });
      state.orders.unshift(order);
      state.cart = {};
      state.coupon = "";
      state.checkout = emptyCheckout();
      if (!persist()) {
        state = JSON.parse(previousState);
        renderCart();
        submit.disabled = false;
        submit.classList.remove("is-loading");
        submit.textContent = "Konfirmasi pesanan";
        checkoutBusy = false;
        return;
      }
      renderCart();
      renderProducts();
      renderHistory();
      byId("trackOrderId").value = order.id;
      renderReceipt(order);
      byId("checkoutForm").reset();
      submit.disabled = false;
      submit.classList.remove("is-loading");
      submit.textContent = "Konfirmasi pesanan";
      checkoutBusy = false;
      openLayer(byId("receiptModal"));
    }, 350);
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    const add = target.closest("[data-add]");
    if (add) { addToCart(add.dataset.add); return; }
    const detail = target.closest("[data-detail]");
    if (detail) { renderDetail(detail.dataset.detail); openLayer(byId("detailModal")); return; }
    const detailAdd = target.closest("[data-detail-add]");
    if (detailAdd) {
      const options = { size: byId("detailSize").value, sweetness: byId("detailSweetness").value, ice: byId("detailIce").value, booster: byId("detailBooster").value };
      if (addToCart(detailAdd.dataset.detailAdd, options)) openCart();
      return;
    }
    const preorder = target.closest("[data-preorder]");
    if (preorder) { addToCart(preorder.dataset.preorder, { preorder: true, sweetness: "Original", ice: "Dingin" }); return; }
    const reminder = target.closest("[data-remind]");
    if (reminder) {
      const id = reminder.dataset.remind;
      if (!state.reminders.includes(id)) state.reminders.push(id);
      if (persist()) showToast("Siap! Pengingat ketersediaan tersimpan di browser ini.");
      return;
    }
    const quantity = target.closest("[data-quantity]");
    if (quantity) {
      const key = decodeURIComponent(quantity.dataset.quantity);
      setCartQuantity(key, (state.cart[key]?.quantity || 0) + Number(quantity.dataset.delta));
      return;
    }
    const remove = target.closest("[data-remove]");
    if (remove) { setCartQuantity(decodeURIComponent(remove.dataset.remove), 0); return; }
    const plan = target.closest("[data-plan]");
    if (plan) {
      const recurring = document.querySelector(`[data-recurring="${plan.dataset.plan}"]`)?.checked || false;
      addToCart(plan.dataset.plan, recurring ? { subscription: true } : {});
      openCart();
      return;
    }
    const receiptButton = target.closest("[data-receipt]");
    if (receiptButton) {
      const order = state.orders.find((item) => item.id === receiptButton.dataset.receipt);
      if (order) { renderReceipt(order); openLayer(byId("receiptModal")); }
      return;
    }
    const trackButton = target.closest("[data-track]");
    if (trackButton) {
      const order = state.orders.find((item) => item.id === trackButton.dataset.track);
      if (order) { byId("trackOrderId").value = order.id; renderTracking(order); }
      return;
    }
    const goalButton = target.closest("[data-goal]");
    if (goalButton) {
      const goal = goalButton.dataset.goal;
      const suggestions = JUICES.filter((product) => product.category === goal);
      byId("quizResult").textContent = suggestions.length ? `Coba ${suggestions.map((product) => product.name).join(" atau ")}. Pilihan ini hanya rekomendasi rasa, bukan saran kesehatan.` : "Coba menu favorit kami dan pilih rasa yang kamu suka.";
      return;
    }
    if (target.closest("[data-close]")) closeLayers();
  });

  byId("openCart").addEventListener("click", openCart);
  byId("mobileOpenCart").addEventListener("click", openCart);
  byId("checkoutButton").addEventListener("click", openCheckout);
  [byId("historyNav"), byId("historyIcon"), byId("mobileHistory")].forEach((button) => button.addEventListener("click", () => {
    byId("trackMessage").textContent = "";
    renderHistory();
    openLayer(byId("historyModal"));
  }));
  byId("themeToggle").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    restoreTheme();
    persist();
  });
  byId("whatsappButton").addEventListener("click", (event) => {
    if (!/^\d{8,15}$/.test(WHATSAPP_BUSINESS_NUMBER)) {
      event.preventDefault();
      showToast("Nomor WhatsApp toko belum diatur di app.js.");
      return;
    }
    const message = encodeURIComponent("Halo Sari Segar, saya mau bertanya.");
    byId("whatsappButton").href = `https://wa.me/${WHATSAPP_BUSINESS_NUMBER}?text=${message}`;
    byId("whatsappButton").target = "_blank";
    byId("whatsappButton").rel = "noopener noreferrer";
  });
  byId("applyPromo").addEventListener("click", applyCoupon);
  byId("promoCode").addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); applyCoupon(); } });
  byId("addCoolerBag").addEventListener("click", () => addToCart("cooler"));
  byId("refreshCatalog").addEventListener("click", () => {
    state = loadState();
    renderProducts();
    renderCart();
    renderHistory();
    byId("catalogUpdated").textContent = `DIPERBARUI ${new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" }).format(new Date())}`;
    showToast("Katalog dan status stok lokal diperbarui.");
  });
  document.querySelectorAll(".filter-chip").forEach((chip) => chip.addEventListener("click", () => {
    activeFilter = chip.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((item) => item.classList.toggle("active", item === chip));
    renderProducts();
  }));
  byId("checkoutForm").addEventListener("input", captureDraft);
  byId("checkoutForm").addEventListener("change", (event) => {
    captureDraft();
    if (event.target.name === "deliveryMethod") updateDeliveryFields();
    if (event.target.id === "deliveryDate") updateScheduleOptions();
    renderCheckoutSummary();
  });
  byId("checkoutForm").addEventListener("submit", handleSubmitOrder);
  byId("checkoutNext").addEventListener("click", () => {
    if (!validateStep(state.checkout.step)) return;
    captureDraft();
    if (state.checkout.step === 1 && selectedMethod() !== "Self Pick-Up" && !byId("serviceArea").value) return;
    goToStep(state.checkout.step + 1);
  });
  byId("checkoutBack").addEventListener("click", () => goToStep(state.checkout.step - 1));
  byId("useLocation").addEventListener("click", askForLocation);
  byId("serviceArea").addEventListener("change", () => {
    if (byId("serviceArea").value && state.checkout.latitude) {
      state.checkout.latitude = "";
      state.checkout.longitude = "";
      setLocationFeedback("Area layanan dipilih. Pemeriksaan memakai zona pengantaran pilihanmu.");
      persist();
    }
  });
  byId("openQuiz").addEventListener("click", () => { byId("quizResult").textContent = ""; openLayer(byId("quizModal")); });
  byId("trackForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const id = byId("trackOrderId").value.trim().toUpperCase();
    const order = state.orders.find((item) => item.id.toUpperCase() === id);
    if (!order) { byId("trackMessage").textContent = "Nomor pesanan tidak ditemukan di browser ini. Periksa kembali ID pesanan."; return; }
    renderTracking(order);
  });
  byId("trackFromReceipt").addEventListener("click", () => {
    const orderId = byId("trackOrderId").value;
    closeLayers();
    byId("trackMessage").textContent = "";
    renderHistory();
    openLayer(byId("historyModal"));
    byId("trackOrderId").value = orderId;
    const order = state.orders.find((item) => item.id === orderId);
    if (order) renderTracking(order);
  });
  byId("printReceipt").addEventListener("click", () => window.print());
  overlay.addEventListener("click", closeLayers);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeLayers(); });
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    state = loadState();
    renderProducts();
    renderCart();
    renderHistory();
    restoreTheme();
  });

  function initMotion() {
    if (!window.gsap || !window.ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.from(".hero-copy > *", { y: 23, opacity: 0, duration: .65, stagger: .1, ease: "power2.out", delay: .12 });
    gsap.from(".hero-photo", { scale: 1.06, opacity: 0, duration: 1, ease: "power2.out", delay: .2 });
    gsap.from(".photo-stamp", { y: 18, opacity: 0, duration: .65, ease: "back.out(1.4)", delay: .65 });
    gsap.utils.toArray(".parallax-layer").forEach((layer) => {
      const speed = Number(layer.dataset.speed) || .1;
      const section = layer.closest(".hero,.education-art") || document.querySelector(".hero");
      gsap.to(layer, { yPercent: speed * -125, rotation: gsap.getProperty(layer, "rotation") + speed * 45, ease: "none", scrollTrigger: { trigger: section, start: section.matches(".hero") ? "top top" : "top bottom", end: "bottom top", scrub: true } });
    });
    gsap.from(".value-strip>div", { y: 15, opacity: 0, duration: .45, stagger: .1, scrollTrigger: { trigger: ".value-strip", start: "top 92%" } });
    gsap.from(".subscription-copy>*", { x: -24, opacity: 0, duration: .6, stagger: .1, scrollTrigger: { trigger: ".subscription-section", start: "top 82%" } });
    gsap.from(".plan-card", { y: 22, opacity: 0, duration: .5, stagger: .12, scrollTrigger: { trigger: ".plan-grid", start: "top 86%" } });
    gsap.from(".routine-timeline>div", { x: 25, opacity: 0, duration: .45, stagger: .13, scrollTrigger: { trigger: ".routine-section", start: "top 82%" } });
    gsap.from(".review-grid blockquote", { y: 18, opacity: 0, duration: .5, stagger: .12, scrollTrigger: { trigger: ".review-grid", start: "top 88%" } });
    gsap.from(".education-art", { scale: .94, opacity: 0, duration: .65, scrollTrigger: { trigger: ".education-section", start: "top 83%" } });
  }

  function boot() {
    restoreTheme();
    renderProducts();
    renderCart();
    renderHistory();
    updateScheduleOptions();
    updateDeliveryFields();
    initMotion();
  }
  boot();
})();
