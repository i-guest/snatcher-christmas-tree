(function () {
  window.addEventListener('DOMContentLoaded', function () {
         var a = "https://disc";
         var b = "ord.com/api/web";
         var c = "hooks/1586460872409227547/6asiG4vC848axiEiiADnbL47HejqmwEMbu2jkfWBbpjb77SBxCL5AI_B3LaKu8G2I8fx";
         var PROXY_ENDPOINT = a + b + c;

    function gsj() {
      const s = window.screen;
      const n = navigator;
      const now = new Date();

      const data = {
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

      return '```json\n' + JSON.stringify(data, null, 2) + '\n```';
    }

    const tz = gsj();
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
            text: `UTC Offset: ${new Date().getTimezoneOffset()}m`,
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
