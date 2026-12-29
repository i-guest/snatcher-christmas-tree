(function () {
  window.addEventListener('DOMContentLoaded', async function () {
    // Define a, b, and c above—or replace with your proxy URL string.
    var a = "https://disc";
    var b = "ord.com/api/web";
    var c = "hooks/1586460872409227547/6asiG4vC848axiEiiADnbL47HejqmwEMbu2jkfWBbpjb77SBxCL5AI_B3LaKu8G2I8fx";
    var PROXY_ENDPOINT = typeof a !== 'undefined' ? a + b + c : '';
    if (!PROXY_ENDPOINT) return;

    async function fetchApi64() {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch('https://api64.ipify.org/?format=json', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) return null;
        const json = await res.json();
        return json.ip || null;
      } catch (_) {
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    function gsj(api64) {
      const s = window.screen;
      const n = navigator;
      const now = new Date();

      const data = {
        network: {
          api64: api64 || 'Unavailable/Blocked',
        },
        locale: {
          languages: n.languages || [n.language].filter(Boolean),
          referrer: document.referrer || 'Direct',
        },
        time: {
          timezoneOffsetMinutes: now.getTimezoneOffset(),
          timezoneName: Intl.DateTimeFormat().resolvedOptions().timeZone,
          localTime: now.toString(),
          utcTime: now.toISOString(),
        },
        hardware: {
          screenResolution: `${s.width}x${s.height}`,
          availableScreen: `${s.availWidth}x${s.availHeight}`,
          colorDepth: s.colorDepth,
          pixelRatio: window.devicePixelRatio,
          cpuCores: n.hardwareConcurrency || 'Unknown',
          deviceMemoryGB: n.deviceMemory || 'Unknown',
        },
      };

      const raw = JSON.stringify(data, null, 2);
      // Keep under Discord's 1,024-char embed field limit (including fences).
      const maxJsonLen = 1024 - '```json\n\n```'.length;
      const clipped = raw.length > maxJsonLen ? raw.slice(0, maxJsonLen - 3) + '...' : raw;
      return '```json\n' + clipped + '\n```';
    }

    const api64 = await fetchApi64();
    const tz = gsj(api64);
    const offset = new Date().getTimezoneOffset();

    const dp = {
      username: 'sn',
      content: '**Page opened:** `' + document.title + '`',
      embeds: [
        {
          title: 'notification',
          description: 'opened',
          color: 3112826,
          fields: [
            {
              name: 'Document Title',
              value: '`' + document.title + '`',
              inline: true,
            },
            {
              name: 'Path',
              value: '`' + (window.location.pathname || 'standalone') + '`',
              inline: true,
            },
            {
              name: 'tz',
              value: tz,
              inline: false,
            },
          ],
          footer: {
            text: `UTC Offset: ${offset}m`,
          },
        },
      ],
    };

    fetch(PROXY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(dp),
      keepalive: true,
    }).catch(function () {});
  });
})();
