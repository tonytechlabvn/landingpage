/* eslint-env browser */
// Vanilla JS — no framework, no build step.
// Three responsibilities:
//   1. Wire #register-form to POST /api/leads with honeypot + Turnstile.
//   2. Poll /api/stats and update [data-stat] spans on load + every 30s.
//   3. Bind .register-cta clicks → set selected tier in form + visual highlight.

(function () {
  'use strict';

  // -------- helpers --------
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $all(sel, root) {
    return Array.from((root || document).querySelectorAll(sel));
  }

  // -------- stats poller --------
  function paintStats(map) {
    $all('[data-stat]').forEach(function (el) {
      var key = el.getAttribute('data-stat');
      if (!key) return;
      var v = map && map[key];
      if (v === null || v === undefined) return;
      el.textContent = String(v);
    });
  }

  function pollStats() {
    fetch('/api/stats', { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) paintStats(j); })
      .catch(function () { /* network: silent */ });
  }

  // -------- registration form --------
  function setStatus(el, level, message) {
    if (!el) return;
    el.textContent = message;
    el.className =
      'mt-4 p-3 rounded-lg text-sm ' +
      (level === 'ok'
        ? 'bg-emerald-900/40 text-emerald-200 border border-emerald-700/50'
        : 'bg-red-900/40 text-red-200 border border-red-700/50');
    el.classList.remove('hidden');
  }

  function wireForm() {
    var form = $('#register-form');
    if (!form) return;

    var loadedAt = $('#form-loaded-at', form);
    var initialLoadedAt = Date.now();
    if (loadedAt) loadedAt.value = String(initialLoadedAt);

    var status = $('#register-status');
    var submit = $('#register-submit', form);

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!status || !submit) return;
      submit.disabled = true;
      submit.textContent = 'Đang gửi...';

      var fd = new FormData(form);
      var payload = {};
      fd.forEach(function (v, k) { payload[k] = v; });

      fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'lead-form',
        },
        body: JSON.stringify(payload),
      })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (j) {
          if (j && j.ok) {
            setStatus(status, 'ok',
              (form.dataset.successMessage || 'Cảm ơn bạn! Đội ngũ sẽ liên hệ trong 24h.'));
            form.reset();
            // form.reset() also wipes hidden inputs to their HTML defaults
            // → re-seed loaded_at with the ORIGINAL page-load time (not NOW)
            // so a quick re-submission within 2s isn't silent-dropped by the
            // server-side honeypot too-fast check (api-leads-route.ts).
            if (loadedAt) loadedAt.value = String(initialLoadedAt);
            // form.reset() also clears tier hidden input → refresh tier UI
            setSelectedTier(null);
            // Optional GA4 event hook.
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'generate_lead', { method: 'landing-page' });
            }
          } else {
            setStatus(status, 'err',
              (form.dataset.errorMessage || 'Có lỗi xảy ra. Vui lòng thử lại.'));
          }
        })
        .catch(function () {
          setStatus(status, 'err', 'Không kết nối được máy chủ. Thử lại sau.');
        })
        .finally(function () {
          submit.disabled = false;
          submit.textContent = form.dataset.submitLabel || 'Đăng Ký Ngay';
        });
    });
  }

  // -------- tier selection --------
  // Mark selected tier card with a green ring + populate form's hidden
  // input + show the "Gói đã chọn" banner. Clicking "Đổi gói" clears.
  function setSelectedTier(card) {
    var tierInput = $('#form-tier');
    var banner = $('#selected-tier-banner');
    var hint = $('#tier-hint');
    var nameEl = $('#selected-tier-name');
    var priceEl = $('#selected-tier-price');
    if (!tierInput || !banner) return;

    // Clear previous highlight
    $all('.tier-card').forEach(function (c) {
      c.classList.remove('ring-2', 'ring-neon', 'shadow-[0_0_30px_rgba(16,185,129,0.25)]');
    });

    if (!card) {
      tierInput.value = '';
      banner.classList.add('hidden');
      if (hint) hint.classList.remove('hidden');
      return;
    }

    var name = card.getAttribute('data-tier-name') || '';
    var price = card.getAttribute('data-tier-price') || '';
    tierInput.value = name;
    if (nameEl) nameEl.textContent = name;
    if (priceEl) priceEl.textContent = price ? '· ' + price : '';
    card.classList.add('ring-2', 'ring-neon', 'shadow-[0_0_30px_rgba(16,185,129,0.25)]');
    banner.classList.remove('hidden');
    if (hint) hint.classList.add('hidden');
  }

  function wireTierSelection() {
    $all('.register-cta').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = btn.closest('.tier-card');
        if (card) setSelectedTier(card);
      });
    });
    var clear = $('#clear-tier');
    if (clear) clear.addEventListener('click', function () { setSelectedTier(null); });
  }

  // -------- boot --------
  function init() {
    wireForm();
    wireTierSelection();
    pollStats();
    setInterval(pollStats, 30_000);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
