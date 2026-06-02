/* ============================================================
   KOPI SOBER – MAIN JAVASCRIPT
   Cart, Checkout, Payment, UI Interactions
   ============================================================ */

'use strict';

/* ──────────────────────────────────────
   STATE
────────────────────────────────────── */
let cart = JSON.parse(localStorage.getItem('ks_cart') || '[]');
let currentStep = 1;
let deliveryMethod = 'pickup';
let orderCounter = parseInt(localStorage.getItem('ks_order_counter') || '1000');

const ONGKIR = 5000;

/* ──────────────────────────────────────
   INIT
────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initHamburger();
  initFilterTabs();
  initDeliveryOptions();
  initNavLinks();
  renderCart();
  updateCartCount();
  animateOnScroll();
});

/* ──────────────────────────────────────
   NAVBAR SCROLL EFFECT
────────────────────────────────────── */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
    // Highlight active nav link
    const sections = ['home', 'menu', 'about', 'contact'];
    let current = 'home';
    sections.forEach(id => {
      const el = document.getElementById(id);
      if (el && window.scrollY >= el.offsetTop - 120) current = id;
    });
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === '#' + current);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ──────────────────────────────────────
   HAMBURGER MENU
────────────────────────────────────── */
function initHamburger() {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');
  if (!hamburger || !navLinks) return;
  hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('mobile-open');
    const spans = hamburger.querySelectorAll('span');
    if (navLinks.classList.contains('mobile-open')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity   = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });
  navLinks.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('mobile-open');
      hamburger.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    });
  });
}

/* ──────────────────────────────────────
   NAV SMOOTH CLOSE
────────────────────────────────────── */
function initNavLinks() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

/* ──────────────────────────────────────
   FILTER TABS
────────────────────────────────────── */
function initFilterTabs() {
  const tabs  = document.querySelectorAll('.tab');
  const cards = document.querySelectorAll('.menu-card');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const filter = tab.dataset.filter;
      cards.forEach(card => {
        const show = filter === 'all' || card.dataset.category === filter;
        card.style.display = show ? '' : 'none';
        if (show) {
          card.style.animation = 'none';
          requestAnimationFrame(() => {
            card.style.animation = '';
          });
        }
      });
    });
  });
}

/* ──────────────────────────────────────
   DELIVERY OPTIONS
────────────────────────────────────── */
function initDeliveryOptions() {
  const radios = document.querySelectorAll('input[name="delivery"]');
  radios.forEach(r => {
    r.addEventListener('change', () => {
      deliveryMethod = r.value;
      const addressField = document.getElementById('addressField');
      const ongkirEl = document.getElementById('cartOngkir');
      if (deliveryMethod === 'delivery') {
        addressField.classList.remove('hidden');
        if (ongkirEl) ongkirEl.textContent = formatRp(ONGKIR);
      } else {
        addressField.classList.add('hidden');
        if (ongkirEl) ongkirEl.textContent = 'Gratis';
      }
      updateCartTotals();
      renderSummary();
    });
  });
}

/* ──────────────────────────────────────
   CART – ADD TO CART
────────────────────────────────────── */
window.addToCart = function(name, price, img) {
  const existing = cart.find(i => i.name === name);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ name, price, img, qty: 1 });
  }
  saveCart();
  renderCart();
  updateCartCount();
  openCart();
  showToast(`☕ ${name} ditambahkan ke keranjang!`);
};

