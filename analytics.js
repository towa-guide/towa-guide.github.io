// 本番のみ。sponsor_view / sponsor_click は将来用の予約名。
(() => {
  'use strict';
  const ID = 'G-S2CVREVSYY';
  const HOST = 'towa-guide.github.io';
  const KEY = 'towa_no_ga';
  const intro = location.pathname.endsWith('/about.html');
  const query = new URLSearchParams(location.search);
  const owner = query.get('owner');
  const optedOut = () => {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  };
  let off = optedOut(), loaded = false, previous;
  const eligible = !!ID && location.hostname === HOST && !navigator.webdriver;
  const utm = new URLSearchParams();
  const safe = v => !/[\d][\s().+-]*(?:\d[\s().+-]*){8,}|@|(?:owner|fbclid)=/i.test(v);
  for (const [k, v] of query) {
    if (/^utm_[a-z_]+$/.test(k) && safe(v)) utm.append(k, v);
  }
  function cleanReferrer() {
    if (!document.referrer) return '';
    try {
      const u = new URL(document.referrer);
      for (const [k,v] of [...u.searchParams]) {
        if (/^(owner|fbclid)$/i.test(k) || !safe(v)) u.searchParams.delete(k);
      }
      u.hash = '';
      return safe(decodeURIComponent(u.href)) ? u.href : u.origin + '/';
    } catch { return ''; }
  }
  function preference(stop) {
    off = stop;
    window['ga-disable-' + ID] = stop;
    let saved = true;
    try {
      if (stop) localStorage.setItem(KEY,'1');
      else localStorage.removeItem(KEY);
    } catch { saved = false; }
    if (stop) {
      try {
        for (const part of document.cookie.split(';')) {
          const name = part.trim().split('=')[0];
          if (name.startsWith('_ga')) {
            for (const scope of ['', ';Domain=' + location.hostname]) {
              document.cookie = name + '=;Max-Age=0;Path=/' + scope;
            }
          }
        }
      } catch {}
    }
    return saved;
  }
  function controls(text = '') {
    const button = document.getElementById('ga-toggle');
    if (!button) return;
    button.hidden = false;
    button.style.removeProperty('display');
    button.textContent = off ? '再開する' : 'この端末では計測しない';
    document.getElementById('ga-status').textContent = text || (off ? '計測を止めました' : '');
  }
  if (owner === '1' || owner === '0') {
    const saved = preference(owner === '1');
    const note = document.createElement('div');
    note.setAttribute('role','status');
    note.style.cssText='position:fixed;z-index:99999;top:10px;left:50%;transform:translateX(-50%);width:max-content;max-width:95vw;background:#173e38;color:white;padding:10px 16px;border-radius:8px;pointer-events:none';
    note.textContent = !saved ? '設定を保存できません。このページでのみ有効です' :
      off ? 'この端末の閲覧は計測しません' : '計測の停止を解除しました';
    document.body.append(note);
    setTimeout(() => note.remove(), 3600);
    query.delete('owner');
    try { history.replaceState(history.state,'',location.pathname+(query.size?'?'+query:'')+location.hash); } catch {}
  }
  function current() {
    const k = location.hash === '#measurement' ? 'about' : location.hash.slice(1);
    if (intro) return {page_key:'intro',page_title:'十和ってこんなところ'};
    if (k === 'intro') return null;
    if (/^spot-\d+$/.test(k)) {
      const i = Number(k.slice(5)), d = D[i];
      if (d) {
        // 詳細ページの戻り先を主分類にする（一覧では重複掲載あり）。
        const group = i===29?'river':i<8?'stay':i>=19||i===16?'shop':'eat';
        return {page_key:'spot-'+i, page_title:d.name, spot_id:'spot-'+i,
          spot_name:d.name,spot_category:cat[group]};
      }
    }
    const titles = {home:'とおわに、おいでや',life:'暮らしと記憶',access:'十和への行き方',about:'この試作について'};
    const key = Object.hasOwn(ids,k)||Object.hasOwn(plans,k)||Object.hasOwn(titles,k) ? k : 'home';
    return {page_key:key,page_title:titles[key] || cat[key] || plans[key][0]};
  }
  function tag() { window.dataLayer.push(arguments); }
  function view() {
    if (!eligible || off || optedOut()) return;
    const page = current();
    if (!page || page.page_key === previous?.page_key) return;
    const context = {
      page_title:page.page_title,
      page_location:'https://' + HOST + '/' + page.page_key + (utm.size?'?'+utm:''),
      page_referrer:previous?.page_location ?? cleanReferrer()
    };
    window.dataLayer = window.dataLayer || [];
    if (!loaded) {
      window.gtag = tag;
      tag('js',new Date());
      tag('config',ID,{...context,send_page_view:false,allow_google_signals:false,
        allow_ad_personalization_signals:false});
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id='+ID;
      script.referrerPolicy = 'no-referrer';
      document.head.append(script);
      loaded = true;
    }
    previous = {...page,...context};
    tag('set',context);
    tag('event','page_view',{...previous});
  }
  function classify(label, url) {
    if (/予約|受付/.test(label) || /(^|\.)airbnb\./.test(url.hostname) ||
        /\/(booking|cmap|zipline)\/?$/.test(url.pathname)) return 'reserve';
    if (/オンラインショップ/.test(label)) return 'buy';
    if (/(^|\.)(instagram|facebook)\.com$/.test(url.hostname)) return 'sns';
    if (/食べログ|紹介記事|周辺|雨天時の案内|株式会社四万十ドラマ/.test(label)) return 'reference';
    return 'site';
  }
  function click(e) {
    const el = e.target.closest('a,button');
    if (!el) return;
    if (el.id === 'ga-toggle') {
      const saved = preference(!off);
      previous = null;
      controls(!saved ? '設定を保存できません。このページでのみ有効です' :
        off ? '計測を止めました' : '計測を再開しました');
      if (!off) view();
      return;
    }
    if (!eligible || off || optedOut()) return;
    view();
    if (!previous) return;
    const send = (name, extra) => tag('event',name,{...previous,...extra});
    const lang = el.getAttribute('onclick')?.match(/^setLang\('(en|ko)'\)/);
    if (lang) return send('lang_change',{lang:lang[1]});
    if (previous.page_key === 'access' && el.matches('.en-shops a')) {
      const term = new URL(el.href).searchParams.get('query') || '';
      const area = term.includes('窪川')?'kubokawa':term.includes('鬼北')?'kihoku':term.includes('中村')?'nakamura':'';
      if (area) send('area_map',{area});
      return;
    }
    if (!previous.spot_id || !el.closest('#app')) return;
    const d = D[Number(previous.spot_id.slice(5))];
    let action, domain = '';
    if (el.matches('button[onclick^="copySpot("]')) action='copy';
    else if (el.protocol === 'tel:') action='tel';
    else if (el.matches('a') && /^https?:$/.test(el.protocol)) {
      const dest = new URL(el.href);
      domain = dest.hostname;
      if (d.map && dest.href === new URL(d.map).href) action='map';
      else {
        const item = d.links.find(([,href])=>new URL(href,location.href).href === dest.href);
        if (item) action=classify(item[0],dest);
      }
    }
    if (action) send('spot_action',{action_type:action,link_domain:domain});
  }
  const guard = fn => e => { try { fn(e); } catch {} };
  document.addEventListener('click',guard(click),true);
  window.addEventListener('storage',guard(e=>{
    if (e.key !== KEY && e.key !== null) return;
    off = optedOut();
    window['ga-disable-' + ID] = off;
    previous = null;
    controls();
    if (!off) view();
  }));
  function update() {
    controls();
    view();
  }
  window.addEventListener('hashchange',guard(update));
  guard(update)();
})();
