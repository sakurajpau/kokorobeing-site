/* いまここニュース：記事のHTMLはそのままに、読む側で見やすく組みかえる。
   （目次・けさの数字の帯・1番の記事を大きく・2番からは押すとひらく） */
(function () {
  var d = document, root = d.documentElement;
  var wrap = d.querySelector('main .wrap');
  if (!wrap || !wrap.querySelectorAll) return;
  var lg = (root.lang || 'ja').toLowerCase().slice(0, 2);
  var TT = {
    en: { mind: "🌿 At the end: Today's Mindfulness (3 min) ▼", more: 'Read more', close: 'Close', nums: 'Key numbers', nav: 'On this page', world: 'World', japan: 'Japan', mideast: 'Middle East',
        chip: "Today's main news", big: 'What is happening now, in three minutes.', sub: 'The main news from the world and Japan, in plain words. Tap a headline to read more.' },
    id: { mind: '🌿 Di bagian akhir: Mindfulness Hari Ini (3 menit) ▼', more: 'Baca selengkapnya', close: 'Tutup', nums: 'Angka pagi ini', nav: 'Di halaman ini', world: 'Dunia', japan: 'Jepang', mideast: 'Timur Tengah',
        chip: 'Berita utama hari ini', big: 'Apa yang terjadi sekarang, dalam tiga menit.', sub: 'Berita utama dari dunia dan Jepang, dengan kata-kata sederhana. Ketuk judul untuk membaca selengkapnya.' },
    ko: { mind: '🌿 맨 아래에: 오늘의 마인드풀니스 (3분) ▼', more: '자세히 읽기', close: '닫기', nums: '오늘 아침 숫자', nav: '이 페이지 목차', world: '세계', japan: '일본', mideast: '중동',
        chip: '오늘의 주요 뉴스', big: '지금 일어나는 일을 3분 안에.', sub: '세계와 일본의 주요 뉴스를 쉬운 말로 정리했습니다. 제목을 누르면 자세히 읽을 수 있습니다.' },
    ja: { mind: '🌿 最後に「今日のマインドフルネス」（3分）があります ▼', more: 'くわしく読む', close: 'とじる', nums: 'けさの数字', nav: 'このページの目次', world: '世界', japan: '日本', mideast: '中東',
        chip: 'けさの主なニュース', big: 'いま起きていることを、3分で。', sub: '世界と日本のニュースを、やさしい言葉でまとめています。見出しを押すと、くわしく読めます。' }
  };
  var T = TT[lg] || TT.ja;
  function el(tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function own(node) { // 子の要素をのぞいた、そのものの文字
    var s = '';
    for (var n = node.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) s += n.nodeValue;
    return s.replace(/\s+/g, ' ').trim();
  }

  var secs = [].filter.call(wrap.children, function (c) { return c.tagName === 'SECTION' && !c.hidden; });
  var lists = 0, market = [], nav = el('nav', 'nx-nav');
  nav.setAttribute('aria-label', T.nav);
  secs.forEach(function (s, i) {
    if (s.classList.contains('today')) s.classList.add('sec-today');
    else if (s.classList.contains('mideast')) s.classList.add('sec-mideast');
    else if (s.querySelector('ol.list')) s.classList.add(lists++ ? 'sec-japan' : 'sec-world');
    else if (s.querySelector('.mini')) { s.classList.add('sec-other'); if (s.classList.contains('hokkori')) s.classList.add('sec-wide'); }
    else if (s.querySelector('.grid')) { s.classList.add('sec-market'); market.push(s); }
    var h = s.querySelector('h2');
    if (!h) return;
    if (!s.id) s.id = 'sec-' + (i + 1);
    var a = el('a', '', own(h));
    a.href = '#' + s.id;
    nav.appendChild(a);
  });

  // 2026-12-02 本人「スマホで見るとほっこり話がない」: スマホでは、ほっこりする話を相場より前(ニュースのすぐあと)に出す
  if (window.matchMedia && window.matchMedia('(max-width:859px)').matches) {
    var hk = wrap.querySelector('section.hokkori'), firstAfter = wrap.querySelector('.sec-today') || market[0];
    if (hk && firstAfter && (firstAfter.compareDocumentPosition(hk) & 4)) wrap.insertBefore(hk, firstAfter);
  }

  // 食と医療があるときは、日本の面を2段ぶんの高さにして、右の列に「ほかの国」「食と医療」を上下にならべる
  var jp = wrap.querySelector('.sec-japan');
  if (jp && wrap.querySelector('section.food.sec-other')) jp.classList.add('span2');

  // 世界のトップ5：1番は大きくひらいたまま、2番からはたたむ
  // いちばん上の面(中東情勢があればそれ、なければ世界)は1番を大きく。そのあとの世界の面は、どれも押すとひらく
  var topSec = wrap.querySelector('.sec-mideast') || wrap.querySelector('.sec-world');
  if (topSec) topSec.classList.add('sec-top');
  [].forEach.call(wrap.querySelectorAll('.sec-mideast ol.list, .sec-world ol.list, .sec-japan ol.list'), function (world) {
    var isTop = world.parentNode === topSec;
    var items = [].filter.call(world.children, function (li) { return li.classList.contains('item'); });
    items.forEach(function (li, i) {
      if (isTop && i === 0) { li.classList.add('lead'); if (items.length > 2) li.style.gridRow = '1 / span ' + 1; } // 横に並べるのは3本まで。のこりは下に2列で(パソコンで左が空かないように)
      var body = li.querySelector(':scope > div'), title = body && body.querySelector('.t');
      if (!body || !title || !body.querySelector('ul')) return;
      li.classList.add('fold');
      var btn = el('button', 'nx-more', T.more);
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      function toggle() {
        var open = li.classList.toggle('open');
        btn.textContent = open ? T.close : T.more;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      btn.addEventListener('click', toggle);
      title.addEventListener('click', toggle);
      body.appendChild(btn);
    });
  });

  // 見出しの上に小さな分類（世界・日本）を付ける
  [['.sec-mideast', T.mideast], ['.sec-world', T.world], ['.sec-japan', T.japan]].forEach(function (p) {
    [].forEach.call(wrap.querySelectorAll(p[0] + ' .item .t'), function (t) {
      t.parentNode.insertBefore(el('div', 'nx-cat', p[1]), t);
    });
  });

  // ニュースの入り口の大きな見出し
  var worldSec = topSec;
  if (worldSec) {
    var hero = el('div', 'nx-hero'), day = wrap.querySelector('header .date');
    var m = day && /^(\d{4})-(\d\d)-(\d\d)$/.exec(day.getAttribute('data-day') || '');
    hero.appendChild(el('span', 'chip', (m ? m[1] + '.' + m[2] + '.' + m[3] + '  ・  ' : '') + T.chip));
    hero.appendChild(el('p', 'big', T.big));
    hero.appendChild(el('p', 'sub', T.sub));
    if (d.getElementById('mindful')) { // 最後に「今日のマインドフルネス」があることを一行で知らせる
      var ml = el('a', 'nx-mind', T.mind);
      ml.href = '#mindful';
      hero.appendChild(ml);
    }
    wrap.insertBefore(hero, worldSec);
  }

  // けさの数字：相場の各欄から、先頭の2枚の最初の行をひろう
  var run = el('div', 'run');
  market.forEach(function (s) {
    [].slice.call(s.querySelectorAll('.card'), 0, 2).forEach(function (card) {
      var row = card.querySelector('.row'), v = row && row.querySelector('.v');
      if (!v) return;
      var num = el('div', 'num'), c = v.querySelector('.c');
      num.appendChild(el('span', 'k', row.firstElementChild === v ? '' : row.firstElementChild.textContent.trim()));
      num.appendChild(el('span', 'val', own(v)));
      if (c) { num.appendChild(d.createTextNode(' ')); num.appendChild(el('span', c.className, c.textContent.trim())); }
      run.appendChild(num);
    });
  });

  var head = wrap.querySelector(':scope > header');
  var at = head ? head.nextSibling : wrap.firstChild;
  if (nav.children.length > 1) wrap.insertBefore(nav, at);
  if (run.children.length) {
    var nums = el('div', 'nx-nums');
    nums.appendChild(el('span', 'lab', T.nums));
    nums.appendChild(run);
    wrap.insertBefore(nums, at);
  }
  // 2026-12-07 本人「ニュースにlikeボタンが押せるようにして すべての言語で」
  // 同日「各ニュースでなくていいです。新着を受け取るの横あたりに」→ ページに1つ、「🔔 新着を受け取る」の横に置く
  // 数は Worker(News now\like-worker)に入れ、4つの言葉で合わせて数える(id は page-1)
  (function likePage() {
    var LW = 'https://kokorobeing-news-like.asami-claudecode.workers.dev', id = 'page-1';
    var LL = { ja: 'いいね', en: 'Like', id: 'Suka', ko: '좋아요' }[lg] || 'いいね';
    var dd = wrap.querySelector('header .date'), day = dd && dd.getAttribute('data-day');
    var at = d.getElementById('follow-top') || dd;
    if (!at || !day || !/^\d{4}-\d\d-\d\d$/.test(day) || !window.fetch) return;
    var k = 'nx-like:' + day + ':' + id, on = false;
    try { on = localStorage.getItem(k) === '1'; } catch (e) { }
    var b = el('button', 'nx-like nx-like-page' + (on ? ' on' : ''));
    b.type = 'button';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.innerHTML = '<span class="h" aria-hidden="true"></span><span class="l"></span><span class="c"></span>';
    b.querySelector('.l').textContent = LL;
    var c = b.querySelector('.c');
    b.addEventListener('click', function () {
      var now = !b.classList.contains('on'), n = (parseInt(c.textContent, 10) || 0) + (now ? 1 : -1);
      b.classList.toggle('on', now);
      b.setAttribute('aria-pressed', now ? 'true' : 'false');
      c.textContent = n > 0 ? n : '';
      try { if (now) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) { }
      fetch(LW + '/like', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day: day, id: id, on: now }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) c.textContent = j.count > 0 ? j.count : ''; }).catch(function () { });
    });
    at.parentNode.insertBefore(b, at.nextSibling);
    fetch(LW + '/likes?day=' + day).then(function (r) { return r.json(); }).then(function (j) {
      var n = j && j.counts && j.counts[id] || 0; c.textContent = n > 0 ? n : '';
    }).catch(function () { });
  })();

  // 2026-12-07 本人「コメントも入れられるように」「コメントにもいいね」「確かめてから出す」「ニュースとほっこりの間」
  // 書かれたコメントは、本人が管理ページ(Worker の /admin)で「出す」を押したものだけ見える
  (function comments() {
    var LW = 'https://kokorobeing-news-like.asami-claudecode.workers.dev';
    var CT = {
      ja: { h: 'みんなのコメント', s: '読んで感じたことを、ひとことどうぞ', none: 'まだコメントはありません。', name: 'ニックネーム', body: 'コメント', send: '送る',
        note: 'コメントは、こちらで読んでからページに出します（少し時間がかかります）。本名・住所・電話番号など、個人のことは書かないでください。',
        thanks: 'ありがとうございます！コメントを受け取りました。承認されたら、このページに表示されます。', wait: '確認中　承認されたら、みんなに表示されます（いまは、あなたにだけ見えています）', many: '続けて送れません。少し時間をおいてください。', err: '送れませんでした。もう一度ためしてください。', like: 'いいね' },
      en: { h: 'Comments', s: 'Share a few words about what you read', none: 'No comments yet.', name: 'Nickname', body: 'Comment', send: 'Send',
        note: 'We read each comment before it appears on this page, so it may take a while. Please do not write your real name, address, phone number or other personal details.',
        thanks: 'Thank you! We have received your comment. It will be shown on this page once it is approved.', wait: 'Waiting for approval. Everyone will see it once it is approved (for now, only you can see it).', many: 'Please wait a little before sending again.', err: 'Could not send. Please try again.', like: 'Like' },
      id: { h: 'Komentar', s: 'Tulis sedikit tentang apa yang Anda rasakan', none: 'Belum ada komentar.', name: 'Nama panggilan', body: 'Komentar', send: 'Kirim',
        note: 'Kami membaca setiap komentar sebelum ditampilkan di halaman ini, jadi mungkin perlu waktu. Jangan menulis nama asli, alamat, nomor telepon, atau data pribadi lainnya.',
        thanks: 'Terima kasih! Komentar Anda sudah kami terima. Komentar akan ditampilkan di halaman ini setelah disetujui.', wait: 'Menunggu persetujuan. Semua orang bisa melihatnya setelah disetujui (sekarang hanya Anda yang bisa melihatnya).', many: 'Mohon tunggu sebentar sebelum mengirim lagi.', err: 'Gagal mengirim. Silakan coba lagi.', like: 'Suka' },
      ko: { h: '댓글', s: '읽고 느낀 점을 한마디 남겨 주세요', none: '아직 댓글이 없습니다.', name: '닉네임', body: '댓글', send: '보내기',
        note: '댓글은 저희가 읽은 뒤에 이 페이지에 올립니다(조금 시간이 걸립니다). 실명, 주소, 전화번호 등 개인 정보는 쓰지 마세요.',
        thanks: '감사합니다! 댓글을 받았습니다. 승인되면 이 페이지에 표시됩니다.', wait: '승인 대기 중. 승인되면 모두에게 표시됩니다(지금은 나에게만 보입니다).', many: '잠시 후에 다시 보내 주세요.', err: '보내지 못했습니다. 다시 시도해 주세요.', like: '좋아요' }
    };
    var C = CT[lg] || CT.ja, cl = CT[lg] ? lg : 'ja';
    var dd = wrap.querySelector('header .date'), day = dd && dd.getAttribute('data-day');
    if (!day || !/^\d{4}-\d\d-\d\d$/.test(day) || !window.fetch) return;
    var sec = el('section', 'nx-comments');
    sec.id = 'comments';
    var h2 = el('h2', '', C.h + ' '); h2.appendChild(el('small', '', C.s)); sec.appendChild(h2);
    var list = el('div', 'cm-list'); list.appendChild(el('p', 'cm-none', C.none)); sec.appendChild(list);
    var f = el('form', 'cm-form');
    f.innerHTML = '<label><span></span><input name="name" maxlength="20" required autocomplete="nickname"></label>'
      + '<label><span></span><textarea name="body" maxlength="400" rows="4" required></textarea></label>'
      + '<p class="cm-note"></p><button type="submit" class="cm-send"></button><p class="cm-msg" role="status" hidden></p>';
    var lb = f.querySelectorAll('label span'); lb[0].textContent = C.name; lb[1].textContent = C.body;
    f.querySelector('.cm-note').textContent = C.note; f.querySelector('.cm-send').textContent = C.send;
    try { f.name.value = localStorage.getItem('nx-nick') || ''; } catch (e) { }
    var msg = f.querySelector('.cm-msg');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = f.elements.name.value.trim(), body = f.elements.body.value.trim(), btn = f.querySelector('.cm-send');
      if (!name || body.length < 2) return;
      btn.disabled = true;
      try { localStorage.setItem('nx-nick', name); } catch (e2) { }
      fetch(LW + '/comment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day: day, lang: cl, name: name, body: body }) })
        .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
        .then(function (x) {
          msg.hidden = false;
          if (x.j && x.j.ok) {
            msg.textContent = C.thanks; msg.className = 'cm-msg cm-thanks'; f.elements.body.value = '';
            if (x.j.cid) { var w = waits(); w.push({ cid: x.j.cid, name: name, body: body }); waits(w); }
            render(); msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
          else { msg.className = 'cm-msg'; msg.textContent = x.s === 429 ? C.many : C.err; }
        }).catch(function () { msg.hidden = false; msg.textContent = C.err; })
        .then(function () { btn.disabled = false; });
    });
    sec.appendChild(f);
    // ニュースのすぐあと(今日はどんな日・相場・ほっこりのうち、いちばん前にあるものの前)に置く
    var at = [wrap.querySelector('section.hokkori'), wrap.querySelector('.sec-today'), market[0], d.getElementById('mindful'), wrap.querySelector(':scope > footer')]
      .filter(Boolean).sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; })[0];
    wrap.insertBefore(sec, at || null);

    function likeBtn(c) {
      var k = 'nx-clike:' + c.cid, on = false;
      try { on = localStorage.getItem(k) === '1'; } catch (e) { }
      var b = el('button', 'nx-like cm-like' + (on ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = '<span class="h" aria-hidden="true"></span><span class="l"></span><span class="c"></span>';
      b.querySelector('.l').textContent = C.like;
      var cc = b.querySelector('.c'); cc.textContent = c.likes > 0 ? c.likes : '';
      b.addEventListener('click', function () {
        var now = !b.classList.contains('on'), n = (parseInt(cc.textContent, 10) || 0) + (now ? 1 : -1);
        b.classList.toggle('on', now); b.setAttribute('aria-pressed', now ? 'true' : 'false');
        cc.textContent = n > 0 ? n : '';
        try { if (now) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) { }
        fetch(LW + '/comment-like', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cid: c.cid, on: now }) })
          .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) cc.textContent = j.count > 0 ? j.count : ''; }).catch(function () { });
      });
      return b;
    }
    // 書いた人のブラウザーにだけ、承認待ちのコメントを「確認中」として見せる(承認されたら、ふつうのコメントとして出る)
    var WK = 'nx-cwait:' + day + ':' + cl, shown = [];
    function waits(v) {
      try { if (v === undefined) return JSON.parse(localStorage.getItem(WK) || '[]'); if (v.length) localStorage.setItem(WK, JSON.stringify(v)); else localStorage.removeItem(WK); } catch (e) { }
      return [];
    }
    function render() {
      var ok = {}, w;
      shown.forEach(function (c) { ok[c.cid] = 1; });
      w = waits().filter(function (c) { return !ok[c.cid]; });
      waits(w);
      list.innerHTML = '';
      shown.forEach(function (c) {
        var it = el('div', 'cm-item');
        it.appendChild(el('div', 'cm-name', c.name));
        it.appendChild(el('div', 'cm-body', c.body));
        it.appendChild(likeBtn(c));
        list.appendChild(it);
      });
      w.forEach(function (c) {
        var it = el('div', 'cm-item cm-wait');
        it.appendChild(el('div', 'cm-tag', C.wait));
        it.appendChild(el('div', 'cm-name', c.name));
        it.appendChild(el('div', 'cm-body', c.body));
        list.appendChild(it);
      });
      if (!list.children.length) list.appendChild(el('p', 'cm-none', C.none));
    }
    render();
    fetch(LW + '/comments?day=' + day + '&lang=' + cl).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.comments) { shown = j.comments; render(); }
    }).catch(function () { });
  })();

  // (使っていない) 1本ずつのニュースに付ける形。2026-12-07 に付けたが、本人の希望でページに1つに変えた
  false && (function likes() {
    var LW = 'https://kokorobeing-news-like.asami-claudecode.workers.dev';
    var LL = { ja: 'いいね', en: 'Like', id: 'Suka', ko: '좋아요' }[lg] || 'いいね';
    var dd = wrap.querySelector('header .date'), day = dd && dd.getAttribute('data-day');
    if (!day || !/^\d{4}-\d\d-\d\d$/.test(day) || !window.fetch) return;
    function mine(id, v) {
      var k = 'nx-like:' + day + ':' + id;
      try { if (v === undefined) return localStorage.getItem(k) === '1'; if (v) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) { }
      return false;
    }
    var btns = {}, seen = {};
    secs.forEach(function (s) {
      var key = s.classList.contains('sec-mideast') ? 'mideast' : s.classList.contains('sec-world') ? 'world'
        : s.classList.contains('sec-japan') ? 'japan' : s.classList.contains('hokkori') ? 'hokkori'
        : s.classList.contains('food') ? 'food' : s.classList.contains('sec-other') ? 'other' : '';
      if (!key) return;
      var items = s.querySelectorAll(key === 'mideast' || key === 'world' || key === 'japan' ? 'ol.list > .item' : '.mini .item');
      [].forEach.call(items, function (it) {
        seen[key] = (seen[key] || 0) + 1;
        var id = key + '-' + seen[key], on = mine(id);
        var b = el('button', 'nx-like' + (on ? ' on' : ''));
        b.type = 'button';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.innerHTML = '<span class="h" aria-hidden="true"></span><span class="l"></span><span class="c"></span>';
        b.querySelector('.l').textContent = LL;
        b.addEventListener('click', function () {
          var now = !b.classList.contains('on'), c = b.querySelector('.c'), n = (parseInt(c.textContent, 10) || 0) + (now ? 1 : -1);
          b.classList.toggle('on', now);
          b.setAttribute('aria-pressed', now ? 'true' : 'false');
          c.textContent = n > 0 ? n : '';
          mine(id, now);
          fetch(LW + '/like', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day: day, id: id, on: now }) })
            .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) c.textContent = j.count > 0 ? j.count : ''; }).catch(function () { });
        });
        (it.querySelector(':scope > div') || it).appendChild(b);
        btns[id] = b;
      });
    });
    fetch(LW + '/likes?day=' + day).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.counts) return;
      Object.keys(btns).forEach(function (id) { var n = j.counts[id] || 0; btns[id].querySelector('.c').textContent = n > 0 ? n : ''; });
    }).catch(function () { });
  })();

  root.classList.add('nx');
})();