/* ──────────────────────────────────────
   CART – RENDER
────────────────────────────────────── */
function renderCart() {
  const itemsEl   = document.getElementById('cartItems');
  const emptyEl   = document.getElementById('cartEmpty');
  const footerEl  = document.getElementById('cartFooter');
  if (!itemsEl) return;

  // Remove old items (keep empty notice)
  itemsEl.querySelectorAll('.cart-item').forEach(el => el.remove());

  if (cart.length === 0) {
    emptyEl.style.display = '';
    footerEl.style.display = 'none';
    return;
  }

  emptyEl.style.display = 'none';
  footerEl.style.display = '';

  cart.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
      <div class="item-img">
        <img src="${item.img}" alt="${item.name}" />
      </div>
      <div class="item-info">
        <div class="item-name">${item.name}</div>
        <div class="item-price">${formatRp(item.price)}</div>
        <div class="item-controls">
          <button class="qty-btn" onclick="changeQty(${idx}, -1)" aria-label="Kurangi">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${idx}, 1)" aria-label="Tambah">+</button>
        </div>
      </div>
      <button class="item-remove" onclick="removeItem(${idx})" aria-label="Hapus">🗑</button>
    `;
    itemsEl.appendChild(div);
  });

  updateCartTotals();
}

/* ──────────────────────────────────────
   CART – CHANGE QTY / REMOVE
────────────────────────────────────── */
window.changeQty = function(idx, delta) {
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart();
  renderCart();
  updateCartCount();
};

window.removeItem = function(idx) {
  const name = cart[idx].name;
  cart.splice(idx, 1);
  saveCart();
  renderCart();
  updateCartCount();
  showToast(`🗑 ${name} dihapus dari keranjang`);
};

/* ──────────────────────────────────────
   CART – TOTALS
────────────────────────────────────── */
function getSubtotal() {
  return cart.reduce((sum, i) => sum + i.price * i.qty, 0);
}
function getTotal() {
  const sub = getSubtotal();
  const ongkir = deliveryMethod === 'delivery' ? ONGKIR : 0;
  return sub + ongkir;
}
function updateCartTotals() {
  const sub = getSubtotal();
  const total = getTotal();
  const ongkir = deliveryMethod === 'delivery' ? ONGKIR : 0;
  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl('cartSubtotal', formatRp(sub));
  setEl('cartOngkir', ongkir ? formatRp(ongkir) : 'Gratis');
  setEl('cartTotal', formatRp(total));
  setEl('summaryTotal', formatRp(total));
  setEl('finalTotal', formatRp(total));
}
function updateCartCount() {
  const total = cart.reduce((s, i) => s + i.qty, 0);
  document.getElementById('cartCount').textContent = total;
}

/* ──────────────────────────────────────
   CART SIDEBAR OPEN / CLOSE
────────────────────────────────────── */
window.openCart = function() {
  document.getElementById('cartSidebar').classList.add('open');
  document.getElementById('cartOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
};
window.closeCart = function() {
  document.getElementById('cartSidebar').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('active');
  document.body.style.overflow = '';
};
document.getElementById('cartBtn').addEventListener('click', () => {
  document.getElementById('cartSidebar').classList.contains('open') ? closeCart() : openCart();
});

/* ──────────────────────────────────────
   CHECKOUT – OPEN / CLOSE
────────────────────────────────────── */
window.openCheckout = function() {
  if (cart.length === 0) { showToast('⚠️ Keranjang masih kosong!'); return; }
  closeCart();
  currentStep = 1;
  showStep(1);
  document.getElementById('checkoutOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
};
window.closeCheckout = function() {
  document.getElementById('checkoutOverlay').classList.remove('active');
  document.body.style.overflow = '';
};

/* ──────────────────────────────────────
   CHECKOUT – STEPS
────────────────────────────────────── */
window.goToStep = function(step) {
  if (step === 2 && !validateStep1()) return;
  if (step === 3 && !validateStep2()) return;
  if (step === 3) renderSummary();
  currentStep = step;
  showStep(step);
};

function showStep(step) {
  [1, 2, 3].forEach(n => {
    document.getElementById(`step${n}`).classList.toggle('hidden', n !== step);
    const ind = document.getElementById(`step${n}Indicator`);
    ind.classList.remove('active', 'done');
    if (n === step) ind.classList.add('active');
    else if (n < step) ind.classList.add('done');
  });
  updateCartTotals();
}

function validateStep1() {
  const name  = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  if (!name)  { showToast('⚠️ Nama lengkap wajib diisi!'); document.getElementById('custName').focus(); return false; }
  if (!phone) { showToast('⚠️ Nomor WhatsApp wajib diisi!'); document.getElementById('custPhone').focus(); return false; }
  if (!/^(\+62|62|0)[0-9]{8,12}$/.test(phone.replace(/\s/g, ''))) {
    showToast('⚠️ Format nomor WhatsApp tidak valid!'); document.getElementById('custPhone').focus(); return false;
  }
  return true;
}

function validateStep2() {
  const selected = document.querySelector('input[name="delivery"]:checked');
  if (!selected) { showToast('⚠️ Pilih metode pengiriman!'); return false; }
  if (deliveryMethod === 'delivery') {
    const addr = document.getElementById('custAddress').value.trim();
    if (!addr) { showToast('⚠️ Alamat pengiriman wajib diisi!'); document.getElementById('custAddress').focus(); return false; }
  }
  return true;
}

function renderSummary() {
  const el = document.getElementById('summaryItems');
  if (!el) return;
  el.innerHTML = cart.map(i =>
    `<div class="summary-item"><span>${i.name} × ${i.qty}</span><span>${formatRp(i.price * i.qty)}</span></div>`
  ).join('');
  if (deliveryMethod === 'delivery') {
    el.innerHTML += `<div class="summary-item"><span>Ongkos Kirim</span><span>${formatRp(ONGKIR)}</span></div>`;
  }
  updateCartTotals();
}

/* ──────────────────────────────────────
   PAYMENT PROCESS
────────────────────────────────────── */
window.processPayment = function() {
  const method = document.querySelector('input[name="payment"]:checked');
  if (!method) { showToast('⚠️ Pilih metode pembayaran!'); return; }

  const payBtn = document.getElementById('payBtn');
  payBtn.disabled = true;
  payBtn.innerHTML = `<span class="spinner"></span> Memproses...`;
  payBtn.style.opacity = '0.7';

  // Simulate payment processing
  setTimeout(() => {
    payBtn.disabled = false;
    payBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Bayar Sekarang`;
    payBtn.style.opacity = '';

    closeCheckout();
    openSuccessModal(method.value);
  }, 2200);
};

