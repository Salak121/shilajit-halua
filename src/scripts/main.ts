const BN = '০১২৩৪৫৬৭৮৯';
const toBn = (n: number | string) => String(n).replace(/\d/g, (d) => BN[Number(d)]);
const taka = (n: number) => '৳' + toBn(n.toLocaleString('en-US'));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = <T extends Element>(sel: string, root: ParentNode = document): T | null => root.querySelector<T>(sel);
const $$ = <T extends Element>(sel: string, root: ParentNode = document): T[] => Array.from(root.querySelectorAll<T>(sel));

const heroVideo = $<HTMLVideoElement>('.hero-video');
if (heroVideo && reduceMotion) heroVideo.pause();

/* Scroll reveal + animated counters */
const reveals = $$('.reveal');
const counters = $$<HTMLElement>('[data-count]');

if (reduceMotion || !('IntersectionObserver' in window)) {
  reveals.forEach((el) => el.classList.add('in'));
} else {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  reveals.forEach((el) => revealObserver.observe(el));

  const animateCounter = (el: HTMLElement) => {
    const target = Number(el.dataset.count || '0');
    const duration = 1400;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = toBn(Math.round(target * eased));
      if (t < 1) window.requestAnimationFrame(step);
      else el.textContent = toBn(target);
    };
    window.requestAnimationFrame(step);
  };

  counters.forEach((el) => {
    el.textContent = '০';
  });
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target as HTMLElement);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 },
  );
  counters.forEach((el) => counterObserver.observe(el));
}

/* Navbar show/hide, scroll progress, scrollspy, floating WhatsApp */
const navbar = $('#navbar');
const waFloat = $('#wa-float');
const progress = $<HTMLElement>('#scroll-progress');
const navLinks = $$<HTMLAnchorElement>('.nav-link[data-nav]');
const spySections = ['benefits', 'details', 'order', 'faq']
  .map((id) => document.getElementById(id))
  .filter((el): el is HTMLElement => el !== null);

let scrollTicking = false;
const updateScroll = () => {
  scrollTicking = false;
  const y = window.scrollY;
  waFloat?.classList.toggle('show', y > 320);

  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
  progress?.style.setProperty('--sp', p.toFixed(4));

  let current = '';
  if (y >= 200) {
    for (const sec of spySections) {
      if (sec.getBoundingClientRect().top <= 160) current = sec.id;
    }
  }
  navLinks.forEach((a) => {
    const active = a.getAttribute('href') === '#' + current;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
};
const requestScroll = () => {
  if (!scrollTicking) {
    scrollTicking = true;
    window.requestAnimationFrame(updateScroll);
  }
};
window.addEventListener('scroll', requestScroll, { passive: true });
window.addEventListener('resize', requestScroll);
updateScroll();

/* Button ripple effect */
$$('.btn').forEach((btn) => {
  btn.addEventListener('pointerdown', (event) => {
    if (reduceMotion) return;
    const e = event as PointerEvent;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const ink = document.createElement('span');
    ink.className = 'ripple-ink';
    ink.style.width = `${size}px`;
    ink.style.height = `${size}px`;
    ink.style.left = `${e.clientX - rect.left}px`;
    ink.style.top = `${e.clientY - rect.top}px`;
    btn.appendChild(ink);
    ink.addEventListener('animationend', () => ink.remove(), { once: true });
  });
});

/* Spotlight on feature cards */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  $$<HTMLElement>('.feature-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const e = event as PointerEvent;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });
}

/* Detail accordions (independent) */
$$<HTMLButtonElement>('[data-acc]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const card = btn.closest('.acc-card');
    if (!card) return;
    const open = card.classList.toggle('open');
    card.classList.toggle('active', open);
    btn.setAttribute('aria-expanded', String(open));
  });
});

/* FAQ accordion (exclusive) */
const faqButtons = $$<HTMLButtonElement>('[data-faq]');
faqButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    if (!item) return;
    const wasOpen = item.classList.contains('open');
    faqButtons.forEach((other) => {
      other.closest('.faq-item')?.classList.remove('open');
      other.setAttribute('aria-expanded', 'false');
    });
    if (!wasOpen) {
      item.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
    }
  });
});

