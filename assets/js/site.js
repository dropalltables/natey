// Analytics properties, scroll depth events, and haptic feedback on phones.

const posthog = window.posthog;

if (posthog) {
  posthog.register({ connection_type: navigator.connection?.effectiveType ?? 'unknown' });
  posthog.register_once({ first_visit_at: new Date().toISOString() });

  const main = document.querySelector('main');
  const startedAt = Date.now();
  const reached = new Set();
  window.addEventListener('scroll', () => {
    const scrolled = window.innerHeight - main.getBoundingClientRect().top;
    const percent = Math.min(100, Math.round((scrolled / main.offsetHeight) * 100));
    for (const depth of [25, 50, 75, 100]) {
      if (percent < depth || reached.has(depth)) continue;
      reached.add(depth);
      posthog.capture('scroll_depth', {
        depth,
        title: document.title,
        path: location.pathname,
        time_to_reach_seconds: Math.round((Date.now() - startedAt) / 1000),
      });
    }
  }, { passive: true });
}

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);

if (isIOS || isAndroid) {
  let haptics;
  const getHaptics = () => {
    haptics ??= import('https://unpkg.com/web-haptics@0.0.6/dist/index.mjs').then(({ WebHaptics }) => {
      window.haptics = new WebHaptics();
      return window.haptics;
    });
    return haptics;
  };
  const trigger = (pattern) => getHaptics().then((h) => h.trigger(pattern));

  const trill = [
    { duration: 50, intensity: 0.9 },
    { delay: 60, duration: 50, intensity: 0.9 },
    { delay: 50, duration: 35, intensity: 1 },
    { delay: 40, duration: 35, intensity: 1 },
  ];

  document.addEventListener('click', (event) => {
    const el = event.target.closest('a, button, [role="button"], summary, input[type="submit"], input[type="button"], input[type="reset"]');
    if (!el) return;

    const custom = el.closest('[data-haptic]');
    if (custom) return trigger(custom.dataset.haptic);

    if (el.matches('a.title')) {
      if (!isIOS) return trigger(trill);
      event.preventDefault();
      return trigger(trill).then(() => { location.href = el.href; });
    }
    if (el.matches('input[type="reset"]')) return trigger('warning');
    if (el.matches('input[type="submit"], button[type="submit"]')) return trigger('heavy');
    if (el.matches('summary')) return trigger('nudge');
    if (el.matches('button, input[type="button"], [role="button"]')) return trigger('rigid');
    if (el.matches('a.nav-link')) return trigger('light');
    if (el.matches('a') && el.hostname !== location.hostname) return trigger('soft');
    return trigger('selection');
  });
}