/* ──────────────────────────────────────
   SUCCESS MODAL
────────────────────────────────────── */
function openSuccessModal(paymentMethod) {
  orderCounter++;
  localStorage.setItem('ks_order_counter', orderCounter);
  document.getElementById('orderId').textContent = `#KS-${String(orderCounter).padStart(5, '0')}`;

  // Build WA message
  const name    = document.getElementById('custName').value;
  const phone   = document.getElementById('custPhone').value;
  const note    = document.getElementById('orderNote').value;
  const addr    = deliveryMethod === 'delivery' ? document.getElementById('custAddress').value : 'Ambil di toko';
  const total   = formatRp(getTotal());
  const itemsStr = cart.map(i => `• ${i.name} x${i.qty} = ${formatRp(i.price * i.qty)}`).join('\n');
  const methodLabel = getPaymentLabel(paymentMethod);
  const ordId   = `#KS-${String(orderCounter).padStart(5, '0')}`;

  const waMsg = encodeURIComponent(
    `Halo Kopi Sober! 👋\n\nSaya ingin konfirmasi pesanan:\n` +
    `📋 No. Pesanan: ${ordId}\n` +
    `👤 Nama: ${name}\n` +
    `📱 WhatsApp: ${phone}\n` +
    `📦 Pengiriman: ${deliveryMethod === 'delivery' ? 'Delivery' : 'Pick Up'}\n` +
    `📍 Alamat: ${addr}\n\n` +
    `🛒 Pesanan:\n${itemsStr}\n\n` +
    `💳 Pembayaran: ${methodLabel}\n` +
    `💰 Total: ${total}\n` +
    (note ? `📝 Catatan: ${note}\n` : '') +
    `\nTerima kasih! ☕`
  );
  const waLink = `https://wa.me/6281234567890?text=${waMsg}`;
  document.querySelector('.btn-whatsapp').href = waLink;

  // Show success modal
  document.getElementById('successOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';

  // Clear cart
  cart = [];
  saveCart();
  renderCart();
  updateCartCount();
}

window.closeSuccess = function() {
  document.getElementById('successOverlay').classList.remove('active');
  document.body.style.overflow = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

function getPaymentLabel(val) {
  const map = {
    bca:'Transfer BCA', bri:'Transfer BRI', mandiri:'Transfer Mandiri', bni:'Transfer BNI',
    gopay:'GoPay', ovo:'OVO', dana:'DANA', shopeepay:'ShopeePay', qris:'QRIS', cod:'Bayar di Tempat (COD)'
  };
  return map[val] || val;
}

/* ──────────────────────────────────────
   SAVE TO LOCALSTORAGE
────────────────────────────────────── */
function saveCart() {
  localStorage.setItem('ks_cart', JSON.stringify(cart));
}

/* ──────────────────────────────────────
   FORMAT CURRENCY
────────────────────────────────────── */
function formatRp(num) {
  return 'Rp ' + num.toLocaleString('id-ID');
}

/* ──────────────────────────────────────
   TOAST NOTIFICATION
────────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ──────────────────────────────────────
   SCROLL ANIMATION (Intersection Observer)
────────────────────────────────────── */
function animateOnScroll() {
  const style = document.createElement('style');
  style.textContent = `
    .anim-hidden { opacity: 0; transform: translateY(28px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .anim-visible { opacity: 1; transform: translateY(0); }
  `;
  document.head.appendChild(style);

  const targets = document.querySelectorAll('.menu-card, .contact-card, .feature-item, .about-img-wrap, .promo-card');
  targets.forEach((el, i) => {
    el.classList.add('anim-hidden');
    el.style.transitionDelay = `${(i % 4) * 0.08}s`;
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('anim-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(el => observer.observe(el));
}

/* ──────────────────────────────────────
   KEYBOARD ACCESSIBILITY
────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeCart();
    closeCheckout();
    closeSuccess();
  }
});