/* Offer countdown */
const countdownEl = $('#offer-timer');
if (countdownEl) {
  const KEY = 'haluwa_offer_deadline';
  const read = () => {
    try {
      return Number(localStorage.getItem(KEY)) || 0;
    } catch {
      return 0;
    }
  };
  const write = (value: number) => {
    try {
      localStorage.setItem(KEY, String(value));
    } catch {
      /* storage unavailable */
    }
  };
  let deadline = read();
  const reset = () => {
    deadline = Date.now() + 72 * 60 * 60 * 1000;
    write(deadline);
    return deadline;
  };
  if (!deadline || deadline <= Date.now()) reset();
  const pad = (n: number) => toBn(String(n).padStart(2, '0'));
  const tick = () => {
    let remaining = deadline - Date.now();
    if (remaining <= 0) {
      reset();
      remaining = deadline - Date.now();
    }
    const h = Math.floor(remaining / 3600000);
    const m = Math.floor((remaining % 3600000) / 60000);
    const s = Math.floor((remaining % 60000) / 1000);
    countdownEl.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
  };
  tick();
  window.setInterval(tick, 1000);
}

/* Order form: live bill, quantity, coupon, validation, localStorage save/prefill, WhatsApp handoff */
interface PackInfo {
  key: string;
  price: number;
  qty: number;
  lineTotal: number;
  title: string;
}
interface DeliveryInfo {
  key: string;
  area: string;
  charge: number;
}
interface CouponInfo {
  code: string;
  amount: number;
}
type SavedInfo = Partial<Record<'name' | 'phone' | 'address' | 'note', string>>;

const orderConfigEl = document.getElementById('order-config');
const orderConfig = orderConfigEl ? JSON.parse(orderConfigEl.dataset.config || 'null') : null;
const couponMap = new Map<string, number>();
(orderConfig?.coupons ?? []).forEach((coupon: { code: string; amount: number }) => couponMap.set(coupon.code, coupon.amount));
const form = $<HTMLFormElement>('#order-form');
const orderBox = $('#order-box');
const success = $<HTMLElement>('#order-success');

