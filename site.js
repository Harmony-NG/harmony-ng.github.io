(() => {
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  // Split-curtain image comparison
  document.querySelectorAll('[data-compare]').forEach((el) => {
    let pct = Number(el.dataset.initial || 50);
    let dragging = false;

    const render = (next) => {
      pct = clamp(next, 2, 98);
      el.style.setProperty('--pos', `${pct.toFixed(2)}%`);
      el.setAttribute('aria-valuenow', String(Math.round(pct)));
    };

    const fromClientX = (clientX) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width) return;
      render(((clientX - rect.left) / rect.width) * 100);
    };

    render(pct);

    el.addEventListener('pointerdown', (e) => {
      dragging = true;
      el.setPointerCapture?.(e.pointerId);
      fromClientX(e.clientX);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || dragging) fromClientX(e.clientX);
    });
    const stop = () => { dragging = false; };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);

    el.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 4;
      if (e.key === 'ArrowLeft') { e.preventDefault(); render(pct - step); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); render(pct + step); }
      else if (e.key === 'Home') { e.preventDefault(); render(10); }
      else if (e.key === 'End') { e.preventDefault(); render(90); }
    });
  });

  // Platform Download Switcher with OS auto-detection + hash routing
  const detectPlatform = () => {
    const hashMap = {
      '#windows': 'win',
      '#macos': 'mac',
      '#linux': 'linux',
      '#firmware': 'firmware',
      '#android': 'android',
      '#ios': 'apple',
      '#apple': 'apple',
    };
    if (hashMap[location.hash]) return hashMap[location.hash];
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'apple';
    if (/Android/i.test(ua)) return 'android';
    if (/Mac OS X|Macintosh/i.test(ua)) return 'mac';
    if (/Linux/i.test(ua)) return 'linux';
    return 'win';
  };

  document.querySelectorAll('[data-tabs]').forEach((root) => {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panels = [...root.querySelectorAll('[role="tabpanel"]')];
    const select = (id) => {
      if (!tabs.some((t) => t.dataset.tab === id)) return;
      tabs.forEach((t) => {
        const active = t.dataset.tab === id;
        t.setAttribute('aria-selected', String(active));
      });
      panels.forEach((p) => { p.hidden = p.dataset.panel !== id; });
    };
    tabs.forEach((t) => t.addEventListener('click', () => select(t.dataset.tab)));
    window.addEventListener('hashchange', () => select(detectPlatform()));
    select(detectPlatform());
  });

  // Resolve latest official stable and pre-release assets exclusively from Harmony-NG/harmony-ng
  const resolveReleases = async () => {
    const stableBadge = document.querySelector('[data-stable-status]');
    const preBadge = document.querySelector('[data-pre-status]');
    try {
      const res = await fetch('https://api.github.com/repos/Harmony-NG/harmony-ng/releases?per_page=15', {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return;
      const releases = (await res.json()).filter((r) => !r.draft && /^v\d+\.\d+\.\d+/.test(r.tag_name) && r.assets?.length);
      const stable = releases.find((r) => !r.prerelease);
      const pre = releases.find((r) => r.prerelease);

      if (stableBadge && stable) stableBadge.textContent = `Latest stable: ${stable.tag_name}`;
      if (preBadge && pre) preBadge.textContent = `Pre-release: ${pre.tag_name}`;

      const apply = (release, attr) => {
        if (!release) return;
        document.querySelectorAll(`[data-${attr}-re]`).forEach((link) => {
          const re = new RegExp(link.getAttribute(`data-${attr}-re`), 'i');
          const asset = release.assets.find((a) => a.state === 'uploaded' && a.size > 0 && re.test(a.name));
          if (!asset) return;
          link.href = asset.browser_download_url;
          if (link.dataset.showSize === 'true') {
            const mib = (asset.size / 1048576).toFixed(1);
            const base = link.dataset.label || link.textContent;
            link.textContent = `${base} (${mib} MiB)`;
          }
        });
      };

      apply(stable, 'stable');
      apply(pre, 'pre');
    } catch {
      // Static fallback links remain active
    }
  };

  resolveReleases();
})();
