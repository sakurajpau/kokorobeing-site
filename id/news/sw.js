// いまここニュースの通知を受け取る役(build_site_news.py が作る。2026-12-06)
const DT="Berita Di Sini & Kini", DB="Edisi baru telah terbit";
const un = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let title = DT, body = DB, url = self.registration.scope;
    try {
      const t = await (await fetch('feed.xml?t=' + Date.now(), { cache: 'no-store' })).text();
      const it = (t.match(/<item>([\s\S]*?)<\/item>/) || [])[1] || '';
      const g = re => ((it.match(re) || [])[1] || '').trim();
      title = un(g(/<title>([\s\S]*?)<\/title>/)) || title;
      const d = un(g(/<description>([\s\S]*?)<\/description>/));
      if (d) body = d.length > 110 ? d.slice(0, 108) + '…' : d;
      url = g(/<link>([\s\S]*?)<\/link>/) || url;
    } catch (err) {}
    return self.registration.showNotification(title, { body, icon: '/images/news-icon-192.png', badge: '/images/news-icon-192.png', data: { url }, tag: 'imakoko-news' });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow(e.notification.data && e.notification.data.url || self.registration.scope));
});
