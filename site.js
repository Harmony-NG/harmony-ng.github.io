(() => {
  const hashMap = {
    '#windows': 'win',
    '#macos': 'mac',
    '#linux': 'linux',
    '#android': 'android',
    '#ios': 'apple',
    '#apple': 'apple',
    '#firmware': 'firmware',
  };

  const detectPlatform = () => {
    if (Object.prototype.hasOwnProperty.call(hashMap, location.hash)) {
      return hashMap[location.hash];
    }
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'apple';
    if (/Android/i.test(ua)) return 'android';
    if (/Mac OS X|Macintosh/i.test(ua)) return 'mac';
    if (/Linux/i.test(ua)) return 'linux';
    return 'win';
  };

  // Accessible platform download tabs
  document.querySelectorAll('[data-tabs]').forEach((root) => {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panels = [...root.querySelectorAll('[role="tabpanel"]')];

    const select = (id, { focus = false } = {}) => {
      const targetTab = tabs.find((t) => t.dataset.tab === id);
      if (!targetTab) return;
      tabs.forEach((t) => {
        const active = t === targetTab;
        t.setAttribute('aria-selected', String(active));
        t.setAttribute('tabindex', active ? '0' : '-1');
      });
      panels.forEach((p) => {
        p.hidden = p.dataset.panel !== id;
      });
      if (focus) targetTab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab.dataset.tab));
      tab.addEventListener('keydown', (e) => {
        let nextIndex = -1;
        if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIndex = 0;
        else if (e.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== -1) {
          e.preventDefault();
          select(tabs[nextIndex].dataset.tab, { focus: true });
        }
      });
    });

    window.addEventListener('hashchange', () => {
      if (Object.prototype.hasOwnProperty.call(hashMap, location.hash)) {
        select(hashMap[location.hash]);
      }
    });

    select(detectPlatform());
  });

  // Semver parsing and comparison
  const parseVer = (tag) => {
    if (typeof tag !== 'string') return null;
    const m = /^v(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(tag.trim());
    if (!m) return null;
    return {
      major: Number(m[1]),
      minor: Number(m[2]),
      patch: Number(m[3]),
      pre: m[4] || null,
    };
  };

  const cmpVer = (a, b) => {
    if (a.major !== b.major) return a.major - b.major;
    if (a.minor !== b.minor) return a.minor - b.minor;
    if (a.patch !== b.patch) return a.patch - b.patch;
    if (a.pre === b.pre) return 0;
    if (a.pre === null) return 1;
    if (b.pre === null) return -1;
    const ap = a.pre.split('.');
    const bp = b.pre.split('.');
    const len = Math.max(ap.length, bp.length);
    for (let i = 0; i < len; i++) {
      if (i >= ap.length) return -1;
      if (i >= bp.length) return 1;
      const ai = ap[i];
      const bi = bp[i];
      const aNum = /^\d+$/.test(ai);
      const bNum = /^\d+$/.test(bi);
      if (aNum && bNum) {
        const diff = Number(ai) - Number(bi);
        if (diff !== 0) return diff;
      } else if (aNum) {
        return -1;
      } else if (bNum) {
        return 1;
      } else if (ai !== bi) {
        return ai < bi ? -1 : 1;
      }
    }
    return 0;
  };

  const isUsableRelease = (r) =>
    Boolean(r && !r.draft && parseVer(r.tag_name) && Array.isArray(r.assets) && r.assets.length > 0);

  const pickHighest = (list) => {
    let best = null;
    let bestVer = null;
    for (const r of list) {
      const v = parseVer(r.tag_name);
      if (!v) continue;
      if (!bestVer || cmpVer(v, bestVer) > 0) {
        best = r;
        bestVer = v;
      }
    }
    return best;
  };

  const applyAssets = (release, attr) => {
    if (!release) return;
    document.querySelectorAll(`[data-${attr}-re]`).forEach((link) => {
      const re = new RegExp(link.getAttribute(`data-${attr}-re`), 'i');
      const asset = release.assets.find((a) => a.state === 'uploaded' && a.size > 0 && re.test(a.name));
      if (!asset) {
        link.hidden = true;
        return;
      }
      link.hidden = false;
      link.href = asset.browser_download_url;
      if (link.dataset.showSize === 'true') {
        const mib = (asset.size / 1048576).toFixed(1);
        const base = link.dataset.label || link.textContent;
        link.textContent = `${base} (${mib} MiB)`;
      }
    });
  };

  // Resolve latest official stable and pre-release assets exclusively from Harmony-NG/harmony-ng
  const resolveReleases = async () => {
    const fetchJson = async (url) => {
      const res = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    };

    try {
      const [listRes, latestRes] = await Promise.allSettled([
        fetchJson('https://api.github.com/repos/Harmony-NG/harmony-ng/releases?per_page=50'),
        fetchJson('https://api.github.com/repos/Harmony-NG/harmony-ng/releases/latest'),
      ]);

      const byTag = new Map();
      if (listRes.status === 'fulfilled' && Array.isArray(listRes.value)) {
        for (const r of listRes.value) {
          if (isUsableRelease(r)) byTag.set(r.tag_name, r);
        }
      }
      if (latestRes.status === 'fulfilled' && isUsableRelease(latestRes.value)) {
        byTag.set(latestRes.value.tag_name, latestRes.value);
      }
      if (byTag.size === 0) return;

      const all = [...byTag.values()];
      const stable = pickHighest(all.filter((r) => !r.prerelease));
      const pre = pickHighest(all.filter((r) => r.prerelease));
      const showPre = Boolean(
        pre && (!stable || cmpVer(parseVer(pre.tag_name), parseVer(stable.tag_name)) > 0)
      );

      if (stable) {
        document.querySelectorAll('[data-stable-version]').forEach((el) => {
          el.textContent = stable.tag_name;
        });
        document.querySelectorAll('[data-stable-notes]').forEach((el) => {
          if (stable.html_url) el.href = stable.html_url;
        });
        applyAssets(stable, 'stable');
      }

      document.querySelectorAll('[data-pre-block]').forEach((el) => {
        el.hidden = !showPre;
      });

      if (showPre && pre) {
        document.querySelectorAll('[data-pre-version]').forEach((el) => {
          el.textContent = pre.tag_name;
        });
        document.querySelectorAll('[data-pre-notes]').forEach((el) => {
          if (pre.html_url) el.href = pre.html_url;
        });
        applyAssets(pre, 'pre');
      }
    } catch {
      // Static fallback links remain active
    }
  };

  resolveReleases();
})();