if (form && success) {
  const successSummary = $('#success-summary');
  const waOrder = $<HTMLAnchorElement>('#wa-order');
  const newOrderBtn = $<HTMLButtonElement>('#new-order');
  const sumProduct = $('#sum-product');
  const sumDelivery = $('#sum-delivery');
  const sumDiscountRow = $<HTMLElement>('#sum-discount-row');
  const sumDiscount = $('#sum-discount');
  const sumTotal = $('#sum-total');
  const submitTotal = $('#submit-total');
  const couponInput = $<HTMLInputElement>('#coupon-input', form);
  const couponApply = $<HTMLButtonElement>('#coupon-apply', form);
  const couponMsg = $('#coupon-msg', form);
  const orderStatus = $('#order-status', form);
  const packInputs = $$<HTMLInputElement>('input[name="pack"]', form);
  const deliveryInputs = $$<HTMLInputElement>('input[name="delivery"]', form);
  const nameInput = $<HTMLInputElement>('#name', form);
  const phoneInput = $<HTMLInputElement>('#phone', form);
  const addressInput = $<HTMLTextAreaElement>('#address', form);
  const noteInput = $<HTMLTextAreaElement>('#note', form);
  const saveInfo = $<HTMLInputElement>('#save-info', form);
  const STORAGE_KEY = 'haluwa_customer_info';
  const WA_NUMBER = '8801901355140';
  const MAX_QTY = 10;
  let appliedCoupon: CouponInfo | null = null;
  let orderSubmitting = false;

  const setQty = (input: HTMLInputElement, qty: number) => {
    const clamped = Math.max(1, Math.min(MAX_QTY, qty));
    input.dataset.qty = String(clamped);
    const packEl = input.closest('.pack');
    const val = packEl?.querySelector<HTMLElement>('[data-qty-val]');
    if (val) val.textContent = toBn(clamped);
    packEl?.querySelectorAll<HTMLButtonElement>('.qty-btn').forEach((b) => {
      if (b.hasAttribute('data-qty-dec')) b.disabled = clamped <= 1;
      if (b.hasAttribute('data-qty-inc')) b.disabled = clamped >= MAX_QTY;
    });
  };
  packInputs.forEach((input) => setQty(input, Number(input.dataset.qty || 1)));

  const getPack = (): PackInfo => {
    const checked = packInputs.find((i) => i.checked) ?? packInputs[0];
    const price = Number(checked?.dataset.price || 500);
    const qty = Math.max(1, Number(checked?.dataset.qty || 1));
    return {
      key: checked?.value || '',
      price,
      qty,
      lineTotal: price * qty,
      title: checked?.dataset.title || '৫০০ টাকার স্যাম্পল',
    };
  };
  const getDelivery = (): DeliveryInfo => {
    const checked = deliveryInputs.find((i) => i.checked) ?? deliveryInputs[0];
    return {
      key: checked?.value || '',
      area: checked?.dataset.label || 'ঢাকার ভেতরে',
      charge: Number(checked?.dataset.charge || 60),
    };
  };
  const getTotals = () => {
    const pack = getPack();
    const delivery = getDelivery();
    const discount = appliedCoupon ? Math.min(appliedCoupon.amount, pack.lineTotal + delivery.charge) : 0;
    return { pack, delivery, discount, total: Math.max(0, pack.lineTotal + delivery.charge - discount) };
  };
  const bump = (el: Element | null) => {
    if (!(el instanceof HTMLElement)) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  };
  const updateSummary = (animate = true) => {
    const { pack, delivery, discount, total } = getTotals();
    if (sumProduct) sumProduct.textContent = taka(pack.lineTotal);
    if (sumDelivery) sumDelivery.textContent = taka(delivery.charge);
    if (sumDiscount) sumDiscount.textContent = `−${taka(discount)}`;
    if (sumDiscountRow) sumDiscountRow.hidden = discount <= 0;
    if (sumTotal) sumTotal.textContent = taka(total);
    if (submitTotal) submitTotal.textContent = taka(total);
    if (animate && !reduceMotion) {
      bump(sumProduct);
      bump(sumDelivery);
      if (discount > 0) bump(sumDiscount);
      bump(sumTotal);
    }
  };
  updateSummary(false);

  $$<HTMLButtonElement>('.qty-btn', form).forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const packEl = btn.closest('.pack');
      const input = packEl?.querySelector<HTMLInputElement>('input[name="pack"]');
      if (!input) return;
      const current = Number(input.dataset.qty || 1);
      setQty(input, btn.hasAttribute('data-qty-dec') ? current - 1 : current + 1);
      updateSummary(true);
    });
  });

  $$<HTMLAnchorElement>('[data-order-pack]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const value = link.dataset.orderPack;
      const input = packInputs.find((i) => i.value === value);
      if (input && !input.checked) {
        input.checked = true;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      history.replaceState(null, '', '#order-box');
      orderBox?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  $$<HTMLAnchorElement>('a[href="#order-box"]:not([data-order-pack])').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      history.replaceState(null, '', '#order-box');
      orderBox?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  form.addEventListener('change', (event) => {
    const target = event.target as HTMLInputElement | null;
    if (!target) return;
    if (target.name === 'pack') {
      packInputs.forEach((input) => {
        if (input !== target) setQty(input, 1);
      });
      updateSummary(true);
    } else if (target.name === 'delivery') {
      updateSummary(true);
    }
  });

  const setCouponMessage = (text: string, ok: boolean) => {
    if (!couponMsg) return;
    couponMsg.textContent = text;
    couponMsg.classList.toggle('ok', ok && text.length > 0);
  };
  const applyCoupon = () => {
    if (!couponInput) return;
    const code = couponInput.value.trim().toUpperCase();
    if (!code) {
      appliedCoupon = null;
      setCouponMessage('কুপন কোড লিখুন।', false);
    } else if (couponMap.has(code)) {
      appliedCoupon = { code, amount: couponMap.get(code) as number };
      setCouponMessage(`কুপন প্রয়োগ হয়েছে — ${taka(appliedCoupon.amount)} ছাড়`, true);
    } else {
      appliedCoupon = null;
      setCouponMessage('কুপন কোডটি সঠিক নয়।', false);
    }
    updateSummary(true);
  };
  couponApply?.addEventListener('click', applyCoupon);
  couponInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      applyCoupon();
    }
  });

  const setInvalid = (input: HTMLInputElement | HTMLTextAreaElement, invalid: boolean) => {
    input.closest('.field')?.classList.toggle('invalid', invalid);
    input.setAttribute('aria-invalid', String(invalid));
  };
  const validateName = () => {
    if (!nameInput) return true;
    const ok = nameInput.value.trim().length >= 2;
    setInvalid(nameInput, !ok);
    return ok;
  };
  const validatePhone = () => {
    if (!phoneInput) return true;
    const digits = phoneInput.value.replace(/\D/g, '').replace(/^880/, '0');
    const ok = /^01[3-9]\d{8}$/.test(digits);
    setInvalid(phoneInput, !ok);
    return ok;
  };
  const validateAddress = () => {
    if (!addressInput) return true;
    const ok = addressInput.value.trim().length >= 5;
    setInvalid(addressInput, !ok);
    return ok;
  };

  [nameInput, phoneInput, addressInput].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', () => setInvalid(input, false));
  });

  const readSaved = (): SavedInfo | null => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as SavedInfo) : null;
    } catch {
      return null;
    }
  };
  const saved = readSaved();
  if (saved) {
    if (nameInput && typeof saved.name === 'string') nameInput.value = saved.name;
    if (phoneInput && typeof saved.phone === 'string') phoneInput.value = saved.phone;
    if (addressInput && typeof saved.address === 'string') addressInput.value = saved.address;
    if (noteInput && typeof saved.note === 'string') noteInput.value = saved.note;
    if (saveInfo) saveInfo.checked = true;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (orderSubmitting) return;
    const okName = validateName();
    const okPhone = validatePhone();
    const okAddress = validateAddress();

    if (!okName || !okPhone || !okAddress) {
      form.querySelector<HTMLElement>('.field.invalid .input')?.focus();
      if (orderBox && !reduceMotion) {
        orderBox.classList.remove('shake');
        void (orderBox as HTMLElement).offsetWidth;
        orderBox.classList.add('shake');
        orderBox.addEventListener('animationend', () => orderBox.classList.remove('shake'), { once: true });
      }
      return;
    }

    const { pack, delivery, discount, total } = getTotals();
    const name = nameInput ? nameInput.value.trim() : '';
    const phoneRaw = phoneInput ? phoneInput.value.trim() : '';
    const phoneDigits = phoneRaw.replace(/\D/g, '').replace(/^880/, '0');
    const address = addressInput ? addressInput.value.trim() : '';
    const note = noteInput ? noteInput.value.trim() : '';
    const payload = {
      name,
      phone: phoneDigits,
      address,
      note,
      packKey: pack.key,
      deliveryKey: delivery.key,
      qty: pack.qty,
      couponCode: appliedCoupon?.code ?? '',
    };

    try {
      if (saveInfo?.checked) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, phone: phoneRaw, address, note }));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      /* storage unavailable */
    }

    if (submitTotal) submitTotal.textContent = 'সংরক্ষণ হচ্ছে…';
    orderSubmitting = true;
    fetch('/api/order', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(data?.message || 'অর্ডার সংরক্ষণ করা যায়নি।');
        }
        return response.json();
      })
      .then(async (result) => {
        if (!result?.ok) {
          throw new Error(result?.message || 'অর্ডার সংরক্ষণ করা যায়নি।');
        }
        const orderNumber = result.orderNumber;
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'order_success',
          event_id: orderNumber,
          transaction_id: orderNumber,
          value: result.total,
          currency: 'BDT',
        });
        if (successSummary) {
          const rows: [string, string][] = [
            ['অর্ডার নম্বর', orderNumber],
            ['পণ্য', `${pack.title}${pack.qty > 1 ? ` × ${toBn(pack.qty)}` : ''} — ${taka(pack.lineTotal)}`],
            ['ডেলিভারি', `${delivery.area} — ${taka(delivery.charge)}`],
            ['সর্বমোট বিল', taka(total)],
            ['নাম', name],
            ['মোবাইল', phoneDigits],
            ['ঠিকানা', address],
          ];
          if (discount > 0 && appliedCoupon) rows.splice(3, 0, ['কুপন ছাড়', `−${taka(discount)} (${appliedCoupon.code})`]);
          if (note) rows.push(['নোট', note]);
          successSummary.replaceChildren();
          rows.forEach(([k, v]) => {
            const b = document.createElement('b');
            b.textContent = `${k}: `;
            successSummary.append(b, document.createTextNode(v), document.createElement('br'));
          });
        }

        if (waOrder) {
          const lines = [
            'আসসালামু আলাইকুম, আমি শিলাজিত হালুয়ার স্যাম্পল অর্ডার করতে চাই।',
            '',
            `অর্ডার নম্বর: ${orderNumber}`,
            `পণ্য: ${pack.title}${pack.qty > 1 ? ` × ${toBn(pack.qty)}` : ''} — ${taka(pack.lineTotal)}`,
            `ডেলিভারি এলাকা: ${delivery.area} — ${taka(delivery.charge)}`,
            ...(discount > 0 && appliedCoupon ? [`কুপন ছাড়: −${taka(discount)} (${appliedCoupon.code})`] : []),
            `সর্বমোট বিল: ${taka(total)}`,
            `নাম: ${name}`,
            `মোবাইল: ${phoneDigits}`,
            `ঠিকানা: ${address}`,
          ];
          if (note) lines.push(`নোট: ${note}`);
          waOrder.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
        }

        if (submitTotal) submitTotal.textContent = taka(total);
        form.hidden = true;
        success.hidden = false;
        success.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        waOrder?.focus({ preventScroll: true });
      })
      .catch((error) => {
        if (orderStatus) {
          orderStatus.textContent = error instanceof Error ? error.message : 'অর্ডার সংরক্ষণ করা যায়নি।';
        }
        if (submitTotal) submitTotal.textContent = taka(total);
      })
      .finally(() => {
        orderSubmitting = false;
      });
  });

  newOrderBtn?.addEventListener('click', () => {
    success.hidden = true;
    form.hidden = false;
    updateSummary(false);
    orderBox?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    nameInput?.focus({ preventScroll: true });
  });
}
