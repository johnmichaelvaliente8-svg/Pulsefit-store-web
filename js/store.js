const Store = (() => {
  let products = [];
  let cart = JSON.parse(localStorage.getItem("pulsefit_cart") || "[]");

  // Fallback products if API is unreachable during local preview
  const fallbackProducts = [
    { id: "PF-001", name: "IsoWhey Power Protein (2lbs)", category: "Protein", price: 1850, stock: 25, image: "https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&w=600&q=80", description: "25g pure whey isolate per scoop." },
    { id: "PF-002", name: "Pro-Grip Adjustable Dumbbells", category: "Gear", price: 3200, stock: 12, image: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80", description: "5kg to 24kg quick-lock dumbbells." },
    { id: "PF-003", name: "AeroFlex Compression Set", category: "Outfit", price: 1290, stock: 40, image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=600&q=80", description: "Moisture-wicking athletic top and shorts." }
  ];

  async function loadProducts() {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      products = data.products && data.products.length ? data.products : fallbackProducts;
    } catch {
      products = fallbackProducts;
    }
    renderProducts();
  }

  function renderProducts(filterCategory = "All") {
    const featuredEl = document.getElementById("featuredProducts");
    const catalogEl = document.getElementById("catalogGrid");

    if (featuredEl) {
      featuredEl.innerHTML = products.slice(0, 3).map(productCardHTML).join("");
    }

    if (catalogEl) {
      const params = new URLSearchParams(window.location.search);
      const urlCat = params.get("cat");
      const activeCat = filterCategory !== "All" ? filterCategory : (urlCat || "All");

      const filtered = activeCat === "All"
        ? products
        : products.filter(p => p.category.toLowerCase() === activeCat.toLowerCase());

      catalogEl.innerHTML = filtered.length
        ? filtered.map(productCardHTML).join("")
        : "<p>No products found in this category.</p>";
    }
  }

  function productCardHTML(p) {
    return `
      <article class="product-card">
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
        <div class="product-info">
          <span class="product-cat">${p.category}</span>
          <h3>${p.name}</h3>
          <p class="product-desc">${p.description}</p>
          <div class="product-bottom">
            <div>
              <div class="price">₱${p.price.toLocaleString()}</div>
              <span class="stock-tag">${p.stock} in stock</span>
            </div>
            <button class="btn btn-primary" onclick="Store.addToCart('${p.id}')" ${p.stock <= 0 ? "disabled" : ""}>
              ${p.stock > 0 ? "Add to Cart" : "Sold Out"}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
    }
    saveCart();
    openCart();
  }

  function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
  }

  function saveCart() {
    localStorage.setItem("pulsefit_cart", JSON.stringify(cart));
    updateCartUI();
  }

  function updateCartUI() {
    const countEl = document.getElementById("cartCount");
    const itemsEl = document.getElementById("cartItems");
    const totalEl = document.getElementById("cartTotal");

    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    if (countEl) countEl.textContent = totalQty;
    if (totalEl) totalEl.textContent = totalPrice.toLocaleString();

    if (itemsEl) {
      itemsEl.innerHTML = cart.length
        ? cart.map(item => `
            <div class="cart-item">
              <div>
                <strong>${item.name}</strong>
                <div>₱${item.price.toLocaleString()} &times; ${item.qty}</div>
              </div>
              <button class="close-btn" onclick="Store.removeFromCart('${item.id}')">&times;</button>
            </div>
          `).join("")
        : "<p>Your cart is empty.</p>";
    }
  }

  function openCart() {
    document.getElementById("cartDrawer")?.classList.add("open");
  }

  function closeCart() {
    document.getElementById("cartDrawer")?.classList.remove("open");
  }

  function openCheckoutModal() {
    if (!cart.length) {
      alert("Please add at least one item to your cart first.");
      return;
    }
    closeCart();
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const modalTotalEl = document.getElementById("modalTotal");
    const qrContainer = document.getElementById("gcashQrContainer");

    if (modalTotalEl) modalTotalEl.textContent = totalPrice.toLocaleString();

    // Generate dynamic GCash payment QR payload containing merchant & exact total
    if (qrContainer) {
      const gcashPayload = encodeURIComponent(`GCASH://PAY?merchant=PULSEFIT&number=09175550199&amount=${totalPrice}`);
      qrContainer.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${gcashPayload}" alt="GCash Payment QR Code" />`;
    }

    document.getElementById("checkoutModal")?.classList.add("open");
  }

  async function submitOrder(e) {
    e.preventDefault();
    const btn = document.getElementById("submitOrderBtn");
    const feedback = document.getElementById("orderFeedback");
    btn.disabled = true;
    btn.textContent = "Recording Order in Database...";

    const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orderPayload = {
      action: "create_order",
      customerName: document.getElementById("custName").value,
      customerEmail: document.getElementById("custEmail").value,
      customerPhone: document.getElementById("custPhone").value,
      shippingAddress: document.getElementById("custAddress").value,
      paymentMethod: document.getElementById("paymentMethod").value,
      gcashReferenceNo: document.getElementById("gcashRef").value,
      items: cart,
      totalAmount
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload)
      });
      const result = await res.json();

      if (result.status === "success") {
        feedback.textContent = `Order Confirmed! Reference ID: ${result.orderId}. We are verifying your GCash payment.`;
        cart = [];
        saveCart();
        e.target.reset();
        loadProducts();
      } else {
        throw new Error(result.message || "Error saving order");
      }
    } catch (err) {
      feedback.style.color = "#dc2626";
      feedback.textContent = "Could not connect to server. Please check your Vercel & Google Apps Script setup.";
    } finally {
      btn.disabled = false;
      btn.textContent = "Confirm & Place Order";
    }
  }

  function init() {
    updateCartUI();
    loadProducts();

    document.getElementById("openCartBtn")?.addEventListener("click", openCart);
    document.getElementById("closeCartBtn")?.addEventListener("click", closeCart);
    document.getElementById("proceedCheckoutBtn")?.addEventListener("click", openCheckoutModal);
    document.getElementById("closeModalBtn")?.addEventListener("click", () => {
      document.getElementById("checkoutModal")?.classList.remove("open");
    });
    document.getElementById("checkoutForm")?.addEventListener("submit", submitOrder);

    document.querySelectorAll(".filter-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        renderProducts(btn.dataset.category);
      });
    });
  }

  return { init, addToCart, removeFromCart };
})();

document.addEventListener("DOMContentLoaded", Store.init);
