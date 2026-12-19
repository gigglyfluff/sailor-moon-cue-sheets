/* The page script for index.html (BGM lists and cue sheets) and albums.html (the albums and their tracks).
   The pages set window.MMB_VIEW before loading it; everything above the view-specific part is shared. */
(async () => {
/* which page this is: 'cues' (index.html: the TV series' BGM lists), 'tv' (tv.html: the TV cue sheets), 'films'
   (movies.html: the movies' cue sheets, which double as their BGM lists), 'albums' (albums.html) or 'songs' (songs.html). A link to another page
   carries ?from=, so the page it opens offers "← Back" (see backBtn); the browser's referrer would do, but it is empty for
   pages opened from a file. */
const VIEW = ['albums', 'tv', 'films', 'songs'].includes(window.MMB_VIEW) ? window.MMB_VIEW : 'cues';
const PAGE = {cues: 'index.html', tv: 'tv.html', films: 'movies.html', albums: 'albums.html', songs: 'songs.html'};
const pageHref = v => v === VIEW ? '' : `${PAGE[v]}?from=${VIEW}`;
const HOME = pageHref('cues'), ALBUMS_PAGE = pageHref('albums'), SONGS_PAGE = pageHref('songs');
/* the page a row lives on: TV cue-sheet rows (r-TV-98-B-19) and episodes (ep98, sp) on tv.html; film rows (q-MOVIE-R-6)
   and the films' instrumentals lists (ROW_PANEL marks them) on movies.html; the BGM lists on index.html */
const pageOfRow = id => /^(r-|ep\d+$|sp$)/.test(id) ? 'tv' : /^q-/.test(id) || ROW_PANEL[id]?.film ? 'films' : 'cues';
const rowHref = id => pageHref(pageOfRow(id)) + '#' + id;
/* Browser auto-translate. The Japanese and romaji are marked translate="no", so translation can only ever change the
   English. A reader whose browser already reads English gets no offer to translate (Chrome otherwise sees the hidden
   Japanese lines and offers to translate the page into English); everyone else can still translate the English. */
document.documentElement.lang = 'en';
if ((navigator.languages || [navigator.language || '']).some(l => /^en\b/i.test(l))) {
  document.documentElement.setAttribute('translate', 'no');
  // Chrome also checks this tag, which holds even when the page's visible text is mostly Japanese
  const m = document.createElement('meta'); m.name = 'google'; m.content = 'notranslate'; document.head.appendChild(m);
}
/* data.js normally arrives through the script tag above. Where script tags for local files are blocked
   (some hosts' security rules), fetch it instead and read the JSON after its first line. */
let D = window.MMB_DATA;
if (!D) {
  try {
    const res = await fetch('data.js');
    if (!res.ok) throw new Error(res.status);
    const text = await res.text();
    D = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch (e) {}
}
/* same for styles.css: if the stylesheet link was blocked, fetch it and apply it inline */
if (!getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()) {
  try {
    const res = await fetch('styles.css');
    if (res.ok) { const st = document.createElement('style'); st.textContent = await res.text(); document.head.appendChild(st); }
  } catch (e) {}
}
if (!D) {
  document.getElementById('app').insertAdjacentHTML('beforeend',
    '<p class="note">Could not load data.js, which needs to be in the same folder as this page.</p>');
  return;
}
/* the TIME column's tip: the booklet's notes on its TIMEs (p.104), transcribed in its Japanese (shown when Japanese is on) and our English (hidden when Japanese is on without English) */
const TIME_TIP = ['Transcribed from the Memorial Music Box booklet:',
  {ja: '※TIMEは、オリジナルのBGMリストより転載しています。'}, {en: '※TIMEs are taken from the original BGM list.'},
  {ja: '今回の〔メモリアルミュージックボックスへの〕収録にあたって編集を施した楽曲は、このリストのTIME表示と実際の収録時間が異なる場合があります。'},
  {en: 'For pieces edited for inclusion in this [Memorial Music Box] set, the TIME in this list may differ from the actual length on the CD.'},
  {ja: 'また、資料等で正確なTIMEが不明なものに関しては空欄になっています。'}, {en: 'Where no reliable source gives an exact TIME, the field is left blank.'}];
const UI = {
  // the site's own labels are English only; the booklet's and the CDs' text keeps its Japanese (and romaji)
  mast: 'Sailor Moon TV BGM Lists, Annotated', tvMast: 'Sailor Moon TV Cue Sheets, Annotated', filmsMast: 'Sailor Moon Movie Cue Sheets & BGM Lists, Annotated', back: 'Back', notes: 'Notes', close: 'Close',
  openAll: 'Expand all', closeAll: 'Collapse all',
  part: p => p==='TOP' ? ['TOPパート','TOP paato','Top part'] : [p+'パート',p+' paato',p+' part'],
  // the book's columns: h = header as [Japanese (as printed), romaji, English], c = the column's class
  epHead: [{h: ['M','M','M'], c: 'num'}, {h: ['曲の内容','Kyoku no naiyou','Scene / music']}, {h: ['クレジット','Kurejitto','Credit'], c: 'code'}, {h: ['秒','Byou','Sec.'], c: 'tm'}],
  bgmHead: [{h: ['M-NO.','M-NO.','M-NO.'], c: 'code'}, {h: ['TIME','TIME','Time'], c: 'tm', t: TIME_TIP}, {h: ['内容','Naiyou','Description']}, {h: ['収録CD','Shuuroku CD','CD'], c: 'num', pop: 'cdkey'}],
  qHead: [{h: ['NO.','NO.','No.'], c: 'num'}, {h: ['M-NO.','M-NO.','M-NO.'], c: 'code'}, {h: ['TIME','TIME','Time'], c: 'tm', t: TIME_TIP}, {h: ['内容','Naiyou','Description']}, {h: ['収録CD','Shuuroku CD','CD'], c: 'num', pop: 'cdkey'}],
  albums: 'Albums', albumsMast: 'Sailor Moon Cue Sheets › Albums', songs: 'Songs', songsMast: 'Sailor Moon Cue Sheets › Songs', cuesNav: 'TV BGM Lists', tvNav: 'TV Cue Sheets', filmsNav: 'Movie Cue Sheets & BGM Lists',   // the bar's links to the pages
};
/* the editor's columns, after the book's own: not in the booklet */
const ED_HEAD = {
  cd: {en: 'CD / Track', c: 'ed'},
  tvno: {en: 'Outside M-NO.', c: 'ed', t: ['The code the other cue sheets give this piece when they reuse it.',
    'The R Movie cue sheet numbering is different from the rest of the cue sheets. M-203 outside this list is actually M-210A here, not this list\'s M-203.']},
  used: {en: 'Uses', c: 'ed'},
  rel: {en: 'Related', c: 'ed'},
  notes: {en: 'Notes', c: 'ed'},
};
/* the films: short name in English (for Uses lists), the season they sit under, their panel title, the key that finds their
   table in the p.117 instrumentals list, and m: the table heads its first column "M" instead of "NO." */
const FILMS = {
  'MOVIE-R':      {short: 'R movie', season: 'R', title: ['劇場版', 'Movie']},
  'MOVIE-MAKEUP': {short: 'Make Up!', season: 'R', m: true,
                   title: ['短編映画「メイクアップ！セーラー戦士」', 'Make Up! Sailor Guardians (short film)']},
  'MOVIE-S':      {short: 'S movie', season: 'S', title: ['劇場版', 'Movie'], inst: 'セーラームーンS '},
  'MOVIE-SS':     {short: 'SuperS movie', season: 'SS', m: true, title: ['劇場版', 'Movie'], inst: 'セーラームーンSupers '},
  'MOVIE-AMI':    {short: 'Ami\'s First Love', season: 'SS', m: true,
                   title: ['短編映画「亜美ちゃんの初恋」', 'Ami\'s First Love (short film)']},
};
/* the ids of linkable rows: a BGM-list cue (cue-M-58) and a film cue-sheet row (q-MOVIE-S-12) */
const cueId = code => 'cue-' + code;
const filmRowId = (w, r) => `q-${w.id}-${r.m}`;

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Language display. The checkboxes set body.l-ja / l-ro / l-en, and styles.css shows or hides each line from those.
   - bi(jaHtml, enHtml, cls, roHtml): any text with a Japanese and an English version, and optionally romaji (titles,
     headings, notes, labels, buttons). Shows whichever are switched on, each later one under the first, quieter;
     with romaji on but none to show, the English stands in. cls 'full' keeps the English full-size (notes, running text);
     'inl' puts both on one line (buttons, counts).
   - tx(triple, fix, cls): bi() for a [Japanese, romaji, English] triple (or a [Japanese, English] pair), escaped,
     with an optional misprint correction in the Japanese.
   - stack(triple): table cells: every enabled language on its own line.
   - tm(time, fix, marker): times (printed and/or decimal), with a note marker after a misprint.
   - en(html): text this site wrote, which is English only and always shown.
   In the data, a time, description or credit that reads the same in all three languages is one string, and a blank one
   is left out; tri() turns either back into a triple. */
const tri = a => Array.isArray(a) ? a : [a ?? '', a ?? '', a ?? ''];
/* an outside link; a source with a Wayback Machine copy (data.js arch) gets a small "archived" link after it, in case it goes away */
/* a source's Wayback Machine copy: a clock with an arrow running back around it (turning backwards on hover), the
   size of the CD icon; the date and what it is in the tooltip */
const ARCH_ICON = '<svg class="arch-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#eef0f5"/><g class="arch-arrow"><path d="M7.5 19.79A9 9 0 1 0 3 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
  + '<path d="M.6 10.9h4.8L3 14.6z" fill="currentColor"/></g><path d="M12 7v5l3.4 2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const archived = url => { const a = D.arch?.[url], t = a && `Archived copy (Wayback Machine, ${a[1]})`;
  return a ? ` <a class="arch" href="${esc(a[0])}" target="_blank" rel="noopener" title="${esc(t)}" aria-label="${esc(t)}">${ARCH_ICON}</a>` : ''; };
const ext = (url, text, note) => `<a href="${esc(url)}" target="_blank" rel="noopener" title="${esc(note)}">${text}</a>${archived(url)}`;
/* a link when there is a source address, plain text when there isn't */
const extOr = (url, text, note) => url ? ext(url, text, note) : text;
const fixSpan = (printed, mark) => `<span class="fixed"><s>${printed}</s><mark>${mark}</mark></span>`;
/* a misprint inside Japanese text: f = {p: printed, c: corrected, n: note, u: url | g: in-page target} */
/* a link to a row elsewhere on the page, by the row's id (cue-M-58 in a BGM list, q-MOVIE-S-12 in a film cue sheet);
   the click handler at the end opens the row's panel first */
const goLink = (id, text, note) => `<a class="go" href="${esc(rowHref(id))}" data-go="${esc(id)}" title="${esc(note)}">${esc(text)}</a>`;
/* which panel holds each linkable row: {panel, section} */
const ROW_PANEL = {};
function fixLink(f){
  if (f.u) return ext(f.u, esc(f.c), f.n);
  if (f.g) return goLink(f.g, f.c, f.n);
  return `<span title="${esc(f.n)}">${esc(f.c)}</span>`;
}
const jaFix = (s, f) => f ? esc(s).replace(esc(f.p), fixSpan(esc(f.p), fixLink(f))) : esc(s);
/* Japanese quoted inside English (半, ラジオ体操): marked so browser auto-translate leaves it alone; only text between tags is touched */
const jaWords = html => html.split(/(<[^>]*>)/).map(part => part.startsWith('<') ? part
  : part.replace(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+/g, m => `<span lang="ja" translate="no">${m}</span>`)).join('');
/* the booklet's typeface slants a half-width ! in Japanese text (its full-width ！ stands upright), so the page tilts
   it too (.sl in styles.css); the text itself stays a plain ! for copying and search */
const slant = h => h.replace(/!(?![^<]*>)/g, '<span class="sl">!</span>');
/* r: the romaji (HTML), when it reads differently from the Japanese; or-ro marks a Japanese line that stands in for it
   (HEART MOVING), so romaji alone shows it instead of falling back to the English */
const bi = (j, e, cls, r) => `<span class="tx${cls ? ' ' + cls : ''}"><span class="ja${r === '' ? ' or-ro' : ''}" lang="ja" translate="no">${slant(j)}</span>`
  + (r ? `<span class="ro" translate="no">${r}</span>` : '') + `<span class="en">${jaWords(e)}</span></span>`;
const tx = (a, f, cls) => {
  const r = a.length > 2 && a[1] ? a[1] : null;
  // romaji that reads the same as the Japanese (a title in Latin letters) isn't repeated; with no romaji at all, the English stands in
  return bi(jaFix(a[0], f), esc(a[a.length - 1]), cls, r === null ? undefined : same(r, a[0]) ? '' : esc(r));
};
/* text this site wrote (labels, notes, tooltips): English only, shown whichever languages are switched on.
   en() takes HTML; Japanese quoted inside it is still marked for auto-translate. */
const en = h => `<span class="en1">${jaWords(h)}</span>`;
const label = (id, s) => { document.getElementById(id).innerHTML = en(esc(s)); };
/* times: as printed (28"半) when Japanese is on; the decimal (28.5") when Japanese is off, and also under the printed
   time when English is on. Times that read the same either way (32") are written once. A misprint (f) gets note
   marker k after it. */
function tm(t, f, k){
  const [j, , e] = tri(t), jm = f ? esc(j).replace(esc(f.p), esc(f.p) + mk(k)) : esc(j);
  return j === e ? `<span class="tj tsame">${jm}</span>` : `<span class="tj">${jm}</span><span class="te">${esc(e)}${f ? mk(k) : ''}</span>`;
}

/* ---------- static labels ---------- */
label('mastTitle', {albums: UI.albumsMast, songs: UI.songsMast, tv: UI.tvMast, films: UI.filmsMast, cues: UI.mast}[VIEW]);
/* the bar's links to the pages, in page order: TV BGM Lists, TV Cue Sheets, Movie Cue Sheets & BGM Lists, Albums, Songs; this
   page's own button is marked (styles.css colours it) */
{ const NAV = {cues: UI.cuesNav, tv: UI.tvNav, films: UI.filmsNav, albums: UI.albums, songs: UI.songs};
  document.querySelectorAll('#bar [data-nav]').forEach(a => { const v = a.dataset.nav, here = v === VIEW;
    a.innerHTML = en(esc(NAV[v])); a.href = here ? PAGE[v] : pageHref(v); a.classList.toggle('current', here);
    if (here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
/* the intro line under the title; the notes are in the Editor's Notes panel under Notes */
const ED_NOTES = [
  'The BGM Lists and Cue Sheets are transcribed as printed in the Sailor Moon Memorial Music Box booklet. Many thanks to <a href="https://sailormusic.net/guide-to-sailor-moon-music-cues/" target="_blank" rel="noopener">sailormusic.net</a> for providing the scans of the booklet!<ul class="ed-sub"><li>Columns that are not in the booklet have been added in some places (shaded green, under an “Added by this site” heading):<ul class="ed-sub"><li>Notes, with corrections and their sources</li><li>CD / Track, showing which disc and track each piece is on, with any corrections applied (the cover links to the album and the track number to the track, on the Albums page)</li><li>Uses, listing every episode and film that uses a piece</li><li>Related, linking each piece to its other versions (full, karaoke and instrumental versions, edits, other recordings) and to the songs whose melodies it uses</li></ul></li><li>半 in the original means "and a half": 28"半 is 28.5 seconds. When the 日本語 button is off, times are shown as decimals.</li></ul>',
  'Japanese and romaji are available for most of the transcribed text; they can be toggled using the language button in the upper right. Some of our original comments are only available in English.',
  'English episode titles are Viz Media\'s official translations, as listed on <a href="https://www.hulu.com/series/sailor-moon-4e1c9108-f973-48fb-8824-a69280ca0438" target="_blank" rel="noopener">Hulu</a>.',
  'Thanks to <a href="https://vgmdb.net/" target="_blank" rel="noopener">VGMdb</a> for providing high-quality scans of the album covers, booklets, and tray cards. Our Japanese album and track names are transcribed directly from those scans.',
  'Thanks to <a href="https://threelights.net/gallery/index.php?cat=11" target="_blank" rel="noopener">threelights.net</a> for its scans of the original 3-inch singles. The La Soldier single\'s cover, track names and credits (the lyric sheet\'s 作詩, 作曲 and 編曲 lines) are transcribed from those scans.',
  'Thanks to <a href="https://sailormooncenter.net/3/music_files/" target="_blank" rel="noopener">Sailor Moon Center</a> for its scans of the music collections. The songs\' credits on those albums are transcribed from them.',
  'Some of the English and romaji track titles reference the ones on <a href="https://sailormusic.net/anime/memorial-music-box/" target="_blank" rel="noopener">sailormusic.net</a> and <a href="https://vgmdb.net/album/26875" target="_blank" rel="noopener">VGMdb</a>, edited to match this site\'s style.',
  'If you spot an error, please <a href="https://github.com/gigglyfluff/sailor-moon-cue-sheets/issues/new" target="_blank" rel="noopener">open an issue on GitHub</a> to report it (you\'ll need a free GitHub account).'];
/* an episode's site note on its title, under its cue sheet when it is opened. A misprint the data corrects (w.hx) is
   fixed in the episode list and explained here; the others are booklet titles that differ from the official ones on
   Toei Animation's site, kept as printed in the list. */
/* the episode's page on Toei Animation's site: each season is its own series there, numbered from 1 */
const TOEI_SERIES = {SM: 'sailor_moon', R: 'sailor_moon_r', S: 'sailor_moon_s', SS: 'sailor_moon_ss', ST: 'sailor_stars'};
const toeiLink = w => { const first = Math.min(...D.works.filter(x => x.type === 'tv' && x.s === w.s).map(x => x.n));
  const url = `https://lineup.toei-anim.co.jp/ja/tv/${TOEI_SERIES[w.s]}/episode/${w.n - first + 1}/`;
  return `<a href="${url}" target="_blank" rel="noopener">Toei Animation's site</a>${archived(url)}`; };
/* each note takes the episode and its Toei link (TOEI). asPrinted: the booklet's title kept in the list, beside the
   official one on Toei's site (as Toei writes it), and what differs */
const bookTitle = w => w.h[0].replace(/^第\d+話\s*/, '');
const asPrinted = (official, why) => (w, TOEI) => `The Memorial Music Box booklet lists this episode's title as ${bookTitle(w)}; the official title on ${TOEI} is ${official}. ${why} Our episode list uses the version from the booklet.`;
const EP_TITLE_NOTES = {
  43: (w, TOEI) => `The Memorial Music Box booklet misprints this episode's title as さぎが孤立, dropping the first う of うさぎ (Usagi). The episode list shows it corrected, うさぎが孤立, as on ${TOEI}.`,
  162: (w, TOEI) => `The Memorial Music Box booklet misprints this episode's title as テッドムーンサーカス, without the dakuten on テ. The episode list shows it corrected, デッドムーンサーカス (Dead Moon Circus), as on ${TOEI}.`,
  3: asPrinted('謎の眠り病、守れ乙女の恋する心', 'The booklet writes ねむり ("sleep") in hiragana where Toei uses the kanji, 眠り.'),
  18: asPrinted('進悟の純情！悲しみのフランス人形', 'The booklet leaves out the particle の ("Shingo\'s pure heart"), with the same meaning, and writes 哀しみ where Toei has 悲しみ; both mean "sorrow" and are read kanashimi.'),
  20: asPrinted('なつよ海よ青春よ！おまけに幽霊もよ', 'The booklet writes 夏 ("summer") in kanji where Toei uses hiragana, なつ, and adds an exclamation mark at the end.'),
  27: asPrinted('亜美ちゃんの恋！？未来予知の少年', 'The booklet has 亜美ちゃんへの恋, "love for Ami", where Toei has 亜美ちゃんの恋, "Ami\'s love".'),
  29: asPrinted('大混線！グチャグチャ恋の四角関係', 'The booklet has 大混戦, "a big free-for-all", where Toei has 大混線, "a big tangle of crossed lines", a pun on the love quadrangle getting its wires crossed; both are read daikonsen.'),
  30: asPrinted('お爺ちゃんの乱心、レイちゃんの危機', 'The booklet leaves out the particle の in お爺ちゃんの乱心 ("Grandpa\'s madness"), with the same meaning.'),
  33: asPrinted('最後のセーラー戦士、ヴィーナス登場', 'The booklet has a space where Toei has a comma.'),
  34: asPrinted('光り輝く銀水晶！月のプリンセス登場', 'The booklet writes 光輝く where Toei has 光り輝く ("shining"); both are read hikari kagayaku.'),
  46: asPrinted('うさぎの想いは永遠に、新たなる転生', 'The booklet has an exclamation mark where Toei has a comma, and 新しき転生 (atarashiki tensei) where Toei has 新たなる転生 (aratanaru tensei); both mean "a new rebirth".'),
  102: asPrinted('奪われた純な心! うさぎ絶体絶命', 'The booklet has 絶対絶命 where Toei has 絶体絶命, "in a desperate situation"; both are read zettai zetsumei, but 絶体絶命 is the correct spelling and 絶対絶命 a common misspelling.'),
  163: asPrinted('鏡の迷宮！ 捕えられたちびムーン', 'The booklet writes 捕らえられた where Toei has 捕えられた ("captured"), two accepted spellings of the same word.'),
  179: asPrinted('敵?　味方?　スターライツとS戦士', 'The booklet has 敵？味方！, "Enemy? Ally!", where Toei has 敵? 味方?, "Enemy? Ally?": the booklet answers the question the official title leaves open.'),
  194: asPrinted('銀河の聖戦セーラーウォーズ伝説', 'The booklet adds an exclamation mark after 銀河の聖戦.'),
};
/* sound an episode has that its cue sheet doesn't list (an unusual eyecatch), by episode number: () => HTML (a function, so
   it can link album tracks once the page has them) */
const EP_MUSIC_NOTES = {
  89: () => `Instead of the usual eyecatch, this episode shows two of Usagi's attacks without her voice: Moon Healing Escalation, then Moon Princess Halation, each with the first-season Sailor Moon logo (not Sailor Moon R's) and the cast calling out "Sailor Moon" without Usagi's usual "R!". Their sound effects are on the box set's track <a class="go" href="${esc(ALBUMS_PAGE)}#${esc(trackId('8', '30'))}" title="Show on the albums page">Sound Effects: Sailor Moon 2 (8-30)</a>: Moon Healing Escalation's at the start of the track, Moon Princess Halation's at about 1:15. The cue sheet doesn't list the eyecatch.`,   // the eyecatch and its effects confirmed by ear
};
/* an episode's site notes, under its cue sheet: the title note, then any music note */
const epTitleNote = w => { const t = [EP_TITLE_NOTES[w.n]?.(w, toeiLink(w)), EP_MUSIC_NOTES[w.n]?.()].filter(Boolean); if (!t.length) return '';
  return `<aside class="ed-box"><div class="ed-box-h">${en(t.length > 1 ? 'Site notes' : 'Site note')}</div><ul class="ednotes">${t.map(x => `<li>${en(x)}</li>`).join('')}</ul></aside>`; };
const noteList = items => `<ul class="ednotes">${items.map(h => `<li>${en(h)}</li>`).join('')}</ul>`;
/* production terms the cue sheets and lists use throughout: [term as printed, explanation ja (not shown), term en, explanation en].
   Shown as a table in English, with the booklet's term beside each. */
const GLOSSARY = [
  ['アバン／アバンタイトル', 'オープニングの前に入る場面とその曲。', 'Avant-title', 'the scene before the opening titles (a cold open), and its music. From the French avant, "before".'],
  ['A／B／TOP', '本編をCMの前後で分けた前半（A）と後半（B）。TOPはAの前、冒頭の部分。', 'A part / B part / TOP', 'the two halves of an episode\'s cue sheet, before and after the mid-episode commercial break. Some episodes also have a TOP part: the opening, before the A part.'],
  ['中コマEND', 'Aパートの終わり、CMに入るところ。', 'End of the A part', 'the end of the first half, going into the commercial break.'],
  ['アイキャッチ', 'CMの前後に入る短い映像とその曲。', 'Eyecatch', 'the short bumper before and after the mid-episode commercial break, and its music.'],
  ['サブタイトル', '各話のタイトルが出る場面の曲。', 'Subtitle', 'the music under the episode-title card.'],
  ['ブリッジ（Br.）', '場面と場面をつなぐ短い曲。', 'Bridge (Br.)', 'a short cue that links one scene to the next.'],
  ['決まり物', '変身・必殺技・サブタイトルなど、毎回同じ場面で使う曲。', 'Stock pieces', 'cues used at the same point in every episode: transformations, attacks, title cards.'],
  ['予告', '次回予告の曲。', 'Preview', 'music for the next-episode preview.'],
  ['ヒキ（引き）', '次回への期待を引く終わり方。', 'Hook', 'an ending that leaves viewers wanting the next episode.'],
  ['頭／尻', '曲の始まり／終わり。「尻合わせ」は場面の終わりに曲の終わりを合わせること。', 'Start / end', 'the beginning and end of a cue. 尻合わせ means timing the end of the music to the end of the scene.'],
  ['盛', '曲の盛り上がり。', 'Climax', 'the music swelling to a peak.'],
  ['転調', '曲の途中で調が変わること。', 'Key change', 'the music shifts to a different key partway through.'],
  ['ライブラリー', '番組のために作られたのではない、既成の音楽ライブラリーの曲。', 'Library', 'stock music from a production music library, not written for the show. sailormusic.net has more on these tracks.'],
  ['カラオケ／コーラスヌキ', 'ボーカルやコーラスを抜いたバージョン。', 'Karaoke / without chorus', 'a version of a piece without its vocals or chorus.'],
  ['SE', '効果音。', 'SE', 'sound effect.'],
  ['劇伴', 'ドラマやアニメの劇中音楽（BGM）。', 'Score', 'the show\'s background music.'],
];
/* a table, in alphabetical order of the English term: the English term, the booklet's term, what it means */
const glossary = () => `<table class="gloss"><thead><tr><th>${en('Term')}</th><th>${en('In the Memorial Music Box booklet')}</th><th>${en('Meaning')}</th></tr></thead><tbody>`
  + [...GLOSSARY].sort((x, y) => x[2].localeCompare(y[2], 'en', {sensitivity: 'base'})).map(([tj, , te, de]) => `<tr><th scope="row">${en(esc(te))}</th><td lang="ja" translate="no">${esc(tj)}</td><td>${en(esc(de[0].toUpperCase() + de.slice(1)))}</td></tr>`).join('')
  + '</tbody></table>';
label('notesBtn', UI.notes);
/* the Expand all / Collapse all pair: chevrons pointing apart (open) and together (close) */
const ALL_TOOLS = [['open', UI.openAll, 'M7 9.5l5-5 5 5M7 14.5l5 5 5-5'], ['close', UI.closeAll, 'M7 4.5l5 5 5-5M7 19.5l5-5 5 5']]
  .map(([k, t, d]) => `<button type="button" class="all-btn" data-all="${k}" title="${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="lbl">${en(esc(t))}</span></button>`).join('');

/* ---------- builders ---------- */
/* One cell, every enabled language stacked in it (Japanese, then romaji, then English).
   A line identical to an earlier one is not repeated: that earlier line also shows for the later language instead.
   fmt(text, lang) renders each line (escaping, typo marks). */
const same = (x, y) => String(x).trim().toLowerCase() === String(y).trim().toLowerCase();
function stack(a, fmt = s => esc(s)){
  const [j, r, e] = tri(a);
  const also = [[], [], []];                 // extra languages each line stands in for
  const keepR = r !== '' && !same(r, j);
  if (!keepR) also[0].push('ro');
  const keepE = e !== '' && !same(e, j) && !(keepR && same(e, r));
  if (!keepE) (same(e, j) || !keepR ? also[0] : also[1]).push('en');
  const cls = (base, extra) => base + extra.map(l => ' or-' + l).join('');
  // the Japanese and romaji lines are never machine-translated (browser auto-translate would mangle them)
  return `<span class="${cls('cv cj', also[0])}" lang="ja" translate="no">${slant(fmt(j, 'ja'))}</span>`
       + (keepR ? `<span class="${cls('cv cr', also[1])}" translate="no">${fmt(r, 'ro')}</span>` : '')
       + (keepE ? `<span class="cv ce">${fmt(e, 'en')}</span>` : '');
}
/* fixed column widths, so every table of a kind lines up the same way (widths are in styles.css); the editor's
   columns come last */
const COLS = {
  tv: ['w-m', 'w-scene', 'w-credit', 'w-time', 'ed w-notes'],
  list: ['w-mno', 'w-time', 'w-desc', 'w-cd', 'ed w-cdtrk', 'ed w-used', 'ed w-rel', 'ed w-notes'],
  film: ['w-no', 'w-mno', 'w-time', 'w-desc', 'w-cd', 'ed w-cdtrk', 'ed w-used', 'ed w-rel', 'ed w-notes'],
  filmR: ['w-no', 'w-mno', 'w-time', 'w-desc', 'w-cd', 'ed w-cdtrk', 'ed w-tvno', 'ed w-used', 'ed w-rel', 'ed w-notes'],   // + Outside M-NO.
  cdkey: ['w-mno', 'w-key', 'ed w-site', 'ed w-notes'],   // the key to the CD references (BGM List Notes)
  album: ['w-no', 'w-ttl', 'w-time', 'w-pseg', 'w-auses', 'w-arel', 'w-aref', 'w-also'],   // Same as takes the rest
};
const colgroup = kind => '<colgroup>' + COLS[kind].map(c => `<col class="${c}">`).join('') + '</colgroup>';
/* a title row spans every column */
const spanAttr = kind => `colspan="${COLS[kind].length}"`;
const tableTag = (kind, cols = kind) => `<table class="bk" data-kind="${kind}"${cols !== kind ? ` data-cols="${cols}"` : ''}>${colgroup(cols)}`;
/* a column-head row; when the table has editor's columns, a thin row above it labels which columns are the booklet's and
   which this site added (those are also shaded green, styles.css) */
function headRow(h, group = true){
  const edN = h.filter(col => /\bed\b/.test(col.c || '')).length;
  const label = t => `<span class="grp-label">${en(t)}</span>`;
  const grp = group && edN
    ? `<tr class="grp"><th colspan="${h.length - edN}">${label('Transcribed from the Memorial Music Box Booklet')}</th>`
      + `<th colspan="${edN}" class="ed">${label('Added by this site')}</th></tr>` : '';
  // a column the booklet prints has its heading in each language; one this site added (col.en) is English only
  // col.t: a ? button after the heading; a click opens the notes on the column in the pop-up box (as the Uses lists do),
  // which floats over the page, so a small table can't cut it off
  // t: a string, or lines: a string, [key, text] for a key line (its key in bold), {ja} for Japanese shown only when Japanese is on, or {en} for its English, hidden when Japanese is on without English; each on a line of its own
  const lines = t => [].concat(t).map(l => l.ja ? `<span class="tip-line tip-ja" lang="ja" translate="no">${esc(l.ja)}</span>` : l.en ? `<span class="tip-line tip-en">${esc(l.en)}</span>` : Array.isArray(l) ? `<span class="tip-line"><b>${esc(l[0])}</b> ${esc(l[1])}</span>` : `<span class="tip-line">${esc(l)}</span>`).join('');
  // col.pop: a ? whose box holds a larger piece of the page, built when opened (POP_HTML: the CD column's key table)
  const popBtn = name => `<span class="tip"><button type="button" class="tip-i tip-btn" aria-haspopup="dialog" aria-label="About this column" title="${esc(tri(POP_HTML[name].title)[2].replace(/^※/, ''))}: click to open" data-pop="${name}">?</button></span>`;
  const tip = t => `<span class="tip"><button type="button" class="tip-i tip-btn" aria-expanded="false" aria-label="About this column">?</button>`
    + `<span class="tip-src" hidden>${lines(t)}</span></span>`;
  // a booklet heading with a ?: its language lines in one box (th-h), so the ? sits after the last line showing
  // col.sub: a small note under the heading (a cue sheet's Notes: "Added by this site")
  return grp + '<tr class="cols">' + h.map(col => `<th class="${col.c || ''}">${col.en ? `<span class="cv en1">${esc(col.en)}</span>` : col.t || col.pop ? `<span class="th-h">${stack(col.h)}</span>` : stack(col.h)}${col.sub ? label(col.sub) : ''}${col.t ? tip(col.t) : ''}${col.pop ? popBtn(col.pop) : ''}</th>`).join('') + '</tr>';
}
/* stack() line formatter for headings: a misprint (f) corrected in place in the Japanese line, an editor's note
   (n = {t, u}) after the English one. Table rows put theirs in the Notes column instead (rowNotes below). */
const lineFmt = (f, n) => (s, l) => l === 'ja' ? jaFix(s, f) : esc(s) + (l === 'en' && n ? edNote(n.t, n.u, n.t) : '');

/* ---------- the Notes column ----------
   Table cells keep the booklet's text exactly as printed. Anything the editor adds (a correction, an explanation, a
   source) goes in the row's Notes column, numbered; a marker with the same number in the cell shows where it applies. */
const mk = (k, cls) => k ? `<sup class="mk${cls ? ' ' + cls : ''}" data-n="${k}"></sup>` : '';
/* web addresses written in a note's text ("reddit.com/r/…") become links */
const linkify = html => html.replace(/\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|net|org|jp)\/[^\s<)"]*[^\s<)".,;])/gi,
  url => `<a href="${url.startsWith('http') ? url : 'https://' + url}" target="_blank" rel="noopener">${url}</a>`);
/* "the box-set tray card for Disc 2" links to that card's scan (images/tray-cards, from VGMdb), "the box-set tray cards" to the box set's VGMdb page (albums.js) */
const cardLinks = html => {
  const A = window.MMB_ALBUMS || {}, a = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${text}</a>`;
  return html.replace(/box-set tray card for Disc (\d+)/g, (m, d) => A[d]?.card ? a(A[d].card, m) : m)
    .replace(/box-set tray cards/g, m => A.MMB?.v ? a(`https://vgmdb.net/album/${A.MMB.v}`, m) : m);
};
const noteText = s => jaWords(cardLinks(linkify(esc(s))));
const printedAs = p => ` <span class="was">(printed ${jaWords(esc(p))})</span>`;
/* an editor's note is stored as "[Editor's note: …]"; in its own column the brackets and label are dropped */
const edText = t => t.replace(/^\[Editor's note:\s*/, '').replace(/\]$/, '').replace(/^./, c => c.toUpperCase());
const goTitle = id => id.startsWith('q-') ? 'Show in the movie cue sheet' : 'Show in the BGM list';
/* a row's notes, numbered in the order their markers appear across the row: credit/code, description, time, CD.
   Returns the note list and the number each marker should show (0 = none). */
function rowNotes(r){
  const items = [], mark = {cl: []};
  const add = html => items.push(html);
  (r.cl || []).forEach(([p, t, fix, note], i) => {
    // the R movie renumbering notes already say what the cue sheet prints ("M-203 here is actually M-210A")
    const saysPrinted = note && /^The R Movie cue sheet numbering is different/.test(note);
    if (fix) mark.cl[i] = add(`<b>${t ? goLink(t, fix, goTitle(t)) : esc(fix)}</b>${saysPrinted ? '' : printedAs(p)}.${note ? ' ' + noteText(note) : ''}`);
    else if (note) mark.cl[i] = add(noteText(note));   // a note on a credit that stands as printed
  });
  if (r.cx) mark.code = add(`<b>${extOr(r.cx[1], esc(r.cx[0]), '')}</b>${printedAs(r.c)}. ${noteText(r.cx[2])}`);
  if (r.dx) {
    const f = r.dx, fix = f.u ? ext(f.u, esc(f.c), '') : f.g ? goLink(f.g, f.c, goTitle(f.g)) : esc(f.c);
    mark.dx = add(`<b lang="ja">${fix}</b>${printedAs(f.p)}. ${noteText(f.n)}`);
  }
  if (r.dn) mark.dn = add(noteText(edText(r.dn.t)) + (r.dn.u ? ` ${ext(r.dn.u, '(source)', '')}` : ''));
  if (r.tx) mark.tx = add(`<b>${jaWords(esc(r.tx.c))}</b>${printedAs(r.tx.p)}. ${noteText(r.tx.n)}`);
  // CD notes open with "Book prints 1-18;", which the "(printed …)" already says; a CD place in one (3-11-1, R-7-3,
  // 歌-5-8) links to that track on the albums page
  const cdRefs = h => h.replace(/(^|[\s(])((?:ST[12]|SS|EX|R|S|歌|\d{1,2})-\d{1,2}(?:-\d{1,2})?(?:-\d)?)(?=[\s).,;:]|$)/g, (m, pre, place) => {
    const o = parseCd(place);
    return o && ALBUMS[o.code]?.t[o.key] ? `${pre}<a class="go" href="${ALBUMS_PAGE}#${trackId(o.code, o.key)}" title="Show on the albums page">${place}</a>` : m;
  });
  // the corrected place links to its track on the albums page; a source address (cdu) goes on the catalog number the
  // note names (CODC-1087), or failing one, on the corrected place
  const at = r.cdx && r.cdx !== NO_CD && parseCd(r.cdx), track = at && ALBUMS[at.code]?.t[at.key];
  const cat = h => r.cdu ? h.replace(/\b([A-Z]{2,5}-\d{3,5})\b/, m => ext(r.cdu, m, '')) : h;
  const place = r.cdx === NO_CD ? 'Not on the CD' : 'CD ' + esc(r.cdx);
  if (r.cdx) mark.cd = add(`<b>${track ? `<a class="go" href="${ALBUMS_PAGE}#${trackId(at.code, at.key)}" title="Show on the albums page">${place}</a>` : extOr(r.cdu, place, '')}</b>${r.cd ? printedAs(r.cd) : ' <span class="was">(no CD printed)</span>'}. `
    + cat(cdRefs(noteText(r.cdn.replace(/^Book prints [^;]+;\s*/, '').replace(/^./, c => c.toUpperCase())))));
  else if (r.cdn) mark.cd = add(cdRefs(noteText(r.cdn)));   // a note on a CD entry that stands as printed
  return {items, mark};
}
// extra: this site's links after the notes (the song a row plays, on the songs page)
const notesCell = (n, extra = '') => `<td class="ed notes">${n.items.map((h, i) => `<p>${mk(i + 1)} ${h}</p>`).join('')}${extra}</td>`;

/* a description cell, as printed: a marker after a misprint in the Japanese line (or at the end of the cell while
   Japanese is off), and one at the end for an editor's note. End-of-cell markers go on every line and styles.css shows
   only the one on the last line showing. */
const dcells = (a, f, kf, kn) => `<td>${stack(a, (s, l) =>
  (l === 'ja' && f ? esc(s).replace(esc(f.p), esc(f.p) + mk(kf)) : esc(s)) + (l !== 'ja' ? mk(kf, 'end noja') : '') + mk(kn, 'end'))}</td>`;
const cdCell = (r, k) => esc(r.cd) + mk(k);
/* a BGM-list code: as printed, or with its variant word in each language (r.cn: M-16 ラジオトーン / M-16 radio tone) */
function codeCell(r, k){
  return (r.cn ? stack(r.cn) : esc(r.c)) + mk(k);
}
/* a cue-sheet credit: a cue code reads the same in every language; variant words after it (ラジオトーン) and other credits
   (ライブラリー, songs…) show each language that is switched on. Each code links to its row in the BGM lists (or the film
   cue sheet that lists it). r.cl = [[printed, target, corrected, note], …] in printed order; a misprinted code stays as
   printed, links to the corrected cue's row, and carries a marker for its note. A note with no correction (corrected
   null) annotates a credit that stands as printed. */
function creditCell(r, mark){
  const one = s => {
    let out = '', at = 0;
    (r.cl || []).forEach(([p, t, fix], n) => {
      const i = s.indexOf(p, at); if (i < 0) return;
      out += esc(s.slice(at, i)) + (t ? goLink(t, p, goTitle(t)) : esc(p)) + mk(mark?.cl[n]);
      at = i + p.length;
    });
    return out + esc(s.slice(at));
  };
  return stack(r.c, one);
}

/* ---------- related info: what each code points to, and where each cue is used ---------- */
/* how pieces relate (data.js rel: [piece, related, kind, what, basis, note], each read "piece is a <kind> of related"),
   indexed both ways by piece: its code (M-601A) or, for a piece with none, its CD place (9-20, 歌-6-3, 3-8-1) */
const REL = {};
(D.rel || []).forEach(([a, b, kind, what, basis, note]) => {
  (REL[a] ||= []).push({other: b, kind, what, basis, note, back: false});
  (REL[b] ||= []).push({other: a, kind, what, basis, note, back: true});
});
/* each kind as the other piece's role, seen from this row: [the other piece is what this one derives from, the other piece
   derives from this one]; {W} = the detail */
const REL_ROLE = {
  without: ['the full version (this is without {W})', 'without {W}'], only: ['the full version (this is {W} only)', '{W} only'],
  solo: ['the full piece (this is its {W} solo)', '{W} solo'], excerpt: ['the whole piece (this is {W})', 'part of this ({W})'],
  edit: ['the unedited piece', 'an edit ({W})'], processed: ['the unprocessed piece', 'processed {W}'],
  tempo: ['the original tempo', '{W} version'], bridge: ['the full piece (this is its bridge version)', 'bridge version'],
  version: ['the original (this is the {W} version)', '{W} version'], karaoke: ['the vocal version', 'karaoke ({W})'],
  instrumental: ['the vocal version', 'instrumental ({W})'], 'music box': ['the song', 'music box version ({W})'],
  contains: ['part of this ({W})', 'the longer piece (this is {W})'], continues: ['continues into this', 'continues from this'],
  arrangement: ['the original (this arranges it)', 'an arrangement'], variant: ['the original', 'a variant'],
  quotes: ['quoted in this', 'quotes this'], same: ['the same recording', 'the same recording'],
  recording: ['another recording of the song', 'another recording of the song'],
  size: ['the full-length song (this is the {W})', '{W}'],
  uses: ['source of the melody', "uses this song's melody"]};
const BASIS = {booklet: 'from the Memorial Music Box booklet', 'tray card': 'from the tray card', 'track titles': 'from the track titles',
  'by ear': 'found by ear', 'audio match': 'found from the audio'};
/* a BGM-list code's place on the CD (corrections applied), for linking a related piece to its album track */
let CODE_PLACE;   // built on first use (NO_CD is defined further down)
const codePlace = code => {
  if (!CODE_PLACE) { CODE_PLACE = {}; D.bgm.forEach(b => b.cats.forEach(c => c.r.forEach(r => { const pl = r.cdx && r.cdx !== NO_CD ? r.cdx : r.cd;
    if (r.c && r.c !== '—' && pl) CODE_PLACE[r.c] = pl; }))); }
  return CODE_PLACE[code];
};
/* the BGM-list code at a CD place (2-23-1 → B-4), the reverse of codePlace */
let PLACE_CODE;
const placeCode = place => {
  if (!PLACE_CODE) { codePlace(''); PLACE_CODE = {}; Object.entries(CODE_PLACE).forEach(([c, pl]) => { PLACE_CODE[pl] ??= c; }); }
  return PLACE_CODE[place];
};
/* a BGM-list code printed with a word (M-40 ストリングスヌキ), in each language (r.cn: M-40 without strings) */
let CODE_NAME;
const codeName = code => {
  if (!CODE_NAME) { CODE_NAME = {}; D.bgm.forEach(b => b.cats.forEach(c => c.r.forEach(r => { if (r.cn) CODE_NAME[r.c] = r.cn; }))); }
  return CODE_NAME[code];
};
/* a related piece's link: on the albums page its album track (in the page), else its BGM-list row, else its album track
   on the albums page; and its label (a CD place adds the track's title) */
/* the album names a Related tag uses to tell two same-titled pieces apart (Music Box, Song Box, SuperS...) */
const ALBUM_EN = {'歌': 'Song Box', MC: 'Sailor Moon', R: 'R', S: 'S', SS: 'SuperS', ST1: 'Sailor Stars 1', ST2: 'Sailor Stars 2', EX: 'Sailor Moon EX'};
/* the album a CD place is on, in English: Music Box, Song Box, SuperS, Sailor Moon EX... */
function albumName(place){
  const o = parseCd(String(place).replace(/[a-z]$/, ''));
  return !o ? '' : /^\d+$/.test(o.code) ? 'Music Box' : ALBUM_EN[o.code] || '';
}
/* a CD place as this site writes it: the booklet's codes for the TV albums (R-8-3, SS-12, ST1-1, EX-9-1), SM for the
   first Music Collection (the booklet's code for it, S, is also the S Music Collection's; the data keeps its own key,
   MC, which also names the albums page's anchor), and a single's catalog number */
const SHOWN_CODE = {MC: 'SM'};
const shownPlace = place => String(place).replace(/^MC(?=-)/, c => SHOWN_CODE[c])
  .replace(/^(CODC|CODA|FMDC)(\d+)-/, '$1-$2 · ');   // a single: its catalog number, then the track (CODC-8995 · 1)
/* the two box sets are named, whichever languages are on: Music · 5-21-2, Song · 3-10 */
function placeLabel(place){
  const o = parseCd(String(place).replace(/[a-z]$/, ''));   // a part of a piece keeps its letter (3-11-3a)
  return esc(!o ? place : /^\d+$/.test(o.code) ? `Music · ${place}` : o.code === '歌' ? `Song · ${place.slice(2)}` : shownPlace(place));
}
function relTarget(key){
  const code = !parseCd(key), place = code ? codePlace(key) : key, o = parseCd(place);
  const track = o && ALBUMS[o.code]?.t[o.key], tname = track ? track[track.length - 1] : '';
  const who = o && ALBUMS[o.code]?.ar?.[o.key]?.[2]?.replace(/^[A-Za-z ]+: /, '');   // the singer(s), in English
  const label = code ? key : `${shownPlace(key)}${tname ? ' ' + tname : ''}${who ? ` (${who})` : ''}`;   // plain text, for the tooltip
  // shown: just the title (and singer); the album and track stay in the tooltip
  const html = code ? (codeName(key) ? stack(codeName(key)) : esc(key)) : `${tname ? esc(tname) : placeLabel(key)}${who ? ` (${esc(who)})` : ''}`;
  const id = code ? cueId(key) : 'cue-cd-' + key;
  if (VIEW === 'albums' && track) return {label, html, href: '#' + trackId(o.code, o.key)};
  if (ROW_PANEL[id]) return {label, html, href: rowHref(id), go: id};
  if (track) return {label, html, href: ALBUMS_PAGE + '#' + trackId(o.code, o.key)};
  return {label, html};
}
/* a BGM-list row's relation keys: its code (or, with none, its CD place), and the whole track its piece is on */
const relKeys = r => { const pl = r.cdx && r.cdx !== NO_CD ? r.cdx : r.cd, o = parseCd(pl);
  return [r.c !== '—' ? r.c : pl, o ? `${o.code}-${o.key}` : '']; };
/* a film row's Related keys: its CD place and, for a piece, the whole track (10-27-1 and 10-27: a relation recorded on the
   track, such as a melody it uses in every piece) */
const filmRelKeys = r => { const pl = r.cdx && r.cdx !== NO_CD ? r.cdx : r.cd, o = parseCd(pl);
  return [pl, o && o.piece ? `${o.code}-${o.key}` : '']; };
/* links to the songs page: a cue-sheet row that plays a song (its sg), and a piece that is a version of one (SONG_OF) */
const songById = id => (D.songs || []).find(g => g.id === id);
const songTitle = g => tri(g.t)[2];
const songLinks = ids => (ids || []).map(songById).filter(Boolean).map(g =>
  `<p class="song-ref"><a class="go song-link" href="${esc(SONGS_PAGE)}#song-${esc(g.id)}" title="Show the song on the Songs page">${en('\u266a ' + esc(songTitle(g)))}</a></p>`).join('');
let SONG_OF;
const songsOf = keys => {
  if (!SONG_OF) { SONG_OF = {}; (D.songs || []).forEach(g => songVersions(g).forEach(v => [v.key, keyPlace(v.key), ...alsoOn(keyPlace(v.key))].filter(Boolean)
    .forEach(k => { (SONG_OF[k] ||= new Set()).add(g.id); const c = !parseCd(k) ? null : placeCode(k); if (c) (SONG_OF[c] ||= new Set()).add(g.id); }))); }
  return [...new Set(keys.flatMap(k => [...(SONG_OF[k] || [])]))].filter(id => songUsed(songById(id)));   // only songs the songs page lists
};
/* the Related cell: a piece's relations (keys: its code, its CD place), as the Uses cell: a button, then a list of the
   other pieces, each with its role (Without drums, Karaoke, The full version...) */
function relCell(keys, cls = 'du'){
  keys = [...new Set(keys.filter(Boolean))];
  const seen = new Set();
  const list = keys.flatMap(k => REL[k] || []).filter(x => x.kind !== 'same').filter(x => {   // same recordings: the Same as column
    const id = x.kind + '|' + x.other + '|' + x.back; if (seen.has(id) || keys.includes(x.other)) return false; seen.add(id); return true; });
  const sgs = VIEW === 'songs' ? [] : songsOf(keys);   // the song it is a version of, as the list's first line
  if (!list.length && !sgs.length) return `<td class="${cls}"></td>`;
  const n = list.length + sgs.length, count = `${n} related`;
  const toggle = `<button type="button" class="du-toggle" aria-expanded="false" title="Show or hide the related pieces">${en(count)}<svg class="du-chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const phrase = x => {
    let t = REL_ROLE[x.kind]?.[x.back ? 1 : 0] || x.kind;
    t = t.replace(' ({W})', x.what ? ' (' + x.what + ')' : '').replace('{W}', x.what || '');
    return t[0].toUpperCase() + t.slice(1);
  };
  // two related pieces with the same title: name the album; two from the same album (pieces of one track): their codes
  const tag = new Map(), dupOf = keyOf => { const ks = list.map(keyOf); return new Set(ks.filter((k, i) => ks.indexOf(k) !== i)); };
  const dupTitle = dupOf(x => relTarget(x.other).html), dupAlbum = dupOf(x => relTarget(x.other).html + '|' + albumName(x.other));
  list.forEach(x => { const h = relTarget(x.other).html; if (!dupTitle.has(h)) return;
    tag.set(x, dupAlbum.has(h + '|' + albumName(x.other)) ? placeCode(x.other) || shownPlace(x.other) : albumName(x.other)); });
  // one related piece; in a group (bare) its phrase is the group's heading, so the line shows only the piece
  const line = (x, t, bare) => {
    const src = (BASIS[x.basis] || x.basis) + (x.note ? ': ' + x.note : '');
    const tg = relTarget(x.other), title = `${tg.label}: ${t}. ${src[0].toUpperCase() + src.slice(1)}`;
    const alb = tag.get(x);
    // the relationship first ("Karaoke: ..."), as a group's heading comes before its pieces
    const body = `<span class="ref-go">${tg.href ? REF_ICON : ''}</span><span class="du-text">`
      + (bare ? '' : `<span class="du-desc">${en(esc(t))}:</span> `)
      + `<span class="du-ep" translate="no">${tg.html}${alb ? ` <span class="du-alb">· ${esc(alb)}</span>` : ''}</span></span>`;
    return `<li class="du-use">${tg.href ? `<a class="go ref-link" href="${esc(tg.href)}"${tg.go ? ` data-go="${esc(tg.go)}"` : ''} title="${esc(title)}">${body}</a>`
      : `<span class="ref-link" title="${esc(title)}">${body}</span>`}</li>`;
  };
  // pieces that share a phrase (several tracks that use this song's melody) go under one heading, in first-seen order
  const groups = new Map();
  list.forEach(x => { const t = phrase(x); groups.set(t, [...(groups.get(t) || []), x]); });
  const songLine = id => { const g = songById(id);
    return `<li class="du-use"><a class="go ref-link" href="${esc(SONGS_PAGE)}#song-${esc(id)}" title="Show the song on the Songs page"><span class="ref-go">${REF_ICON}</span><span class="du-text"><span class="du-desc">${en('The song')}:</span> <span class="du-ep">${stack(tri(g.t))}</span></span></a></li>`; };
  const html = sgs.map(songLine).join('') + [...groups].map(([t, xs]) => xs.length === 1 ? line(xs[0], t)
    : `<li class="du-group"><span class="du-gh">${en(esc(t))}:</span><ul>${xs.map(x => line(x, t, true)).join('')}</ul></li>`).join('');
  return `<td class="${cls}">${toggle}<ul class="du-uses" hidden>${html}</ul></td>`;
}
/* the id of a cue-sheet row: TV rows r-TV-98-B-19, film rows q-MOVIE-R-6 (the film tables double as music lists).
   A few episodes repeat an M number in another part, and three print one twice in a part: the second gets -2. */
const ROW_ID = new Map();
D.works.forEach(w => { const seen = new Set(); w.parts.forEach(p => p.r.forEach(r => {
  let id = w.type === 'movie' ? filmRowId(w, r) : `r-${w.id}-${p.k[0]}-${r.m}`;
  if (seen.has(id)) id += '-2';
  seen.add(id); ROW_ID.set(r, id);
})); });
/* every use of every cue, by the target's row id: [{w, rows: [{id, part, m}]}] in page order (TV episodes, then films).
   A row naming a song and giving its recording (sgp: "La Soldier" with vocals, CODC227-1) is a use of that track. */
const USES = {};
const useTargets = (w, r) => new Set([...(r.cl || []).map(c => c[1]), ...(r.sgp || []).map(x => x && 'cue-cd-' + x),
    // a TV row whose credit links nowhere but whose CD the editor supplied (a music box: 8-28) is a use of that track
    ...(w.type !== 'movie' && r.cdx && r.cdx !== '—' && !(r.cl || []).some(c => c[1]) ? ['cue-cd-' + r.cdx] : [])].filter(Boolean));
/* the row whose credit cell a row shares (r.sh: the book prints one merged cell over several M rows), or null. The merged
   cell is one play, so what a row plays that its head row plays too is one use, the head row's (TV-185 B-17/18) */
const shareHead = (p, r) => r.sh ? p.r.find(h => h.m === r.sh && !h.sh) || null : null;
[...D.works.filter(w => w.type !== 'movie'), ...D.works.filter(w => w.type === 'movie')].forEach(w => w.parts.forEach(p => p.r.forEach(r => {
  const head = shareHead(p, r), headTs = head ? useTargets(w, head) : new Set();
  [...useTargets(w, r)].filter(t => !headTs.has(t)).forEach(t => {
    const list = USES[t] || (USES[t] = []);
    let e = list[list.length - 1];
    if (!e || e.w !== w) list.push(e = {w, rows: []});
    e.rows.push({id: ROW_ID.get(r), part: w.type === 'movie' ? null : p.k[0], m: r.m, d: r.d});   // d: the row's description, for the albums page
  });
})));
/* a film row that plays its own piece is one of that piece's uses (a film table is the film's cue sheet and its music
   list at once): by row id, the use it adds to its own Uses list, and to the list of any row elsewhere reusing it */
const OWN_USE = {};
D.works.filter(w => w.type === 'movie').forEach(w => w.parts.forEach(p => p.r.forEach(r => {
  if (!(r.cl || []).some(c => c[1])) { const id = ROW_ID.get(r); OWN_USE[id] = {w, rows: [{id, part: null, m: r.m, d: r.d}]}; }
})));
/* theme songs heard in every episode of a season, or of a run of its episodes (the openings and endings): the cue sheets
   never list them, so each is one line in its recording's Uses list, counted once per episode. By CD place (2-2):
   [{s, r, n, from, to}] */
const THEME_USES = {}, THEME_SONG = {};   // THEME_SONG: a version on no album, by its song: [{s, r, n, from, to, w, x}]
(D.themes || []).filter(t => !t.l).forEach(t => {   // t.l: the cue sheet lists it already (episode 200's ending), so not counted again
  const ns = D.works.filter(w => w.type === 'tv' && w.s === t.s && w.n && (!t.a || w.n >= t.a && w.n <= t.b)).map(w => w.n);
  const sp = (t.o || []).filter(id => D.works.some(w => w.id === id)).length;   // works with no episode number (the SuperS special)
  const e = {s: t.s, r: t.r, n: ns.length + sp, from: Math.min(...ns), to: Math.max(...ns), sp, w: t.w, x: t.x, c: t.c};
  if (t.p) (THEME_USES[t.p] ||= []).push(e); else (THEME_SONG[t.g] ||= []).push(e);
});
// a recording with no BGM-list row goes by its CD place (cue-cd-2-2), as bgmRowId does
const themesOf = id => String(id || '').startsWith('cue-cd-') ? THEME_USES[id.slice(7)] || [] : [];
const THEME_WORDS = {opening: ['毎回のオープニング', 'Maikai no oopuningu', 'Opening theme, every episode'],
  ending: ['毎回のエンディング', 'Maikai no endingu', 'Ending theme, every episode']};
// one season's line: the episodes, linked to the season on the TV page, and what it is
/* a theme's run of episodes, for its Uses line: the short label (Eps 128–140 & SP) and the hover text */
const themeEps = t => `Eps ${t.from}–${t.to}${t.sp ? ' &amp; SP' : ''}`;
const themeTitle = t => `Episodes ${t.from}–${t.to}${t.sp ? ' and the special' : ''}: ${THEME_WORDS[t.r][2].toLowerCase()} (not listed in the cue sheets)`;
const themeLine = t => `<li class="du-use"><a class="go ref-link" href="${esc(pageHref('tv'))}#sec-${esc(t.s)}" title="${esc(themeTitle(t))}">`
  + `<span class="ref-go">${REF_ICON}</span><span class="du-text"><span class="du-ep">${en(themeEps(t))}</span>${REF_SEP}<span class="du-desc">${stack(THEME_WORDS[t.r])}</span></span></a></li>`;
/* a BGM list or film row's Uses cell: the same "N uses" button and list as the albums page's Uses column */
const usedCell = (id, self) => usesCell(id, self, 'ed du');
/* a BGM list or film row's CD / Track cell: the album its CD position points to (cover) and the track (place and title),
   from albums.js, with any CD correction applied. */
const ALBUMS = window.MMB_ALBUMS || {};
/* a CD correction of — : the booklet prints a CD place, but the piece isn't on any CD (M-110B: 8-21-1 is really M-111B) */
const NO_CD = '—';
/* a BGM list row's id: cue-M-206 by its code; a row the booklet gives no code (an instrumental or music-box version, M-NO. —)
   goes by its CD place instead, cue-cd-9-20, so album rows and cue-sheet credits can still link to it */
const bgmRowId = r => r.c !== '—' ? cueId(r.c) : (r.cdx && r.cdx !== NO_CD ? r.cdx : r.cd) ? 'cue-cd-' + (r.cdx && r.cdx !== NO_CD ? r.cdx : r.cd) : '';
/* the track number, and the piece within it after a hyphen as in the booklet's own key (p.104: 1-1-1 = disc 1, track 1, first piece) */
/* a CD position: album code (a box-set disc number, or R, S, SS, ST1, ST2, EX, 歌, or a single's catalog number without its
   hyphen, CODC8995), then track and piece; 歌 adds its
   disc first. key = the track's key in albums.js (歌: disc-track). */
const CD_RE = /^(\d+(?=-)|(?:CODC|CODA|FMDC)\d+(?=-)|ST[12]|SSM|SS|SM|RM|MC|EX|R|S|歌)-?(\d+)(?:-(\d+))?(?:-(\d+))?$/;
function parseCd(cd){
  const o = CD_RE.exec(cd || ''); if (!o) return null;
  const multi = o[1] === '歌';
  return {code: o[1], disc: multi ? o[2] : '', n: multi ? o[3] : o[2], piece: multi ? o[4] : o[3], key: multi ? o[2] + '-' + o[3] : o[2]};
}
/* a track's id on the albums page (al-7-22, al-歌-2-10) */
const trackId = (code, key) => `al-${code}-${key}`;
/* an album's cover as a small square thumbnail, as on the albums page (its closed-state picture, th, when it has one) */
const cover = al => `<img class="cover" src="${esc(al.th || al.img)}" alt="" loading="lazy" width="44" height="44">`;
/* two codes on one piece (albums.js x): each one's letter, in the order they play (3-11-3: J-12B is a, F-5B is b) */
function partLetter(code, key, c){
  const x = ALBUMS[code]?.x?.[key];
  if (!x || !x[c] || x[c][3] === 'layered') return '';   // layered codes both cover the whole piece: no letters
  const same = Object.entries(x).filter(([, v]) => v[0] === x[c][0]).sort((a, b) => a[1][1] - b[1][1]);
  return 'abcdefgh'[same.findIndex(([k]) => k === c)];
}
/* a CD position as one cell: the cover (a link to the album on the albums page, its full name in the tooltip) beside
   the place in the booklet's form, corrected (8-3-1, R-8-3, 歌-2-10; a link to the track), and the track's title;
   c = the row's code, for a part of a shared piece (3-11-3a) */
function cdCells(cd, c){
  if (!cd || cd === NO_CD) return '<td class="ed"></td>';
  const o = parseCd(cd), al = o && ALBUMS[o.code], at = al && al.t[o.key];
  // a box-set disc only when the track exists; another album even without its title
  // a piece the booklet names but the CD has no audio for (3-11-5, M-105B SE; its note says so): nothing to show
  if (al && o.piece && al.s?.[o.key] && +o.piece > al.s[o.key].length) return '<td class="ed"></td>';
  if (al && (at || !al.p)) {
    // a disc of a set listed by disc (the song box): that disc's own cover, title and section
    const disc = o.disc && al.dn?.[o.disc];
    const name = disc ? `Disc ${o.disc}: ${disc[1]}` : al.n.length === 2 ? `${al.n[0]} / ${al.n[1]}` : al.n.join(' / ');
    const letter = c && o.piece ? partLetter(o.code, o.key, c) : '';
    const place = `${o.code}-${o.key}${o.piece ? '-' + o.piece : ''}${letter}`;
    // the cover, and beside it the place above the title
    return `<td class="ed"><div class="trk"><a href="${ALBUMS_PAGE}#al-${esc(o.code)}${disc ? '-' + esc(o.disc) : ''}" title="${esc(name)}">${cover(disc ? {img: disc[2]} : al)}</a>`
      + `<div class="tname"><a class="go tno" translate="no" href="${ALBUMS_PAGE}#${trackId(o.code, o.key)}" title="Show on the albums page">${placeLabel(place)}</a>`
      + `${at ? stack(at) : ''}</div></div></td>`;
  }
  return `<td class="ed"><div class="trow"><span class="tno" translate="no">${esc(cd)}</span></div></td>`;
}
const pageTag = (a, b) => `<div class="page">${b && b !== a ? 'pp. ' + a + '–' + b : 'p. ' + a}</div>`;
/* a heading note that also carries a ※ note (p.124): keep only the heading part */
const headPart = x => [x[0].split('※')[0].trim(), x[1].split('※')[0].trim().replace(/\.$/, ''), x[2].split(' ※')[0].trim().replace(/\.$/, '')];
const plainNotes = D.notes.filter(n => !n.h);
const headings = D.notes.filter(n => n.h);
/* the booklet's notes under a table (or atop a page): one note as is; several grouped by language, all the Japanese
   notes, then all the romaji, then all the English, each note its own paragraph within them */
function noteBlock(list){
  if (list.length < 2) return list.map(n => `<p class="note">${tx(n.x, null, 'full')}</p>`).join('');
  const t = document.createElement('template');
  const parts = list.map(n => {
    t.innerHTML = tx(n.x, null, 'full');
    const g = c => t.content.firstElementChild.querySelector(':scope>.' + c);
    return {ja: g('ja'), ro: g('ro'), en: g('en')};
  });
  const latin = p => p.ja.classList.contains('or-ro');   // Japanese in Latin letters: it is its own romaji
  const anyRo = parts.some(p => p.ro || latin(p));
  // romaji on, for a note with none: its Japanese if that's in Latin letters, else its English stands in (as for one note)
  const col = f => parts.map(p => `<span class="np">${f(p)}</span>`).join('');
  return `<p class="note grouped"><span class="tx full"><span class="ja" lang="ja" translate="no">${col(p => p.ja.innerHTML)}</span>`
    + (anyRo ? `<span class="ro" translate="no">${col(p => (p.ro || (latin(p) ? p.ja : p.en)).innerHTML)}</span>` : '')
    + `<span class="en">${col(p => p.en.innerHTML)}</span></span></p>`;
}
const bookNotes = D.notes.filter(n => n.x[0].includes('※')).map(n => {
  const k = n.x[0].indexOf('※'); const r = n.x[1].indexOf('※'); const e = n.x[2].indexOf('※');
  return {...n, x: [n.x[0].slice(k), r >= 0 ? n.x[1].slice(r) : n.x[1], e >= 0 ? n.x[2].slice(e) : n.x[2]]};
});

/* one section of a BGM list: its table, any note printed under it, and its page */
function catHtml(c, heart = true){
  const head = c.tt ? UI.bgmHead.map(col => col.h[0] === '内容' ? {h: ['曲タイトル', 'Kyoku taitoru', 'Song title']} : col) : UI.bgmHead;
  let html = `<div class="cat"><div class="scroll">${tableTag('list')}<thead>
      <tr><th ${spanAttr('list')} class="cap">${stack(c.n)}</th></tr>${headRow([...head, ED_HEAD.cd, ED_HEAD.used, ED_HEAD.rel, ED_HEAD.notes])}</thead><tbody>`;
  c.r.forEach(r => {
    const id = bgmRowId(r), n = rowNotes(r);
    html += `<tr${id ? ` id="${esc(id)}"` : ''}><td class="code">${codeCell(r, n.mark.code)}</td><td class="tm" translate="no">${tm(r.t)}</td>`
      + `${dcells(r.d, r.dx, n.mark.dx, n.mark.dn)}<td class="num" translate="no">${r.cd ? cdCell(r, n.mark.cd) : '<span class="blank"></span>' + mk(n.mark.cd)}</td>${cdCells(r.cdx || r.cd, r.c)}`
      + `${id ? usedCell(id) : '<td class="ed"></td>'}${relCell(relKeys(r), 'ed du')}${notesCell(n)}</tr>`;
  });
  return html + `</tbody></table></div>${noteBlock(bookNotes.filter(n => n.c === c.id))}${pageTag(c.pp[0] ?? c.p, c.pp[1])}${heart ? '<div class="heart" aria-hidden="true">❤</div>' : ''}</div>`;
}
function renderBgm(s){
  let html = `<div class="bgm-head"><div class="sheets">`;
  if (s.img) html += `<img src="${s.img}" alt="${esc(s.alt)}" loading="lazy">`;
  html += '</div></div><div class="cats">';
  let lastSession = null, sessions = 0;
  s.cats.forEach(c => {
    if (c.g && JSON.stringify(c.g) !== lastSession) {
      // a second drawing (Sailor Stars: the additions list's cover) heads the second recording session, the part it covers
      if (++sessions === 2 && s.img2) html += `<div class="bgm-head later"><div class="sheets"><img src="${s.img2}" alt="${esc(s.alt2)}" loading="lazy"></div></div>`;
      html += `<div class="session"><span>${stack(c.g)}</span></div>`; lastSession = JSON.stringify(c.g);
    }
    html += catHtml(c);
  });
  html += '</div>';
  return html;
}

/* the R movie table's Outside M-NO. column: the code the other cue sheets print for this row's piece (their credits link here) */
let TV_CODE;
function tvNoCell(id){
  if (!TV_CODE) { TV_CODE = {}; D.works.filter(w => w.type === 'tv' || w.type === 'special').forEach(w => w.parts.forEach(p => p.r.forEach(r =>
    (r.cl || []).forEach(([printed, target]) => { if (target?.startsWith('q-MOVIE-R-')) TV_CODE[target] ??= printed; })))); }
  const c = TV_CODE[id];
  return `<td class="code ed" translate="no">${c ? esc(c) : ''}</td>`;
}
function cueTable(w, noCap){
  const film = w.type === 'movie';
  const kind = film ? 'film' : 'tv', tvno = w.id === 'MOVIE-R', cols = tvno ? 'filmR' : kind, nc = spanAttr(cols);   // title rows span every column
  let html = `<div class="scroll">${tableTag(kind, cols)}<thead>`
    + (noCap ? '' : `<tr><th ${nc} class="cap">${stack(w.h, lineFmt(w.hx))}</th></tr>`);
  // the Make Up!, SuperS and Ami film tables head their first column "M" instead of "NO."
  if (film) html += headRow([...(FILMS[w.id].m ? [{h: ['M','M','M'], c: 'num'}, ...UI.qHead.slice(1)] : UI.qHead), ED_HEAD.cd, ...(tvno ? [ED_HEAD.tvno] : []), ED_HEAD.used, ED_HEAD.rel, ED_HEAD.notes]);
  html += '</thead>';
  w.parts.forEach(p => {
    html += '<tbody>';
    if (p.seg) html += `<tr><th ${nc} class="cap">${stack(p.seg)}</th></tr>`;
    // a TV cue sheet's part: its name, then the column heads; only Notes is this site's, so it says so itself
    if (!film) html += `<tr class="part"><th ${nc}><span class="part-name">${stack(UI.part(p.k[0]))}</span></th></tr>`
      + headRow([...UI.epHead, {...ED_HEAD.notes, sub: 'Added by this site'}], false);
    // credit cells that the book prints merged across several M rows
    const span = {};
    p.r.forEach(r => { if (r.sh) span[r.sh] = (span[r.sh] || 1) + 1; });
    // and the reverse (TV-78 B-26): one M row whose number and description cover several credits ("cont" rows)
    const more = p.r.map(() => 0);
    p.r.forEach((r, i) => { if (r.cont) { let j = i - 1; while (p.r[j].cont) j--; more[j]++; } });
    // a TV table's Notes cell spans a merged credit's rows too when the rows after the first add nothing of their own
    // but the same song (TV-185 B-17/18: one play of "To the Shooting Star" across two scenes), or only the same notes
    // again (TV-114 B-24/25: the shared credits' R Movie renumbering notes, repeated on each row)
    const sameSongs = (a, b) => (a.sg || []).join() === (b.sg || []).join();
    const addsNothing = (f, r) => { const fi = rowNotes(f).items; return !fi.length || fi.join('\u0000') === rowNotes(r).items.join('\u0000'); };
    const notesRs = p.r.map((r, i) => {
      if (film || !span[r.m] || r.sh) return 0;
      const rest = p.r.slice(i + 1, i + span[r.m]);
      return rest.length === span[r.m] - 1 && rest.every(f => f.sh === r.m && sameSongs(f, r) && addsNothing(f, r)) ? span[r.m] : 0;
    });
    const notesIn = new Set(p.r.flatMap((r, i) => notesRs[i] ? p.r.slice(i + 1, i + notesRs[i]) : []));
    p.r.forEach((r, i) => {
      const rs = span[r.m] && !r.sh ? ` rowspan="${span[r.m]}"` : '', n = rowNotes(r), id = ROW_ID.get(r);
      const mrs = more[i] ? ` rowspan="${more[i] + 1}"` : '';
      // credit + time, merged like the book's credit cell
      const ct = r.sh ? '' : `<td class="code"${rs}>${creditCell(r, n.mark)}</td><td class="tm" translate="no"${rs}>${tm(r.t, r.tx, n.mark.tx)}</td>`;
      const m = r.cont ? '' : `<td class="num" translate="no"${mrs}>${esc(r.m)}</td>`;
      const d = r.cont ? '' : dcells(r.d, r.dx, n.mark.dx, n.mark.dn).replace('<td', '<td' + mrs);
      // the song the row plays: a link in this site's Notes column, not in the transcribed description
      const notes = notesIn.has(r) ? '' : notesCell(n, songLinks(r.sg)).replace('<td', notesRs[i] ? `<td rowspan="${notesRs[i]}"` : '<td');
      // a row that reuses a cue from another table (its credit links there) shows that cue's uses, its own among them
      const reused = film && (r.cl || []).find(c => c[1])?.[1];
      const used = film ? (reused ? usedCell(reused, OWN_USE[reused]) : usedCell(id, OWN_USE[id])) : '';
      html += film ? `<tr id="${esc(id)}">${m}${ct}${d}<td class="num" translate="no">${cdCell(r, n.mark.cd)}</td>${cdCells(r.cdx || r.cd)}${tvno ? tvNoCell(id) : ''}${used}${relCell(filmRelKeys(r), 'ed du')}${notes}</tr>`
                   : `<tr id="${esc(id)}">${m}${d}${ct}${notes}</tr>`;
    });
    html += '</tbody>';
  });
  html += '</table></div>';
  return html;
}

/* a collapsible tree level: <details class="sec|sub"> with a chevron summary and an empty body */
function details(cls, id, summaryHtml, bodyCls){
  const d = document.createElement('details');
  d.className = cls; d.id = id;
  d.innerHTML = `<summary><span class="chev">▶</span>${summaryHtml}</summary><div class="${bodyCls}"></div>`;
  return d;
}
/* a panel inside a section; its contents are rendered the first time it opens */
/* every table line one pixel: a cell spanning rows down to the table's outline, or to a part row (which draws its own line
   above), drops its own bottom line (the stylesheet does this for ordinary rows) */
function fixSpanBorders(root){
  root.querySelectorAll('table.bk').forEach(t => {
    const rows = [...t.rows];
    t.querySelectorAll('td[rowspan], th[rowspan]').forEach(c => {
      const end = rows.indexOf(c.parentElement) + c.rowSpan - 1, next = rows[end + 1];
      if (!next || next.classList.contains('part')) c.style.borderBottom = '0';
    });
  });
}
function subDetails(id, summaryHtml, meta, render){
  // a count (127 tracks) sits under the title, as on the albums page
  const d = details('sub', id, meta ? `<span class="sum-title">${summaryHtml}<span class="sum-meta">${meta}</span></span>` : summaryHtml, 'inner');
  // tables are built the first time a panel opens; build() also lets a jump build them right away
  d.build = () => { if (!d.dataset.done) { d.querySelector('.inner').innerHTML = render(); d.dataset.done = 1; fixSpanBorders(d); measureXcols(d); setTimeout(() => measureXcols(d), 300); } };   // again once fonts and covers have settled
  d.addEventListener('toggle', () => { if (d.open) d.build(); });
  return d;
}
/* open a section and one of its panels, building the panel's tables immediately */
function openPanel(secId, panelId){
  document.getElementById(secId).open = true;
  const p = panelId && document.getElementById(panelId); if (p) { p.open = true; p.build(); }
}
/* jump to an element: instantly, then again once the layout has settled (opened panels and late-loading
   images can shift it), and flash it so the eye finds it */
let jumpSeq = 0;   // a newer jump cancels the follow-up scrolls of an older one
function goTo(el, block, flashMs){
  const seq = ++jumpSeq;
  const go = () => { if (seq === jumpSeq) el.scrollIntoView({behavior: 'auto', block}); };
  go(); requestAnimationFrame(go); setTimeout(go, 250); setTimeout(go, 700);
  el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), flashMs);
}

/* ---------- page sections: Notes, then one per season (BGM list, TV cue sheets, films) ---------- */
const app = document.getElementById('app');
function section(id, summaryHtml){
  const d = app.appendChild(details('sec', id, summaryHtml, 'sec-body'));
  return d.querySelector('.sec-body');
}
/* an editor's note: nothing is struck, the note is added, linked to its source */
const edNote = (text, url, note) => `<span class="fixed ins"><mark>${url ? ext(url, jaWords(esc(text)), note) : jaWords(esc(text))}</mark></span>`;
/* the p.104 key to the CD references, as a table (opened in a lightbox from the CD column's ?): the booklet's code and what it stands for on the left; on the right
   how this site writes the same place (codeLabel) and a note.
   b: the booklet's code and meaning [ja, romaji, en] (none: an album only this site's columns use); site: the album code
   on the albums page; n: the note */
const CD_KEY = [
  {b: ['1-1-1', ['DISC-1 トラック1の一曲目', 'DISC-1 Torakku 1 no ikkyokume', 'Disc 1, Track 1, first piece']], site: ['1']},
  {b: ['R', ['R音楽集', 'R Ongakushuu', 'R Music Collection']], site: ['R']},
  {b: ['S', ['音楽集', 'Ongakushuu', 'Music Collection']], site: ['MC'],
   n: `The Memorial Music Box booklet accidentally uses the same code, 'S', for both Sailor Moon and Sailor Moon S.<br>Here, we're using the code 'SM' for the Sailor Moon Music Collection.`},
  {b: ['S', ['S音楽集', 'S Ongakushuu', 'S Music Collection']], site: ['S']},
  {b: ['SS', ['Supers音楽集', 'Supers Ongakushuu', 'SuperS Music Collection']], site: ['SS']},
  {b: ['EX', ['エキストラヴァージョン', 'Ekisutora vaajon', 'Extra Version']], site: ['EX']},
  {b: ['ST1', ['セーラースターズ・ミュージックコレクション1', 'Seeraa Sutaazu Myuujikku Korekushon 1', 'Sailor Stars Music Collection 1']], site: ['ST1']},
  {b: ['ST2', ['セーラースターズ・ミュージックコレクション2', 'Seeraa Sutaazu Myuujikku Korekushon 2', 'Sailor Stars Music Collection 2']], site: ['ST2']},
  {b: ['歌', ['メモリアルソングBOX', 'Memoriaru Songu BOX', 'Memorial Song Box']], site: ['歌'], n: 'The Memorial Music Box booklet\'s 歌 means "song".'},
];
/* an album's code alone, as this site writes it: R, SM, and the box sets as Music and Song */
const codeLabel = c => esc({'1': 'Music', '歌': 'Song'}[c] || SHOWN_CODE[c] || c);
/* the key's album, by its full title, linked to it on the albums page as the season themes link their tracks: a CD
   icon, then the title (the disc code 1 stands for the box set) */
const keyAlbum = c => { const code = c === '1' ? 'MMB' : c, al = ALBUMS[code];
  return al ? `<a class="go ref-link" href="${pageHref('albums')}#al-${esc(code)}" title="Show on the albums page"><span class="ref-go">${CD_ICON}</span><span>${tx(al.n)}</span></a>` : ''; };
const CD_KEY_TITLE = ['※収録CD表示凡例', '※Shuuroku CD hyouji hanrei', '※Key to the CD references'];   // its heading, in the box's title bar
const cdKeyTable = () => tableTag('cdkey') + '<thead>'
  + headRow([{en: 'Code', c: 'code'}, {en: 'Stands for'}, {en: 'Our code', c: 'ed'}, {en: 'Notes', c: 'ed'}]) + '</thead><tbody>'
  + CD_KEY.map(k => `<tr>${k.b ? `<td class="code" translate="no">${esc(k.b[0])}</td><td>${stack(k.b[1])}</td>` : '<td class="code"><span class="blank"></span></td><td><span class="blank"></span></td>'}`
    + `<td class="ed" translate="no">${k.site[0] ? `<a class="go" href="${pageHref('albums')}#al-${esc(k.site[0])}" title="Show on the albums page">${codeLabel(k.site[0])}</a>` : ''}</td>`
    + `<td class="ed notes">${keyAlbum(k.site[0])}${k.n ? `<div>${en(k.n)}</div>` : ''}</td></tr>`).join('')
  + '</tbody></table>';
/* the boxes a column heading's ? opens with more than a few lines in them (headRow's col.pop): a title and a body,
   shown in a lightbox (popDlg below) */
const POP_HTML = {cdkey: {title: CD_KEY_TITLE, body: cdKeyTable}};

/* "127 tracks": the number of rows across a list's sections or a film's parts */
const trackCount = groups => { const n = groups.reduce((a, g) => a + g.r.length, 0); return en(`${n} ${n === 1 ? 'track' : 'tracks'}`); };
/* the BGM Lists page: a season's list straight under its heading, with no panel of its own; it is built the first time
   the season opens (build() also lets a jump build it right away, as for a panel) */
function bgmFlat(s, sec){
  const d = document.createElement('div');
  d.className = 'flat'; d.id = 'bgm-' + s.id;
  d.build = () => { if (!d.dataset.done) { d.innerHTML = renderBgm(s); d.dataset.done = 1; fixSpanBorders(d); measureXcols(d); setTimeout(() => measureXcols(d), 300); } };
  sec.addEventListener('toggle', () => { if (sec.open) d.build(); });
  return d;
}

/* a film's combined cue sheet and music list */
function filmPanel(w){
  // inside its season the English heading says which film it is, without the show's name
  const [ja, e] = FILMS[w.id].title;
  return subDetails('film-' + w.id, tx([ja + '　Qシート表&BGMリスト', '', e + ': Cue Sheet & BGM List']), trackCount(w.parts), () =>
    (w.lab ? `<p class="note">${tx(w.lab, null, 'full')}</p>` : '') + cueTable(w) + pageTag(w.pp[0], w.pp[1]) + noteBlock(bookNotes.filter(x => x.w === w.id))
    + filmInstrumentals(w).map(c => catHtml(c, false)).join(''));
}
/* the film instrumentals list (p.117) has one table per film; each is shown inside its film's panel */
function filmInstrumentals(w){
  const list = D.bgm.find(b => b.id === 'MOVIE'); if (!list) return [];
  const key = FILMS[w.id].inst;
  return key ? list.cats.filter(c => c.n[0].includes(key)) : [];
}
/* in-list headings: "Pretty Guardian Sailor Moon SuperS Special: music roll (cue sheet) table" -> "SuperS Special: Cue Sheet" */
const shortHead = x => [x[0], x[1], x[2].replace(/^Pretty Guardian Sailor Moon (.+?): music roll \(cue sheet\) tables?$/, '$1: Cue Sheet')];
/* the list entry: the title without its "第N話" / "Episode N:" prefix, since the number has its own column */
function epTitle(w){
  const [j, r, e] = w.h;
  const jc = w.hx ? j.replace(w.hx.p, w.hx.c) : j;   // a misprinted title shows corrected; its site note under the cue sheet says what the booklet has
  return tx([jc.replace(/^第\d+話\s*/, ''), r.replace(/^Dai \d+-wa:\s*/, ''), e.replace(/^Episode \d+:\s*/, '')]);
}
/* a season's TV cue sheets (tv.html): its clickable episode list, straight under the season's heading */
function tvList(sid){
  const eps = D.works.filter(w => (w.type === 'tv' || w.type === 'special') && w.s === sid);
  return '<div class="eplist">' + eps.map(w =>
      headings.filter(h => h.w === w.id).map(h => `<div class="ep-head">${tx(shortHead(headPart(h.x)))}</div>`).join('') +
      `<details class="epi" id="${w.n ? 'ep' + w.n : 'sp'}" data-w="${w.id}"><summary><span class="chev">▶</span>`
      + `<span class="epn" translate="no">${w.n ?? 'SP'}</span><span class="ept">${epTitle(w)}</span></summary><div class="epbody"></div></details>`).join('') + '</div>';
}

/* Notes: the book's notes that apply across seasons */
{
  // the notes live in a dialog opened from the bar's Notes button, not in the page body
  const dlg = document.createElement('dialog');
  dlg.id = 'notesDlg'; dlg.className = 'notes-dlg'; dlg.setAttribute('aria-labelledby', 'notesDlgH');
  const parts = [];
  const noteSec = (id, title, render) => parts.push({id, title, html: render()});
  // each credited source with a Wayback Machine copy gets its archived-copy link (the clock icon)
  noteSec('ed-notes', en('About This Site'), () => noteList(ED_NOTES.map(t => t.replace(/<a href="([^"]+)"[^>]*>.*?<\/a>/g, (m, url) => m + archived(url)))));
  noteSec('glossary', en('Glossary'), glossary);
  // p.124's note on where the TV cue sheets come from heads the TV cue sheets page instead
  const tvNote = bookNotes.find(n => n.p === 124);
  // in a box labeled as the booklet's, as the tables label the booklet's columns
  const bookBox = list => `<div class="page-note book-note"><div class="book-label">${en('Transcribed from the Memorial Music Box Booklet')}</div><div class="book-body">${noteBlock(list)}</div></div>`;
  if (tvNote && VIEW === 'tv') document.querySelector('.mast').insertAdjacentHTML('beforeend', bookBox([tvNote]));
  // p.118: the note on how the film tables work applies to every film
  const filmNotes = plainNotes.filter(n => n.s === 'MOVIE' && !n.w && !n.c);
  // p.118's note on how the film tables work heads the movies page instead
  if (filmNotes.length && VIEW === 'films') document.querySelector('.mast').insertAdjacentHTML('beforeend', bookBox(filmNotes));
  dlg.innerHTML = `<div class="dlg-head"><h2 id="notesDlgH">${en(UI.notes)}</h2>`
    + `<nav class="dlg-toc">${parts.map(p => `<a href="#${p.id}" data-note="${p.id}">${p.title}</a>`).join('')}</nav>`
    + `<button class="btn dlg-x" type="button">${en(UI.close)}</button></div>`
    + `<div class="dlg-body">${parts.map(p => `<section id="${p.id}"><h3>${p.title}</h3>${p.html}</section>`).join('')}</div>`;
  document.body.appendChild(dlg);
  const body = dlg.querySelector('.dlg-body');
  window.openNotes = id => {
    if (!dlg.open) dlg.showModal();
    const el = id && document.getElementById(id);
    body.scrollTop = el ? el.offsetTop - body.offsetTop - 8 : 0;
  };
  document.getElementById('notesBtn').onclick = () => openNotes();
  dlg.querySelector('.dlg-x').onclick = () => dlg.close();
  dlg.addEventListener('click', e => {
    if (e.target === dlg) dlg.close();   // a click on the backdrop
    const a = e.target.closest('a[data-note]'); if (a) { e.preventDefault(); openNotes(a.dataset.note); }
  });
}
/* each film belongs with the season it came out alongside (FILMS) */
D.bgm.forEach(b => { if (b.id !== 'MOVIE') b.cats.forEach(c => c.r.forEach(r => { const id = bgmRowId(r); if (id) ROW_PANEL[id] = {section: 'sec-' + b.id, panel: 'bgm-' + b.id}; })); });
/* the film instrumentals list sits inside each film's panel */
D.works.forEach(w => { if (FILMS[w.id]) filmInstrumentals(w).forEach(c => c.r.forEach(r => { const id = bgmRowId(r); if (id) ROW_PANEL[id] = {section: 'sec-' + FILMS[w.id].season, panel: 'film-' + w.id, film: true}; })); });
D.works.forEach(w => { if (FILMS[w.id]) w.parts.forEach(p => p.r.forEach(r => { ROW_PANEL[filmRowId(w, r)] = {section: 'sec-' + FILMS[w.id].season, panel: 'film-' + w.id}; })); });
/* TV cue-sheet rows (for Uses links and the Back button) and the episodes themselves (#ep98) */
D.works.forEach(w => { if (w.type !== 'movie') {
  const at = {section: 'sec-' + w.s, ep: w.n ? 'ep' + w.n : 'sp'};   // no panel: the episode list sits right under the season
  ROW_PANEL[at.ep] = at;
  w.parts.forEach(p => p.r.forEach(r => { ROW_PANEL[ROW_ID.get(r)] = at; }));
} });
/* the TV and film cue sheets used to be on index.html: an old link to one of their rows goes on to its page */
{ const page = pageOfRow(decodeURIComponent(location.hash.slice(1)));
  if (VIEW === 'cues' && location.hash && page !== 'cues') { location.replace(PAGE[page] + (location.search || '?moved') + location.hash); return; } }   // ?moved: not a visit from another page
/* ---------- the albums page ----------
   Every album in albums.js, each track with the pieces the BGM lists and film tables place on it (1-1-1 = disc 1,
   track 1, first piece): M-NO., time and description as printed, and where each is used. A film row that reuses a cue
   from another table (its credit links there) is left out; its use shows under that cue. */
/* the albums tables are this site's, so their headings are English only */
const ALBUM_HEAD = [
  {en: 'No.', c: 'num'},
  {en: 'Track title'},
  {en: 'Time', c: 'tm'},
  {en: 'Piece', c: 'seg', t: ['Each piece on the track and where it plays: start–end, with its length in brackets. Measured from the CD audio at the silent gaps between pieces.',
    ['~', 'Approximate: a change in the music with no gap'], ['×', 'Crossfade: two codes on one piece, one fading into the other']]},
  {en: 'Uses', t: 'Every episode and film that uses the piece, with that cue sheet\'s description. Click the button to show them'},
  {en: 'Related', t: 'Other pieces this one is a version of, or that are versions of it: without drums, karaoke, an edit, a bridge version... Click the button to show them'},
  {en: 'BGM list reference', t: 'The piece\'s M-NO. in the BGM list (or the film\'s cue sheet) and its description there, from the Memorial Music Box booklet. The link icon goes to that entry, which also has the length printed in the booklet (TIME). Long text is cut off with …: click the cell to show the whole column'},
  {en: 'Same as', c: 'also', t: 'The same recording on another album, found from the audio: the box set\'s place for an original-album piece, the original albums\' pieces for a box-set piece, and a song\'s place on the Memorial Song Box'}];
const ALBUM_PANEL = {};   // album code -> the panel it sits in (a box-set disc: the box set's), or '' at the top level
function albumPieces(){
  const at = {};   // album code -> track key -> [{piece, r, id, w?}]
  const add = (cd, x) => { const o = parseCd(cd); if (!o) return;
    ((at[o.code] ||= {})[o.key] ||= []).push({piece: o.piece, ...x}); };
  D.bgm.forEach(b => b.cats.forEach(c => c.r.forEach(r => add(r.cdx || r.cd, {r, id: bgmRowId(r)}))));
  D.works.filter(w => w.type === 'movie').forEach(w => w.parts.forEach(p => p.r.forEach(r => {
    if (!(r.cl || []).some(c => c[1])) add(r.cdx || r.cd, {r, w, id: filmRowId(w, r)});
  })));
  return at;
}
/* track keys in order: 12 before 13, and the song box's 2-10 after 1-30 */
const keyOrder = (a, b) => { const x = a.split('-').map(Number), y = b.split('-').map(Number); return x[0] - y[0] || (x[1] || 0) - (y[1] || 0); };
/* a piece's place on the CD (albums.js s: [start, duration, break, checked]), as m:ss; a start found only from a change in
   the music, with no gap, is approximate (~) */
const mss = x => { const t = Math.floor(x + 1e-6); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };   // whole seconds dropped, as CD players and VGMdb show them
const BREAK_NOTE = {silence: 'a silent gap', dip: 'a quiet moment', change: 'a change in the music, with no gap (approximate)'};
/* a piece's segment of the track: start–end (length) */
/* minutes padded to two digits so the right-aligned times line up; a mark in front: ~ an approximate break, × a crossfade,
   + layered */
const mss2 = x => mss(x).padStart(5, '0');
const segText = (start, end, a = '') => `${a ? `<span class="mark">${a}</span>` : ''}${mss2(start)} – ${mss2(end)} <span class="seglen">(${mss2(end - start)})</span>`;
/* the Piece cell: the piece number (3, 3a) and where it runs in the track */
const pnoTag = t => `<span class="pno">${esc(t || '')}</span>`;
/* the number at the left and the times at the right, on one baseline (the times are a smaller monospace) */
const segRow = (t, times) => `<span class="segrow">${pnoTag(t)}<span class="segt">${times}</span></span>`;
function segCell(sp, t, end){
  if (!sp) return `<td class="seg" translate="no">${pnoTag(t)}</td>`;
  const [start, dur, brk] = sp;
  const title = brk ? `Found from the audio: ${BREAK_NOTE[brk]}` : 'Found from the audio';
  return `<td class="seg" translate="no" title="${esc(title)}">${segRow(t, segText(start, end ?? start + dur, brk === 'change' ? '~' : ''))}</td>`;
}
/* one of two codes sharing a piece (albums.js x: [piece, start, end]): where it plays within it, approximate */
/* × a crossfade (one fades into the other; times approximate), + layered (one plays within the other, so both cover the
   whole piece); joined end to end at a dip or a clear change in the audio: no mark, the time is exact */
const MIX = {crossfade: ['×', 'Crossfade: this part fades into the other. Approximate, found by ear'],
  layered: ['+', 'Layered: one code plays within the other here, so each covers the whole piece'],
  joined: ['', 'Joined end to end: the next code starts straight after, at a near-silent dip or a clear change in the music, found from the audio']};
const partSeg = ([, start, end, mix], t) => { const [mark, title] = MIX[mix] || MIX.crossfade;
  return `<td class="seg" translate="no" title="${esc(title)}">${segRow(t, segText(start, end, mark))}</td>`; };
/* a piece the tray card prints but the booklet never places at this track (albums.js e: [as printed, code]): its code
   (linked to its BGM-list row), what the card adds (編集 = an edit, ―4種 = four versions), and a note */
const EXTRA_WORDS = [[/編集$/, ['編集', 'henshuu', 'edit']], [/―4種$/, ['4種', 'yonshu', '4 versions']]];
function extraCells(ex, also = '', rel = '<td></td>', place = ''){
  const uses = place ? usesCell('cue-cd-' + place) : '<td></td>';
  if (!ex) return `${uses}${rel}<td></td><td class="also">${also}</td>`;
  const [printed, code, cardNote] = ex;
  const fmt = p => p.replace(/^([A-Z]+)(\d)/, '$1-$2');      // J10 -> J-10
  const word = EXTRA_WORDS.find(([re]) => re.test(printed));
  const list = code ? [code] : printed.split('+').map(fmt);   // two joined: C1a+C1b (the icon goes to the first)
  // what the card's label means, when the site has worked it out (J11編集: an edit of J-11, and which parts)
  const note = 'Not on BGM list (the tray card prints ' + printed + ')' + (cardNote ? ': ' + cardNote : '');
  return uses + rel + refCell(cueId(list[0]), `${esc(list.join('+'))}${word ? ` <span class="src">${tx(word[1], null, 'inl')}</span>` : ''}`, en(esc(note)), 'was')
    + `<td class="also">${also}</td>`;
}
/* a track title, then (on its own line in each language) who sings or speaks on it, as the card credits them (albums.js
   ar: [歌／三石琴乃, Uta: Mitsuishi Kotono, Vocals: Kotono Mitsuishi]); its own language lines, so a title that reads the
   same in every language (HEART MOVING) still shows the credit in each */
const titleWithArtist = (t, ar, cr) => (ar ? `${stack(t)} <span class="artist" translate="no">${stack(ar)}</span>` : stack(t))
  + (cr ? `<span class="al-cr" translate="no">${stack(tri(cr).map(creditLines), h => h)}</span>` : '');   // the track's credits, one to a line
function albumTable(code, al, pieces){
  let html = `<div class="scroll">${tableTag('album')}<thead>${headRow(ALBUM_HEAD, false)}</thead>`;
  const keys = [...new Set([...Object.keys(al.t), ...Object.keys(pieces || {})])].sort(keyOrder);
  keys.forEach(key => {
    let cited = (pieces?.[key] || []).slice().sort((a, b) => (+a.piece || 0) - (+b.piece || 0));
    // every piece the audio shows, cited or not (an uncited piece gets a row with only its place on the CD)
    const places = al.s?.[key] || [];
    const twins = al.q?.[key] || {};   // an original album's piece that is the same recording as a box-set piece
    // the booklet citing a whole multi-piece track (SS-4 for M-32): the one piece with no citation and no box-set twin
    if (places.length && cited.some(x => !x.piece)) {
      const open = places.map((_, i) => String(i + 1)).filter(p => !twins[p] && !cited.some(x => x.piece === p));
      if (open.length === 1) cited = cited.map(x => x.piece ? x : {...x, piece: open[0]});
    }
    // a piece the booklet names that has no audio on the CD (3-11-5, M-105B SE; its BGM-list note says so): left out
    const list = cited.filter(x => !(places.length && +x.piece > places.length));
    // an uncited piece with a box-set twin: the booklet's entries for that box-set place, marked with where they come from
    const twinRows = (p, shown) => {
      const o = parseCd(twins[p]); if (!o) return [];
      const at = ((albumTable.all ||= albumPieces())[o.code]?.[o.key] || []).filter(x => o.piece ? x.piece === o.piece : !x.piece);
      return at.length ? at.map(x => ({...x, piece: shown, twin: twins[p]})) : [{piece: shown, blank: true, twin: twins[p]}];
    };
    places.forEach((_, i) => { const p = String(i + 1); if (!cited.some(x => +x.piece === i + 1)) list.push(...(twins[p] ? twinRows(p, p) : [{piece: p, blank: true}])); });
    if (!places.length && !list.length && twins['1']) list.push(...twinRows('1', ''));
    const partStart = x => al.x?.[key]?.[x.r?.c]?.[1] ?? 0;   // two codes on one piece: in the order they play
    list.sort((a, b) => (+a.piece || 0) - (+b.piece || 0) || partStart(a) - partStart(b));
    // several codes on one whole piece (M-330 and its edit M-330A on 4-20-2; a box-set code and a film's M number on 10-2):
    // one row, its BGM list reference cell a line for each, its Uses and Related lists combined. A code with its own part
    // of a piece (a, b) keeps its own row.
    const pieceKey = x => x.blank || (!(x.w && FILMS[x.w.id]) && al.x?.[key]?.[x.r.c]) ? null : 'p' + (x.piece || '');
    const groups = [];
    list.forEach((x, i) => { const k = pieceKey(x); if (k && i && pieceKey(list[i - 1]) === k) groups[groups.length - 1].push(x); else groups.push([x]); });
    const rows = groups.length || 1, n = al.p === 'MMB' ? `${al.d}-${key}` : key;   // disc-track (the song box's keys already are)
    html += `<tbody id="${esc(trackId(code, key))}">`;
    // Time: the whole track's length, once, beside its title; Piece: each piece and its place in the track
    const len = al.l?.[key];
    const head = `<td class="num" translate="no" rowspan="${rows}">${esc(n)}</td>` + xcolCell('title', al.t[key] ? titleWithArtist(al.t[key], al.ar?.[key], al.cr?.[key]) : '', {max: '26em', cls: 'ttl', attrs: ` rowspan="${rows}"`})
      + `<td class="tm" translate="no" rowspan="${rows}"${len ? ' title="Measured from the audio"' : ''}>${len ? mss(len) : ''}</td>`;
    // the last piece ends where the track does (its stored duration is rounded to a tenth of a second)
    const segOf = (x, t) => segCell(places.length && x.piece && places[x.piece - 1], t, len && +x.piece === places.length ? len : undefined);
    const ex = al.e?.[key];
    // Same as: an original album's piece -> its box-set place; a box-set piece -> the original albums' pieces with that recording
    const here = x => `${code}-${key}${places.length > 1 && x.piece ? '-' + x.piece : ''}`;   // this piece's CD place (9-20, 3-8-1, 歌-6-3)
    const also = x => (x.twin ? twinTag(x.twin)
      : al.p === 'MMB' ? sameAsOriginals(places.length > 1 && x.piece ? `${code}-${key}-${x.piece}` : `${code}-${key}`) : '')
      + sameRecordings(here(x));
    // Related: by the piece's code (not a film's own M number) and by its CD place
    const rel = x => relCell([x.r && x.r.c !== '—' && !(x.w && FILMS[x.w.id]) ? x.r.c : '', here(x), `${code}-${key}`]);   // and the whole track's
    if (!list.length) html += `<tr>${head}${segOf({}, '')}${extraCells(ex?.['1'], also({}), rel({}), here({}))}</tr>`;
    const merged = new Set();
    groups.forEach((g, i) => {
      const x = g[0];
      if (x.blank && x.twin) { html += `<tr>${i ? '' : head}${segOf(x, x.piece)}<td></td>${rel(x)}<td></td><td class="also">${also(x)}</td></tr>`; return; }
      if (x.blank) { html += `<tr>${i ? '' : head}${segOf(x, x.piece)}${extraCells(ex?.[x.piece], also(x), rel(x), here(x))}</tr>`; return; }
      // each code's own parts: its reference line, its uses (a film row is its own use), its related keys
      const one = x => {
        const r = x.r, film = x.w && FILMS[x.w.id];
        const codeTxt = r.c && r.c !== '—' ? r.c : film ? 'M ' + r.m : '';
        // a code with a variant word (M-58 S・マーキュリー), or a film credit printed with words ((M-520別)), shows it in each
        // language, as in the BGM list
        const shown = !film && r.cn ? stack(r.cn) : Array.isArray(codeTxt) ? stack(codeTxt) : esc(codeTxt);
        const self = film ? {w: x.w, rows: [{id: x.id, part: null, m: r.m}]} : null;
        return {id: x.id, self, code: `${shown}${film ? ` <span class="src">${en(esc(film.short))}</span>` : ''}`, desc: r.d ? stack(r.d) : ''};
      };
      const r = x.r, film = x.w && FILMS[x.w.id];
      const part = !film && al.x?.[key]?.[r.c];
      const pt = (x.piece || '') + (part ? partLetter(code, key, r.c) : '');
      const placeHere = part ? partSeg(part, pt) : segOf(x, pt);
      const ps = g.map(one);
      // the rows naming a song and giving this track as its recording are filed by CD place (cue-cd-10-2): shown with the
      // place's first row when its rows go by a BGM code or a film row
      const byPlace = 'cue-cd-' + here(x), more = !g.some(y => y.id === byPlace) && !merged.has(byPlace) && USES[byPlace] ? (merged.add(byPlace), byPlace) : null;
      const alsos = [...new Set(g.map(also))].join('');
      html += `<tr>${i ? '' : head}${placeHere}`
        + usesCell(ps.map(p => p.id), ps.map(p => p.self), 'du', more) + relCell(g.flatMap(y => [y.r && y.r.c !== '—' && !(y.w && FILMS[y.w.id]) ? y.r.c : '', here(y)]).concat(`${code}-${key}`))
        + (ps.length === 1 ? refCell(ps[0].id, ps[0].code, ps[0].desc) : refCells(ps))
        + `<td class="also">${alsos}</td></tr>`;
    });
    html += '</tbody>';
  });
  return html + '</table></div>';
}
/* a piece's uses: a button ("N uses") that shows or hides every use of the piece, each with that cue-sheet row's
   description. self = a film row, which is its own use (its description is the one beside it, so it isn't repeated).
   Used by the albums page's Uses column and the BGM lists' and film tables' Uses column. */
function usesCell(id, self, cls = 'du', more = null){
  // several codes on one piece (albumTable): their ids and film rows together, each cue-sheet row once
  const ids = [].concat(id), selves = [].concat(self || []).filter(Boolean), once = new Set();
  const uses = [...selves.map(s => ({...s, self: true})), ...ids.flatMap(i => USES[i] || []), ...(more && USES[more] || [])].flatMap(e => e.rows.map(x => ({w: e.w, self: e.self, ...x})))
    .filter(u => !u.id || !once.has(u.id) && once.add(u.id));
  const themes = ids.flatMap(themesOf);
  const n = uses.length + themes.reduce((a, t) => a + t.n, 0); if (!n) return `<td class="${cls}"></td>`;
  const count = `${n} ${n === 1 ? 'use' : 'uses'}`;
  const toggle = `<button type="button" class="du-toggle" aria-expanded="false" title="Show or hide the uses">${en(count)}<svg class="du-chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const line = u => {
    const film = u.w.type === 'movie';
    const name = film ? FILMS[u.w.id].short : u.w.n ? 'Ep ' + u.w.n : 'SP';
    const where = (u.part ? u.part + ' part, ' : '') + 'M ' + u.m;
    const title = (film ? FILMS[u.w.id].short : u.w.n ? 'Episode ' + u.w.n : 'Special') + ': ' + where;
    // as the BGM list references: a link icon, then the episode › its cue-sheet row's description
    const desc = u.d && !u.self ? stack(u.d) : '';
    return `<li class="du-use">${refLink(u.id, title,
      `<span class="du-text"><span class="du-ep">${en(esc(name))}</span>${desc ? REF_SEP + `<span class="du-desc">${desc}</span>` : ''}</span>`)}</li>`;
  };
  return `<td class="${cls}">${toggle}<ul class="du-uses" hidden>${themes.map(themeLine).join('')}${uses.map(line).join('')}</ul></td>`;
}
/* the albums page's BGM list reference: an icon linking to the piece's BGM-list (or film-table) row, then its code (and
   film) and its description, run together: M-58 Sailor Mars › … */
const REF_ICON = '<svg class="ref-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M10.6 13.4l2.8-2.8M9.4 11.2l-1.5 1.5a2.6 2.6 0 0 0 3.7 3.7l1.5-1.5M14.6 12.8l1.5-1.5a2.6 2.6 0 0 0-3.7-3.7l-1.5 1.5" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>';   // a chain link in a circle
// a CD in a circle, the same size and colors, for links to a track on the albums page
/* the discs' gradients, once, in an SVG that is always drawn: an icon's own <defs> is lost when the first copy of its id is
   in a closed panel, which leaves every later disc with only its outline */
document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>'
  + '<linearGradient id="cd-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe2ec"/><stop offset=".25" stop-color="#8cc8f4"/><stop offset=".42" stop-color="#ef9ad8"/><stop offset=".58" stop-color="#f8d65e"/><stop offset=".75" stop-color="#8ddcaa"/><stop offset="1" stop-color="#c3c6d6"/></linearGradient><linearGradient id="nocd-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e7ec"/><stop offset=".5" stop-color="#c4c6cf"/><stop offset="1" stop-color="#d7d9e0"/></linearGradient></defs></svg>');
const CD_ICON = '<svg class="ref-i cd-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.9" fill="url(#cd-sheen)" stroke="#7f8294" stroke-width="1.1"/><circle cx="12" cy="12" r="4.3" fill="#eef0f5" stroke="#a9abb9" stroke-width=".9"/><circle cx="12" cy="12" r="1.8" fill="#fff" stroke="#a9abb9" stroke-width=".8"/></svg>';
// a recording on no CD: the same disc, greyed, with a red slash across it
const NO_CD_ICON = '<svg class="ref-i cd-i no-cd-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.9" fill="url(#nocd-sheen)" stroke="#7f8294" stroke-width="1.1"/><circle cx="12" cy="12" r="4.3" fill="#eef0f5" stroke="#a9abb9" stroke-width=".9"/><circle cx="12" cy="12" r="1.8" fill="#fff" stroke="#a9abb9" stroke-width=".8"/><line x1="4.2" y1="4.2" x2="19.8" y2="19.8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><line x1="4.2" y1="4.2" x2="19.8" y2="19.8" stroke="#d6455d" stroke-width="2.2" stroke-linecap="round"/></svg>';
const REF_SEP = '<span class="refsep" aria-hidden="true"> › </span>';
// a reference link: the icon and its text together, one link (cls: more classes for the link itself)
const refLink = (id, title, body, cls = '') =>
  `<a class="go ref-link${cls ? ' ' + cls : ''}" href="${esc(rowHref(id))}" data-go="${esc(id)}" title="${esc(title)}"><span class="ref-go">${REF_ICON}</span>${body}</a>`;
/* ---------- expandable columns ----------
   A column whose text never wraps: past the column's limit (max, any CSS length) a cell is cut off with …, and an icon at
   its right edge marks it. Clicking (or Enter on) a cut-off cell shows that whole column of its table in full, one line per
   language, and clicking again shortens it. A table can have several; each is named by col (unique within the table).
   xcolCell(col, html, {max, cls, before, attrs, link}) writes a cell (before: anything ahead of the text, like a link icon;
   link(inner, cls): wraps the cell's row in a link instead of a plain div);
   measureXcols(root) marks which cells are cut off (call it after building cells or changing what fits). */
const xcolCell = (col, html, {max = '30em', cls = '', before = '', attrs = '', link = null} = {}) => {
  const inner = before + `<span class="xcol-text">${html}</span>`;
  return `<td class="xcol${cls ? ' ' + cls : ''}" data-xcol="${esc(col)}" style="--xcol-max:${max}"${attrs}>`
    + (link ? link(inner, 'xcol-row') : `<div class="xcol-row">${inner}</div>`) + '</td>';
};
function measureXcols(root = document){
  root.querySelectorAll('td.xcol').forEach(td => {
    // an expanded column keeps the mark on the cells that were cut off, so they can shorten it again
    if (!td.classList.contains('open')) {
      const over = e => e.scrollWidth > e.clientWidth + 1;
      // cut off only when the text has reached its limit (a glyph poking past its line, like a slanted !, doesn't count);
      // a cell of several lines (refCells), when any of them is
      td.classList.toggle('cut', [...td.querySelectorAll('.xcol-text')].some(t => t.clientWidth >= parseFloat(getComputedStyle(t).maxWidth) - 1
        && (over(t) || [...t.querySelectorAll('.cv')].some(over))));   // or one language's line
    }
    const cut = td.classList.contains('cut'), open = td.classList.contains('open');
    td.tabIndex = cut ? 0 : -1;
    if (cut) { td.title = open ? 'Click to shorten this column' : 'Click to show this column in full'; td.setAttribute('aria-expanded', open); }
    else { td.removeAttribute('title'); td.removeAttribute('aria-expanded'); }
  });
}
function toggleXcol(td){
  const table = td.closest('table'), open = !td.classList.contains('open');
  table.querySelectorAll(`td.xcol[data-xcol="${CSS.escape(td.dataset.xcol)}"]`).forEach(c => c.classList.toggle('open', open));
  measureXcols(table);
}
document.addEventListener('click', e => { const td = e.target.closest('td.xcol.cut'); if (td && !e.target.closest('a, button')) toggleXcol(td); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('td.xcol.cut')) { e.preventDefault(); toggleXcol(e.target); }
});
{ let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => measureXcols(), 150); }); }
/* ---------- where you are ----------
   A line under the top bar naming the sections scrolled into: season › panel › episode › table heading › film segment, or album ›
   disc. A level shows once its heading has gone under the bar; clicking one scrolls back to that heading.
   Under it, once a table's column heads scroll under, a small one-line copy of them, lined up with the columns. (A copy, not
   the heads themselves pinned: shrinking the real row would pull the rows below it up and make the table jump.) */
{
  const bar = document.getElementById('bar'), crumbs = document.createElement('nav'), pin = document.createElement('div');
  crumbs.className = 'crumbs'; crumbs.hidden = true; crumbs.setAttribute('aria-label', 'Where you are');
  pin.className = 'pinhead'; pin.hidden = true; pin.setAttribute('aria-hidden', 'true');
  bar.append(crumbs, pin);
  // the first line showing of a heading, in the languages switched on (a hidden element's innerText is all its text, so skip it)
  const shown = el => (el?.getClientRects().length ? el.innerText : '').split('\n').map(s => s.trim()).find(Boolean) || '';
  const label = sum => {
    const t = shown(sum.querySelector('.ept, .tx, .sum-name') || sum), n = sum.querySelector('.epn')?.textContent;
    return n ? (/^\d+$/.test(n) ? 'Ep ' + n : n) + ': ' + t : t;
  };
  // a season's logo, or an album's thumbnail (which gets the albums' thin blue frame)
  const picture = sum => { const i = sum.querySelector('img.al-th, img:not(.al-full)');
    return i ? `<img src="${esc(i.getAttribute('src'))}" alt=""${sum.querySelector('.al-title') ? ' class="cover"' : ''}>` : ''; };
  const tools = `<span class="all-tools">${ALL_TOOLS}</span>`;
  const TO_TOP = '<button type="button" class="to-top" data-top title="Back to the top" aria-label="Back to the top">'
    + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a7 7 0 0 0 11.1 11.1z" fill="currentColor"/>'
    + '<path d="M18.2 3.2l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="currentColor"/></svg></button><span aria-hidden="true">›</span>';   // a crescent and a twinkle
  /* the bar is fixed to the window, so it takes no room in the page: the page starts below the bar's full height (--barh),
     and the bar's buttons can shrink while this line shows without moving anything under it */
  let full = 0;
  const compact = on => {
    bar.classList.remove('compact');
    full = bar.offsetHeight; document.documentElement.style.setProperty('--barh', full + 'px');
    if (on) bar.classList.add('compact');
  };
  compact(false);
  /* what shows of the page: Safari on a phone zooms out to fit a wide table and then shows more than the layout width */
  const vv = window.visualViewport;
  const inView = () => ({left: vv ? vv.offsetLeft : 0, right: Math.max(document.documentElement.clientWidth, vv ? vv.offsetLeft + vv.width : 0)});
  let marks = [], key = '', pinned = null, pinLang = '';
  function update(){
    // the bar at full size, and this line's own height below it
    const line = bar.getBoundingClientRect().top + full + 30;
    const items = [];   // [label, element to go back to]
    let inner = null;
    document.querySelectorAll('details[open]').forEach(d => {
      const s = d.firstElementChild, r = d.getBoundingClientRect();
      if (s.getBoundingClientRect().bottom < line && r.bottom > line) { items.push([label(s), d, picture(s)]); inner = d; }
    });
    // inside a table: its heading, then the last film-segment heading gone under the bar (cue sheet parts, A part / B part,
    // aren't a level: the episode is enough)
    const table = inner && [...inner.querySelectorAll('table.bk')].find(t => { const r = t.getBoundingClientRect(); return r.top < line && r.bottom > line; });
    if (table) {
      let last = null;
      table.querySelectorAll('tbody th.cap').forEach(th => { if (th.getBoundingClientRect().bottom < line) last = th; });
      // a table's title band, unless it repeats its section's name (a film's "…: cue sheet and BGM list" under its
      // "Movie: Cue Sheet & BGM List" panel): the same words after the last colon (in Japanese, the last wide space)
      const head = table.tHead?.querySelector('th.cap'), tail = t => t.split(/: |\u3000/).pop().toLowerCase().replace(/&/g, 'and');
      if (head && head.getBoundingClientRect().bottom < line && tail(shown(head)) !== tail(items.at(-1)[0])) items.push([shown(head), head]);
      if (last) items.push([shown(last), last]);
    }
    const list = items.filter(([t], i) => t && t !== items[i - 1]?.[0]), k = list.map(([t]) => t).join('\u0000');
    if (k !== key) {
      key = k; marks = list.map(([, el]) => el);
      crumbs.hidden = !list.length;
      if (bar.classList.contains('compact') === crumbs.hidden) compact(!crumbs.hidden);
      crumbs.innerHTML = TO_TOP + list.map(([t, , img = ''], i) =>   // table headings have no picture
         `<button type="button" data-i="${i}" title="Back to ${esc(t)}">${img}<span>${esc(t)}</span></button>`).join('<span aria-hidden="true">›</span>') + tools;
    }
    pinHeads(table);
  }
  function pinHeads(table){
    const b = bar.getBoundingClientRect(), top = crumbs.hidden ? b.bottom : crumbs.getBoundingClientRect().bottom;
    // the table's last column-head row to reach the line (a cue sheet has one per part)
    let row = null;
    if (table) table.querySelectorAll('tr.cols').forEach(tr => { if (tr.getBoundingClientRect().top < top) row = tr; });
    if (row && table.getBoundingClientRect().bottom < top + pin.offsetHeight + 8) row = null;   // the table is nearly gone
    pin.hidden = !row;
    if (!row) { pinned = null; return; }
    const cells = [...row.cells];
    if (row !== pinned || pinLang !== document.body.className) {
      pinned = row; pinLang = document.body.className;
      // each head's text (not its ? tips), with its own alignment and colours (this site's columns are green)
      const text = th => [...th.children].filter(c => !c.matches('.tip')).map(shown).find(Boolean) || '';
      pin.innerHTML = '<div class="ph-row">' + cells.map(th => { const c = getComputedStyle(th);
        return `<span style="text-align:${c.textAlign};background:${c.backgroundColor};color:${c.color}">${esc(text(th))}</span>`; }).join('') + '</div>';
    }
    // line up with the columns, cut to what shows of the table (its own scroll box, the window)
    const box = table.parentElement, r = table.getBoundingClientRect(), scrolls = getComputedStyle(box).overflowX !== 'visible';
    const br = box.getBoundingClientRect();
    const view = inView(), left = Math.max(r.left, scrolls ? br.left : r.left, view.left), right = Math.min(r.right, scrolls ? br.right : r.right, view.right);   // what shows of the page (all of it when zoomed out)
    Object.assign(pin.style, {top: top - b.top + 'px', left: left - b.left + 'px', width: Math.max(0, right - left) + 'px'});
    const rowEl = pin.firstChild;
    rowEl.style.transform = `translateX(${cells[0].getBoundingClientRect().left - left}px)`;
    cells.forEach((th, i) => { rowEl.children[i].style.width = th.getBoundingClientRect().width + 'px'; });
  }
  crumbs.addEventListener('click', e => {
    if (e.target.closest('[data-top]')) { scrollTo(0, 0); return; }
    const el = marks[e.target.closest('button')?.dataset.i]; if (!el) return;
    scrollBy(0, el.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - 4);
  });
  // scroll events already come once a frame; update() only touches the page when the line's text changes
  // (caught on the way down, so a table scrolled sideways in its own box moves its heads' copy too)
  document.addEventListener('scroll', update, {passive: true, capture: true}); addEventListener('resize', () => { compact(!crumbs.hidden); update(); });   // the bar may wrap differently
  document.addEventListener('toggle', update, true); document.addEventListener('change', () => { key = ''; update(); });
}
const refCell = (id, code, desc, cls = '') => {
  const linked = id && ROW_PANEL[id];   // unlinked: an empty icon space keeps the text in line
  return xcolCell('ref', (code ? `<span class="refcode">${code}</span>` : '') + (code && desc ? REF_SEP : '') + (desc ? `<span class="refdesc">${desc}</span>` : ''),
    {max: '75ch', cls: 'ref' + (cls ? ' ' + cls : ''), before: linked ? '' : '<span class="ref-go"></span>',
     link: linked ? (inner, c) => refLink(id, goTitle(id), inner, c) : null});
};
/* several BGM list references on one piece (10-2: M-3 of the S movie and M-3 of the SuperS movie): one cell, a line each */
const refCells = ps => `<td class="xcol ref ref-multi" data-xcol="ref" style="--xcol-max:75ch">` + ps.map(p => {
  const inner = `<span class="xcol-text">${p.code ? `<span class="refcode">${p.code}</span>` : ''}${p.code && p.desc ? REF_SEP : ''}${p.desc ? `<span class="refdesc">${p.desc}</span>` : ''}</span>`;
  return p.id && ROW_PANEL[p.id] ? refLink(p.id, goTitle(p.id), inner, 'xcol-row') : `<div class="xcol-row"><span class="ref-go"></span>${inner}</div>`;
}).join('') + '</td>';
/* the Same as column on a box-set disc: the original albums' pieces that are the same recording as this box-set place
   (albums.js q, read backwards), each linked to its track: SS-12-1, or S-8 for a single-piece track */
let ORIGINALS;
function sameAsOriginals(place){
  if (!ORIGINALS) {
    ORIGINALS = {};
    Object.entries(ALBUMS).forEach(([a, al]) => Object.entries(al.q || {}).forEach(([t, ps]) => Object.entries(ps).forEach(([p, src]) =>
      (ORIGINALS[src] ||= []).push({a, t, label: `${a}-${t}${(al.s?.[t]?.length || 0) > 1 ? '-' + p : ''}`}))));
  }
  return (ORIGINALS[place] || []).map(o => {
    const name = ALBUMS[o.a].n[ALBUMS[o.a].n.length - 1];
    return `<span class="same" title="${esc(`The same recording is on ${name} as ${shownPlace(o.label)} (found from the audio)`)}">`
      + `<a class="go" href="#${esc(trackId(o.a, o.t))}" translate="no">${placeLabel(o.label)}</a></span>`;
  }).join('');
}
/* the Same as column on an original album: its piece found on the box set (albums.js q), linked to that track */
function twinTag(place){
  const o = parseCd(place), id = o && trackId(o.code, o.key);
  const label = `<span translate="no">${placeLabel(place)}</span>`;
  return `<span class="same" title="${esc(`The same recording is on the box set at ${shownPlace(place)} (found from the audio)`)}">`
    + (id ? `<a class="go" href="#${esc(id)}">${label}</a>` : label) + '</span>';
}
/* the Same as column's other entries: pieces found to be the same recording on another album (data.js rel, kind
   same, read both ways), each linked to its track: 歌-1-4 for R-1 */
function sameRecordings(place){
  return (REL[place] || []).filter(x => x.kind === 'same').map(x => {
    const o = parseCd(x.other), al = o && ALBUMS[o.code], id = o && al?.t[o.key] && trackId(o.code, o.key);
    const name = al ? al.n[al.n.length - 1] : '';
    const label = `<span translate="no">${placeLabel(x.other)}</span>`;
    return `<span class="same" title="${esc(`The same recording is on ${name} as ${shownPlace(x.other)}${x.note ? ': ' + x.note : ''}`)}">`
      + (id ? `<a class="go" href="#${esc(id)}">${label}</a>` : label) + '</span>';
  }).join('');
}
/* an album's heading: cover, name and, while it is open, its links (VGMdb, tray card) under the name; the cover grows
   while it is open (styles.css). A link inside a summary opens the link without toggling the panel. */
/* an album's cover: when it has a separate closed-state picture (th), that shows while closed and the cover itself while open */
const albumSummary = (al, title, count) => (al.th ? `<img class="al-th" src="${esc(al.th)}" alt=""><img class="al-full" src="${esc(al.img)}" alt="">`
  : al.img ? `<img src="${esc(al.img)}" alt="">` : '') + `<span class="al-title">${title}${albumSub(al, count)}</span>`;
/* under an album's title: its track (or disc) count, and once open, its VGMdb link */
const albumSub = (al, count) => `<span class="al-sub">${en(count)}${al.v ? `<span class="al-links"> · ${ext(`https://vgmdb.net/album/${al.v}`, 'VGMdb', '')}</span>` : ''}</span>`;
/* an album whose every track is listed and measured (the box-set discs, the S album): not just the cited tracks */
const albumComplete = al => !!al.l && Object.keys(al.t).every(k => al.l[k]);
/* every album at the top level, in order. A set (the box set, the song box) shows its cover and links at the top of its
   panel and its discs nested inside it as albums of their own; the song box's discs are cut from its one track list */
function renderAlbums(){
  // what the page covers, and where to find the rest
  app.insertAdjacentHTML('beforeend', `<p class="note page-note">${en('This page covers the Sailor Moon Memorial Music and Song Boxes, the Music Collection CDs referenced in the Cue Sheets and BGM Lists, and one single (La Soldier) that\'s missing from the other albums. Pretty much all of the music that was used in the 90s anime and movies is represented here.')}</p>`
    + `<p class="note page-note">${en(`Many other CDs and singles have been released over the years: compilations, character/image songs, piano arrangements, Christmas albums, etc. You can find info on most of those at ${ext('https://sailormusic.net/anime/', 'sailormusic.net', 'The Sailor Moon anime\'s albums and singles on sailormusic.net')} and ${ext('https://vgmdb.net/product/1233', 'VGMdb', 'The Sailor Moon franchise on VGMdb')}.`)}</p>`);
  const pieces = albumPieces();
  const panel = (id, al, parent, title, code = id, pc = pieces[code]) => {
    ALBUM_PANEL[id] = parent;
    const n = Object.keys(al.t).length;
    return subDetails('al-' + id, albumSummary(al, title, `${n} ${n === 1 ? 'track' : 'tracks'}`), '',
      // a single always lists all its tracks
      () => (al.p || al.dn || albumComplete(al) || /^(CODC|CODA|FMDC)/.test(code) ? '' : `<p class="note">${en('Only the tracks the Memorial Music Box booklet cites are listed.')}</p>`)
        + albumTable(code, al, pc));
  };
  const set = (code, al, discs, unit = 'discs') => {
    ALBUM_PANEL[code] = '';
    const d = app.appendChild(details('sub', 'al-' + code, albumSummary(al, tx(al.n), `${discs.length} ${unit}`), 'inner discs'));
    d.build = () => {};   // its discs are already in place; each builds its own table when opened
    const body = d.querySelector('.inner');
    discs.forEach(([id, dal, title, dcode, dpc]) => body.appendChild(panel(id, dal, 'al-' + code, title, dcode, dpc)));
  };
  const discTitle = (n, name) => tx([`ディスク${n}　${name[0]}`, `Disc ${n}: ${name[1]}`]);
  const ofDisc = (o, n) => o && Object.fromEntries(Object.entries(o).filter(([key]) => key.split('-')[0] === n));
  Object.keys(ALBUMS).filter(k => !ALBUMS[k].p).forEach(k => {
    const al = ALBUMS[k];
    if (k === 'MMB') set(k, al, Object.keys(ALBUMS).filter(c => ALBUMS[c].p === 'MMB').sort((a, b) => ALBUMS[a].d - ALBUMS[b].d)
      .map(c => [c, ALBUMS[c], discTitle(ALBUMS[c].d, ALBUMS[c].n)]));
    else if (al.dn) set(k, al, Object.entries(al.dn).map(([n, name]) =>
      [`${k}-${n}`, {t: ofDisc(al.t, n), l: ofDisc(al.l, n), ar: ofDisc(al.ar, n), cr: ofDisc(al.cr, n), img: name[2], dn: al.dn}, discTitle(n, name), k, ofDisc(pieces[k], n)]));
    else app.appendChild(panel(k, al, '', tx(al.n)));
  });
}
/* ---------- the songs page ----------
   Every vocal song on the Memorial Song Box, and the Sailor Moon songs the cue sheets use that it doesn't have (data.js
   songs). Each starts from its places (its vocal recordings, or for a song not on the song box its instrumental and
   music-box versions); everything else is found through the relations (data.js rel): other recordings, karaoke,
   instrumental and music-box versions, edits and sizes of those, and the BGM pieces that use the song's melody. Its
   uses are the cue-sheet rows that play the song itself (each row's sg). */
const SONG_USES = {};
[...D.works.filter(w => w.type !== 'movie'), ...D.works.filter(w => w.type === 'movie')].forEach(w => w.parts.forEach(p => p.r.forEach(r =>
  (r.sg || []).forEach((sg, i) => {
    // a row sharing its head row's merged credit cell and playing the same song is the head row's use (see shareHead)
    if ((shareHead(p, r)?.sg || []).includes(sg)) return;
    (SONG_USES[sg] ||= []).push({w, id: ROW_ID.get(r), part: w.type === 'movie' ? null : p.k[0], m: r.m, d: r.d, place: r.sgp?.[i] || null, alt: r.sga?.[i] || null});
  }))));
/* a film row by the CD place it plays (a film table doubles as the film's music list), for a version's uses */
// every film row playing a place (two films can play the same track: 10-2 opens both the S and SuperS movies); the first
// is the place's own row
let FILM_AT;
const filmRowsAt = place => {
  if (!FILM_AT) { FILM_AT = {}; D.works.filter(w => w.type === 'movie').forEach(w => w.parts.forEach(p => p.r.forEach(r => {
    const pl = r.cdx && r.cdx !== NO_CD ? r.cdx : r.cd; if (pl && !(r.cl || []).some(c => c[1])) (FILM_AT[pl] ||= []).push(ROW_ID.get(r)); }))); }
  return FILM_AT[place] || [];
};
const filmRowAt = place => filmRowsAt(place)[0];
/* the versions of a song, in groups: [{key, group, x (the relation that found it), via (the version it is a version of)}] */
const SONG_GROUPS = [['tv', 'TV size'], ['vocal', 'Full song'], ['karaoke', 'Karaoke'], ['instrumental', 'Instrumental versions'],
  ['music box', 'Music box versions'], ['other', 'Other versions'], ['melody', "Pieces that use the song's melody"]];
function songVersions(song){
  const out = [], seen = new Set();
  // a piece already listed, or the same recording as one listed (its Same as column shows it), isn't listed again
  const add = v => { if (seen.has(v.key)) return false; seen.add(v.key); alsoOn(keyPlace(v.key)).forEach(k => seen.add(k)); out.push(v); return true; };
  // a whole track whose every piece uses the melody (1-57): each piece on its own row, as the BGM lists cite them
  const pieces = key => { const o = parseCd(key), sp = o && !o.piece && ALBUMS[o.code]?.s?.[o.key];
    return sp && sp.length > 1 ? sp.map((_, i) => `${key}-${i + 1}`) : [key]; };
  const sameAs = key => [key, ...(REL[key] || []).filter(x => x.kind === 'same').map(x => x.other)];
  // root: the starting recording a version is made from (its index in song.p), for a song with a table per recording
  song.p.forEach(([key, role], root) => add({key, group: role === 'vocal' ? 'vocal' : role, root}));
  const walk = (key, depth, root) => sameAs(key).forEach(k => (REL[k] || []).forEach(x => {
    if (x.kind === 'same') return;
    if (x.kind === 'recording') { if (add({key: x.other, group: 'vocal', x, root})) walk(x.other, depth, root); return; }
    if (!x.back) return;   // only what is made from this piece
    // a TV size has its own group; a karaoke, instrumental or music box of a version (a TV size's karaoke) goes in that group too
    const g = x.kind === 'size' && /^TV size/.test(x.what || '') ? 'tv'
      : {karaoke: 'karaoke', instrumental: 'instrumental', 'music box': 'music box', uses: 'melody'}[x.kind] || 'other';
    pieces(x.other).forEach(pk => { if (add({key: pk, group: depth && g === 'tv' ? 'other' : g, x, from: k, via: depth ? key : null, root}) && depth < 1 && g !== 'melody') walk(pk, depth + 1, root); });
  }));
  song.p.forEach(([key], root) => walk(key, 0, root));
  // TV sizes without sound effects first
  const se = v => v.group === 'tv' && /sound effects/.test(v.x.what) ? 1 : 0;
  return out.map((v, i) => [v, i]).sort((a, b) => se(a[0]) - se(b[0]) || a[1] - b[1]).map(a => a[0]);
}
/* where a piece is: its CD place (a BGM code's place, from the lists) */
const keyPlace = key => parseCd(key) ? key : codePlace(key);
/* the BGM list or film row that lists a piece: by its code, its place's code, or its place (a row with no code, cue-cd-...) */
function listRow(key){
  if (!parseCd(key)) return ROW_PANEL[cueId(key)] ? cueId(key) : '';
  const c = placeCode(key) || placeCode(key.replace(/-\d+$/, ''));
  if (c && ROW_PANEL[cueId(c)]) return cueId(c);
  if (ROW_PANEL['cue-cd-' + key]) return 'cue-cd-' + key;
  return filmRowAt(key) || '';
}
/* the same recording elsewhere: the relations' same, and the original albums' pieces found on the box set (albums.js q) */
function alsoOn(place){
  if (!place) return [];
  sameAsOriginals('');   // builds ORIGINALS
  return [...(REL[place] || []).filter(x => x.kind === 'same').map(x => x.other), ...(ORIGINALS[place] || []).map(o => o.label)];
}
const placeLink = place => { const o = parseCd(String(place).replace(/[a-z]$/, '')), track = o && ALBUMS[o.code]?.t[o.key];
  return track ? `<a class="go" href="${esc(ALBUMS_PAGE)}#${esc(trackId(o.code, o.key))}" title="Show on the albums page" translate="no">${placeLabel(place)}</a>` : `<span translate="no">${placeLabel(place)}</span>`; };
/* the cues a version plays in, as rows beside it: every episode of a season it opens (one line each), then the cue-sheet
   rows that use it, by its BGM list or film row (or, with neither, its CD place), and the rows that name the song and give
   this version (a film row's CD place, a credit's code). [{theme} | {w, id, part, m, d}] */
function versionCues(v){
  const place = keyPlace(v.key), row = listRow(v.key), id = row || (place ? 'cue-cd-' + place : '');
  const films = [row, ...(place ? filmRowsAt(place).filter(r => r !== row) : [])];   // and another film's row playing it
  const rows = [...films.filter(r => OWN_USE[r]).map(r => OWN_USE[r]), ...(USES[id] || [])].flatMap(e => e.rows.map(x => ({w: e.w, ...x})));
  return [...(place ? THEME_USES[place] || [] : []).map(t => ({theme: t})), ...rows];
}
/* one cue's link: the episode or movie (its part and M in the tooltip), and for a piece using the melody (desc) › its
   cue-sheet row's description, as the albums page's uses show them; or a season's episodes for an opening */
const cueLink = (c, desc = false) => c.theme
  ? `<a class="go ref-link" href="${esc(pageHref('tv'))}#sec-${esc(c.theme.s)}" title="${esc(themeTitle(c.theme))}"><span class="ref-go">${REF_ICON}</span><span class="du-text"><span class="du-ep">${en(themeEps(c.theme))}</span></span></a>`
  : refLink(c.id, (c.w.type === 'movie' ? FILMS[c.w.id].short : c.w.n ? 'Episode ' + c.w.n : 'Special') + (c.part ? `: ${c.part} part, M ${c.m}` : `: M ${c.m}`),
      `<span class="du-text"><span class="du-ep">${en(esc(c.w.type === 'movie' ? FILMS[c.w.id].short : c.w.n ? 'Ep ' + c.w.n : 'SP'))}${c.alt && !(desc && c.d) ? altMark(c.alt) : ''}</span>`
      + `${desc && c.d ? REF_SEP + `<span class="du-desc">${stack(c.d, x => esc(x) + (c.alt ? altMark(c.alt) : ''))}</span>` : ''}</span>`);
/* a use that could be another recording too (song_uses alt): the full size or the TV size, when the episode plays only
   the part the two share */
const altMark = alt => `<span class="alt-mark" title="${esc(`Full size or TV size: the episode plays only the part they share, so it could also be ${relTarget(alt).label}`)}">*</span>`;
/* a cell of cues: the total at the top (an opening counts each episode), then a link per cue */
const cueCount = cues => cues.reduce((a, c) => a + (c.theme ? c.theme.n : 1), 0);
const cueCell = (cues, desc = false) => { const n = cueCount(cues); return !n ? '<td class="sg-ep"></td>'
  : `<td class="sg-ep"><span class="sg-n">${en(`${n} ${n === 1 ? 'use' : 'uses'}`)}</span><ul class="sg-cues">${cues.map(c => `<li>${cueLink(c, desc)}</li>`).join('')}</ul></td>`; };
/* the singer a piece's vocal credit names (English), for "the DALI version": the first credit, without its role */
const singerOf = key => { const place = key && keyPlace(key), o = place && parseCd(place.replace(/[a-z]$/, '')), ar = o && ALBUMS[o.code]?.ar?.[o.key];
  return ar ? ar[ar.length - 1].split(';')[0].replace(/^[^:]*:\s*/, '').trim() : ''; };
/* a version's row: its album place and title, and the cues it plays in (a melody piece, in its own table: no vocals or credits) */
function songRow(v, melody = false){
  const place = keyPlace(v.key), o = place && parseCd(place.replace(/[a-z]$/, ''));
  const title = o && ALBUMS[o.code]?.t[o.key], ar = o && ALBUMS[o.code]?.ar?.[o.key];
  // what it is: a karaoke "with chorus", an edit, a TV size... and, for a version of a version, of which
  // (a track with a vocal credit shows the credit instead)
  // a karaoke, instrumental or music box names the singer of the version it is made from, when the song has more than one
  // recording: "Karaoke of the DALI version"
  let what = '';
  if (v.x && !ar && v.group !== 'vocal' && v.group !== 'melody') {
    const t = (REL_ROLE[v.x.kind]?.[1] || v.x.kind).replace(' ({W})', v.x.what ? ' (' + v.x.what + ')' : '').replace('{W}', v.x.what || '');
    // or, when the version it is made from heads a section of its own (an arrangement), names that: "of the Otsuki arrangement"
    const made = ['karaoke', 'instrumental', 'music box'].includes(v.x.kind), src = v.from && keyPlace(v.from);
    const arrangement = made && src && (THEME_USES[src] || []).find(t => t.w)?.w;
    const singer = !arrangement && v.multi && made && singerOf(v.from);
    what = t[0].toUpperCase() + t.slice(1) + (arrangement ? ` of the ${arrangement}` : singer ? ` of the ${singer} version` : v.via ? ' of ' + (keyPlace(v.via) ? shownPlace(keyPlace(v.via)) : v.via) : '');
  }
  const note = (place && D.vnotes?.[place]) || v.cues?.find(c => c.theme?.x)?.theme.x;
  return `<tr id="sg-${esc(v.song)}-${v.n}"><td class="num">${place ? placeLink(place) : ''}</td>`
    + `<td class="sg-t">${title ? stack(title) : ''}${what ? `<span class="sg-what">${en(esc(what))}</span>` : ''}${melody ? '' : titleCredits(dropShared(versionCredits(v), v.shared))}</td>`
    + (melody ? '' : songVocals(ar)) + songNotes(note) + cueCell(v.cues, melody) + '</tr>';
}
/* a version's credits: the track's own printed ones, or, where it prints none (the Song Box), those of the same recording
   elsewhere (its single); and a theme's arranger from the theme data, unless the track prints one */
function versionCredits(v){
  const place = keyPlace(v.key), arr = v.cues?.find(c => c.theme?.c)?.theme.c;
  const crOf = p => { const q = parseCd(String(p).replace(/[a-z]$/, '')); return q && ALBUMS[q.code]?.cr?.[q.key]; };
  const cr = place && songCreditPart(crOf(place) || alsoOn(place).map(crOf).find(Boolean), D.songs.find(g => g.id === v.song));
  return joinCredits(cr, cr && /編曲/.test(cr[0]) ? null : arr);
}
/* credits as items, one per role and name: 作・編曲／樫原伸彦 becomes music and arrangement, so a version printing 作曲 matches
   one printing 作・編曲. Anything else (使用楽曲「…」, 脚本, a BGM's bracketed credits) is an item with no role. Each item
   keeps the line it came from (k). null when the three languages don't split into the same number of lines. */
const CR_ROLE = {'作詩': 'lyrics', '作詞': 'lyrics', '作曲': 'music', '作': 'music', '編曲': 'arrangement', '編': 'arrangement'};
const CR_WORD = {lyrics: ['作詩', 'Sakushi', 'Lyrics'], music: ['作曲', 'Sakkyoku', 'Music'], arrangement: ['編曲', 'Henkyoku', 'Arrangement']};
/* a credited name, for telling whether two credits name the same person: without spaces, and with a kanji's old form
   read as its standard one (芹澤 類 on the song box, 芹沢 類 on the box set) */
const OLD_KANJI = {澤: '沢', 邊: '辺', 邉: '辺', 齋: '斎', 齊: '斉', 髙: '高', 﨑: '崎', 濱: '浜', 廣: '広', 櫻: '桜', 國: '国', 惠: '恵', 眞: '真', 實: '実'};
const sameName = n => n.replace(/\s/g, '').replace(/[澤邊邉齋齊髙﨑濱廣櫻國惠眞實]/g, k => OLD_KANJI[k]);
function creditItems(c){
  const L = tri(c).map(creditSplit); if (L[1].length !== L[0].length || L[2].length !== L[0].length) return null;
  return {L, items: L[0].flatMap((ja, k) => {
    const m = /^([^／「（(]+)／(.+)$/.exec(ja), roles = m && m[1].split('・').map(r => CR_ROLE[r]);
    if (!roles || roles.some(r => !r)) return [{k}];
    const ro = L[1][k].replace(/^[^:]*:\s*/, ''), en = L[2][k].replace(/^[^:]*:\s*/, '');
    return roles.map(r => ({k, role: r, name: sameName(m[2]), t: [`${CR_WORD[r][0]}／${m[2]}`, `${CR_WORD[r][1]}: ${ro}`, `${CR_WORD[r][2]}: ${en}`]}));
  })};
}
/* the credits a song's versions have in common, shown above its table: lyrics, music and arrangement when every version
   that credits them names the same people. A credit they don't share goes under its version's title. {role: item} */
function sharedCredits(crs){
  const rows = crs.filter(Boolean).map(creditItems).filter(Boolean), out = {};
  ['lyrics', 'music', 'arrangement'].forEach(r => {
    const names = rows.map(x => x.items.filter(i => i.role === r).map(i => i.name).sort().join('|')).filter(Boolean);
    if (names.length && names.every(n => n === names[0]) && !names[0].includes('|'))
      out[r] = rows.flatMap(x => x.items).find(i => i.role === r);
  });
  return out;
}
/* a version's credits without the shared ones: a line keeps its printed form unless part of it moved up (作・編曲 with a
   shared composer leaves 編曲) */
function dropShared(c, shared){
  if (!c || !shared || !Object.keys(shared).length) return c;
  const x = creditItems(c); if (!x) return c;
  const gone = i => i.role && shared[i.role]?.name === i.name;
  const lines = [[], [], []];
  x.L[0].forEach((_, k) => { const parts = x.items.filter(i => i.k === k), kept = parts.filter(i => !gone(i));
    if (kept.length === parts.length) [0, 1, 2].forEach(n => lines[n].push(x.L[n][k]));
    else kept.forEach(i => [0, 1, 2].forEach(n => lines[n].push(i.t[n]))); });
  return lines[0].length ? lines.map((l, n) => l.join(n ? '; ' : '　')) : null;
}
/* the shared credits, as a line above the song's table */
// one person in two roles reads as printed: 作詩・作曲／上田知華 (Lyrics and music: Chika Ueda)
const sharedLine = shared => {
  const l = [];
  ['lyrics', 'music', 'arrangement'].map(r => shared[r]).filter(Boolean).forEach(i => {
    const prev = l[l.length - 1];
    if (prev && prev.name === i.name) prev.roles.push(i.role); else l.push({name: i.name, roles: [i.role], t: i.t}); });
  const fmt = (x, n) => { if (x.roles.length === 1) return x.t[n];
    const w = x.roles.map(r => CR_WORD[r][n]), who = x.t[n].replace(/^[^／:]*[／:]\s*/, '');
    return n === 0 ? `${w.join('・')}／${who}` : n === 1 ? `${[w[0], ...w.slice(1).map(s => s.toLowerCase())].join(', ')}: ${who}`
      : `${w[0]}${w.slice(1).map(s => ' and ' + s.toLowerCase()).join('')}: ${who}`; };
  return l.length ? `<p class="note sg-shared" translate="no" title="${esc(CREDITS_TIP)}">${stack([0, 1, 2].map(n => l.map(x => fmt(x, n)).join(n ? '; ' : '　')))}</p>` : ''; };
/* the song's versions with their cues; the cue-sheet rows that name the song without saying which version: {vs, other} */
function songCues(song){
  // a row naming the song that gives its recording (song_uses place) joins that version's cues
  const named = SONG_USES[song.id] || [];
  // a use that could be another recording too (alt) keeps its asterisk however the version reached it
  const altOf = new Map(named.filter(u => u.alt).map(u => [u.id, u.alt]));
  const vs = songVersions(song).map(v => { const cues = versionCues(v).map(c => altOf.has(c.id) ? {...c, alt: altOf.get(c.id)} : c), ids = new Set(cues.map(c => c.id));
    return {...v, cues: [...cues, ...named.filter(u => u.place && u.place === keyPlace(v.key) && !ids.has(u.id))]}; });
  const seen = new Set(vs.flatMap(v => v.cues.map(c => c.id)));
  return {vs, other: (SONG_USES[song.id] || []).filter(u => !seen.has(u.id))};
}
/* a track's credits as they apply to one song: where the tray card names two songs a track uses (6-4: 使用楽曲「セーラー
   スターソング」作曲／荒木将器　「風も空もきっと…」作曲／上田知華), only that song's part, since each piece uses one */
function songCreditPart(cr, song){
  if (!cr || !song || (cr[0].match(/「/g) || []).length < 2) return cr;
  const ja = cr[0].replace(/^使用楽曲／?/, '').split(/(?=「)/), ro = cr[1].split(/; (?=Shiyou gakkyoku )/), en = cr[2].split(/; (?=Uses ")/);
  const i = ja.findIndex(g => g.includes(`「${song.t[0]}」`));
  return i < 0 || ro.length !== ja.length || en.length !== ja.length ? cr : ['使用楽曲' + ja[i].trim(), ro[i], en[i]];
}
/* a version's credits, each language on its own line (as printed: lyrics, music, arrangement, then vocals) */
/* credits one to a line: split at the separators (　 in Japanese, "; " in romaji and English) outside brackets, so a
   BGM credit's own "(Music: ...; Arrangement: ...)" stays on its line */
const creditSplit = (c, i) => { const out = ['']; let depth = 0; const sep = i ? '; ' : '　';
  if (!i) c = c.replace(/」(?=作|編)/g, '」　');   // 使用楽曲「…」作曲／…: the song, then its composer on the next line, as in English
  for (let k = 0; k < c.length; k++) { const ch = c[k];
    if ('（(「'.includes(ch)) depth++; else if ('）)」'.includes(ch)) depth--;
    if (!depth && c.startsWith(sep, k)) { out.push(''); k += sep.length - 1; } else out[out.length - 1] += ch; }
  return out; };
const creditLines = (c, i) => creditSplit(c, i).map(esc).join('<br>');
/* the site's own notes on a version (what differs from the other uses of a recording: the bell, a logo's sound effect) */
const songNotes = x => `<td class="sg-no">${x ? en(esc(x)) : ''}</td>`;
// the credits printed for a version and not shared by the song's others (the Stars ending's two arrangers): under its title
const titleCredits = c => c ? `<span class="sg-cr" translate="no">${stack(tri(c).map(creditLines), h => h)}</span>` : '';
const CREDITS_TIP = 'Lyrics, music and arrangement, as the Memorial Music Box tray cards and the original singles\' lyric sheets print them. The Song Box prints only the singers, so its tracks show the credits of the same recording on its single. An arranger no album prints comes from the theme data, as its song note says';
/* the singers, in a column of their own: the vocal credit without its 歌 (Uta, Vocals), the column saying it; other roles
   (コーラス, 声の出演) keep theirs */
const songVocals = ar => { const a = ar && tri(ar).map((x, i) => x.replace([/^歌／/, /^Uta: /, /^Vocals: /][i], ''));
  return `<td class="sg-vo">${a ? `<span translate="no">${stack(a.map(creditLines), h => h)}</span>` : ''}</td>`; };
const songHead = () => '<thead>' + headRow([{en: 'Album / track', c: 'num'}, {en: 'Title'}, {en: 'Vocals'},
  {...ED_HEAD.notes, sub: 'Added by this site'},
  {en: 'Uses', t: 'The cue-sheet rows that play this version: by its BGM list or movie table entry, or naming the song and giving this version. The openings aren\'t in the cue sheets, so each season is one line, counted once per episode'}], false) + '</thead>';
/* the BGM pieces that use the song's melody, in a table of their own under the song's: album place, title, notes, uses */
const melodyHead = () => '<thead>' + headRow([{en: 'Album / track', c: 'num'}, {en: 'Title'}, {...ED_HEAD.notes, sub: 'Added by this site'},
  {en: 'Uses', t: 'The cue-sheet rows that play this piece, by its BGM list or movie table entry'}], false) + '</thead>';
function songTable(song){
  const {vs, other} = songCues(song);
  const part = name => `<tr class="part"><th colspan="5"><span class="part-name">${en(name)}</span></th></tr>`;
  const themes = (THEME_SONG[song.id] || []).filter(t => t.w);
  const shared = sharedCredits([...vs.map(v => versionCredits({...v, song: song.id})), ...themes.map(t => t.c)]);
  const row = (v, sh = shared) => songRow({...v, song: song.id, n: vs.indexOf(v), multi: vs.filter(w => w.group === 'vocal').length > 1, shared: sh});
  // a theme with a heading of its own (the Stars ending's two arrangements) heads its own section, first, in episode order:
  // a version on no album (a row with no album place), or the album version it is counted on
  const named = v => v.cues.find(c => c.theme?.w)?.theme;
  const own = [...themes.map((t, i) => ({t, html: `<tr id="sgx-${esc(song.id)}-${i}"><td class="num"></td>`
      + `<td class="sg-t">${stack(tri(song.t))}${titleCredits(dropShared(t.c, shared))}</td>${songVocals(singerCredit(song))}${songNotes(t.x)}${cueCell([{theme: t}])}</tr>`})),
    ...vs.filter(named).map(v => ({t: named(v), html: row(v)}))].sort((a, b) => a.t.from - b.t.from);
  const groups = (list, sh = shared) => SONG_GROUPS.filter(([g]) => g !== 'melody').map(([g, name]) => { const l = list.filter(v => v.group === g && !named(v)); if (!l.length) return '';
      return `<tbody>${part(name)}${l.map(v => row(v, sh)).join('')}</tbody>`; }).join('');
  const table = b => `<div class="scroll"><table class="bk" data-kind="song">${songHead()}${b}</table></div>`;
  // a song with a table per recording (Moonlight Legend: the DALI and the Moon Lips versions): each recording's versions
  // under its heading and note; a row naming the song but not its recording, after them
  const recs = song.p.map(([, , h, n], i) => h ? {i, h, n} : null).filter(Boolean);
  if (recs.length) {
    const unsorted = vs.filter(v => !recs.some(r => r.i === v.root));
    const tables = recs.map((r, k) => {
      // the credits this recording's versions share that the whole song doesn't (its arranger): a line under its heading
      const list = vs.filter(v => v.root === r.i || !k && unsorted.includes(v));
      const own2 = Object.fromEntries(Object.entries(sharedCredits(list.map(v => versionCredits({...v, song: song.id})))).filter(([role]) => !shared[role]));
      const b = (k ? '' : own.map(o => `<tbody>${part(o.t.w)}${o.html}</tbody>`).join('')) + groups(list, {...shared, ...own2});
      // one block, so the panel's grid gap falls between the recordings, not between a heading and its table
      return b ? `<div class="sg-rec-block"><h3 class="sg-rec">${en(esc(r.h))}</h3>${sharedLine(own2)}${r.n ? `<p class="note sg-rec-note">${en(esc(r.n))}</p>` : ''}${table(b)}</div>` : ''; }).join('')
      + (other.length ? `<div class="sg-rec-block"><h3 class="sg-rec">${en('Recording not given in the cue sheets')}</h3>` + table(`<tbody><tr id="sgu-${esc(song.id)}"><td class="num"></td><td class="sg-t"></td><td class="sg-vo"></td><td class="sg-no"></td>${cueCell(other)}</tr></tbody>`) + '</div>' : '');
    return sharedLine(shared) + tables + melodyPanel();
  }
  const body = own.map(o => `<tbody>${part(o.t.w)}${o.html}</tbody>`).join('')
    + groups(vs)
    + (other.length ? `<tbody>${part('Version not given in the cue sheets')}<tr id="sgu-${esc(song.id)}"><td class="num"></td><td class="sg-t"></td><td class="sg-vo"></td><td class="sg-no"></td>${cueCell(other)}</tr></tbody>` : '');
  return (body ? sharedLine(shared) + table(body) : '') + melodyPanel();
  function melodyPanel(){
  const melody = vs.filter(v => v.group === 'melody' && !named(v)), mname = SONG_GROUPS.find(([g]) => g === 'melody')[1];
  // the pieces using the melody: a panel of their own inside the song's, closed at first
  const mUses = melody.reduce((n, v) => n + cueCount(v.cues), 0);
  const mmeta = `${melody.length} ${melody.length === 1 ? 'piece' : 'pieces'}` + (mUses ? `, used ${mUses} ${mUses === 1 ? 'time' : 'times'}` : '');
  const mtable = melody.length ? `<details class="sub sg-melody" id="sgm-${esc(song.id)}"><summary><span class="chev">▶</span><span class="sum-title"><span class="sum-name">${en(mname)}</span><span class="sum-meta">${en(mmeta)}</span></span></summary>`
    + `<div class="inner"><div class="scroll"><table class="bk" data-kind="song">${melodyHead()}<tbody>${melody.map(v => songRow({...v, song: song.id, n: vs.indexOf(v), shared}, true)).join('')}</tbody></table></div></div></details>` : '';
  return mtable;
  }
}
/* how many times the song itself plays (not the pieces using its melody): its versions' cues (a season's opening counts each episode) and the rows naming it */
const songPlays = song => { const {vs, other} = songCues(song);
  return vs.filter(v => v.group !== 'melody').reduce((a, v) => a + cueCount(v.cues), 0) + other.length
    + cueCount((THEME_SONG[song.id] || []).map(t => ({theme: t}))); };
/* a song the shows use: the song itself plays, or a piece using its melody does (The Three O'Clock Fairy). The songs page
   lists only these, and only these are linked to it */
const SONG_USED = new Map();
const songUsed = g => { if (!SONG_USED.has(g.id)) SONG_USED.set(g.id, songPlays(g) > 0
  || songCues(g).vs.some(v => v.group === 'melody' && cueCount(v.cues) > 0)); return SONG_USED.get(g.id); };
function renderSongs(){
  app.insertAdjacentHTML('beforeend', `<p class="note page-note">${en('The songs used in episodes, movies, and specials, as listed in the cue sheets.')}</p>`);
  const panel = song => {
    const nUses = songPlays(song), meta = nUses ? `Played ${nUses} ${nUses === 1 ? 'time' : 'times'}` : '';
    // a character song: whose it is, first in its note (Character song for Seiya Kou)
    const who = song.c && tri(song.c)[2].split(', ').map(n => /^Three Lights$/.test(n) ? 'the ' + n : n);   // a group: the Three Lights
    const note = [who && `Character song for ${who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who.at(-1) : who[0]}.`, song.n].filter(Boolean).join(' ');
    // a still from its opening or ending, at the top: a click shows it full size
    const shot = song.img ? `<button type="button" class="sg-shot" title="Show full size"><img src="${esc(song.img[0])}" alt="${esc(song.img[1])}" loading="lazy"></button>` : '';
    const d = subDetails('song-' + song.id, tx(tri(song.t)), en(meta), () =>
      shot + (note ? `<p class="note">${en(esc(note))}</p>` : '') + songTable(song));
    // closed: a square detail of the still beside the title (images/song-shots/thumbs), as the albums page's covers; open: the still itself
    if (song.img) d.querySelector('summary .chev').insertAdjacentHTML('afterend', `<img class="sg-th" src="${esc(song.img[0].replace(/([^/]+)$/, 'thumbs/$1'))}" alt="">`);
    return d;
  };
  // a song's still, full size, in a lightbox over the dimmed page; any click or Escape closes it
  const shotDlg = document.body.appendChild(document.createElement('dialog'));
  shotDlg.className = 'shot-dlg';
  shotDlg.addEventListener('click', () => shotDlg.close());
  app.addEventListener('click', e => { const b = e.target.closest('.sg-shot'); if (!b) return;
    const img = b.querySelector('img'); shotDlg.innerHTML = `<img src="${esc(img.getAttribute('src'))}" alt="${esc(img.alt)}">`; shotDlg.showModal(); });
  // a melody panel (built hidden, with its song's) measures its cut-off notes once it opens
  app.addEventListener('toggle', e => { const d = e.target; if (d.matches?.('details.sg-melody') && d.open) measureXcols(d); }, true);
  // three groups: the openings and endings (in the order they first play), the insert songs, and the character songs
  const themeIds = [...new Set((D.themes || []).map(t => t.g || songsOf([t.p])[0]).filter(Boolean))];
  const group = (id, name, songs) => {
    if (!songs.length) return;
    const d = app.appendChild(details('sub', id, `<span class="sum-title">${tx(name)}<span class="sum-meta">${en(`${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`)}</span></span>`, 'inner discs'));
    d.build = () => {};   // its songs are already in place; each builds its own table when opened
    songs.forEach(g => d.querySelector('.inner').appendChild(panel(g)));
  };
  const used = D.songs.filter(songUsed);
  /* when a song was first heard: its earliest use, the song itself or a piece using its melody. An episode goes by its
     number; a film or special just after the episode it came out after (works af); within one, by M number */
  const heard = c => c.theme ? [c.theme.from, 0, 0] : [c.w.type === 'tv' ? c.w.n : (c.w.af ?? 0) + .5, D.works.indexOf(c.w), parseFloat(c.m) || 0];
  const before = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const usesOf = g => { const {vs, other} = songCues(g); return [...vs.flatMap(v => v.cues), ...other, ...(THEME_SONG[g.id] || []).map(t => ({theme: t}))]; };
  const firstHeard = g => usesOf(g).map(heard).sort(before)[0] || [Infinity, 0, 0];
  const byHeard = songs => songs.map(g => [g, firstHeard(g)]).sort((a, b) => before(a[1], b[1])).map(([g]) => g);
  // a song heard only in the films and the special (not in a TV episode): a group of its own
  const filmOnly = g => usesOf(g).every(c => !c.theme && c.w.type !== 'tv');
  group('songs-themes', ['オープニング・エンディング', 'Oopuningu・Endingu', 'Opening & Ending Songs'], themeIds.map(songById).filter(g => g && songUsed(g)));
  const rest = used.filter(g => !themeIds.includes(g.id));
  // the character songs among them (whose they are is in each one's note)
  group('songs-insert', ['挿入歌', 'Sounyuuka', 'Insert Songs'], byHeard(rest.filter(g => !filmOnly(g))));
  group('songs-films', ['劇場版・スペシャルの歌', 'Gekijouban・Supesharu no Uta', 'Movie & Special Songs'], byHeard(rest.filter(filmOnly)));
  // at the end of the films' group, the other songs the films and specials use (listed in the other groups): a link to each, with where it plays
  const filmName = w => FILMS[w.id]?.short || 'SuperS special';
  const alsoIn = byHeard([...themeIds.map(songById).filter(g => g && songUsed(g)), ...rest.filter(g => !filmOnly(g))]
    .filter(g => usesOf(g).some(c => !c.theme && c.w.type !== 'tv')))
    .map(g => { const ws = [...new Set(usesOf(g).filter(c => !c.theme && c.w.type !== 'tv').sort((a, b) => before(heard(a), heard(b))).map(c => c.w))];
      return `<li><a class="go song-link" href="#song-${esc(g.id)}" title="Show the song">${en(esc(songTitle(g)))}</a> <span class="sg-also-w">${en('(' + esc(ws.map(filmName).join(', ')) + ')')}</span></li>`; });
  const films = document.getElementById('songs-films');
  if (films && alsoIn.length) films.querySelector('.inner').insertAdjacentHTML('beforeend',
    `<details class="sub sg-also" id="songs-also"><summary><span class="chev">▶</span><span class="sum-title">${en('Songs from the TV series that also play in the movies and specials')}</span></summary><ul class="note">${alsoIn.join('')}</ul></details>`);
}
/* open a song (#song-moonlight-legend), or a row in its tables (sg-moonlight-legend-3, sgu-..., sgx-...: back from another page) */
function revealSong(id){
  const m = /^(?:song|sg[ux]?)-(.+?)(?:-(\d+))?$/.exec(id || ''); if (!m) return false;
  const sid = /^song-/.test(id) ? id.slice(5) : m[1], d = document.getElementById('song-' + sid); if (!d) return false;
  const group = d.parentElement.closest('details'); if (group) group.open = true;   // a character song: open its group too
  d.open = true; d.build();
  const row = /^song-/.test(id) ? null : document.getElementById(id);
  const mel = row?.closest('details.sg-melody'); if (mel) mel.open = true;   // a piece using the melody: open its panel
  goTo(row || d, row ? 'center' : 'start', row ? 1800 : 0);
  return true;
}

/* an albums-page link (#al-7, #al-7-22) opens its album (and the box set, for a disc) and scrolls to it */
function revealAlbum(id){
  const code = Object.keys(ALBUM_PANEL).filter(c => id === 'al-' + c || id.startsWith('al-' + c + '-')).sort((a, b) => b.length - a.length)[0];
  if (!code) return false;
  [ALBUM_PANEL[code], 'al-' + code].filter(Boolean).forEach(pid => { const p = document.getElementById(pid); p.open = true; p.build(); });
  const el = document.getElementById(id); if (!el) return false;
  goTo(el, id === 'al-' + code ? 'start' : 'center', id === 'al-' + code ? 0 : 1800);
  return true;
}

/* the TV page's season headings: the episodes a season covers, in small text under its name */
function epSpan(sid){
  const eps = D.works.filter(w => (w.type === 'tv' || w.type === 'special') && w.s === sid), ns = eps.map(w => w.n).filter(Boolean);
  return `<span class="sec-eps">${en(`Episodes ${Math.min(...ns)}–${Math.max(...ns)}${eps.some(w => !w.n) ? ' &amp; SP' : ''}`)}</span>`;
}
/* a song's vocal credit: its first recording's, for a version on no album */
const singerCredit = g => { const p = g && keyPlace(g.p[0][0]), o = p && parseCd(p); return o && ALBUMS[o.code]?.ar?.[o.key] || null; };
/* credits as one, in each language: a vocal credit, the tray card's other credits, an arranger from the theme data... */
const joinCredits = (...cs) => { const l = cs.filter(Boolean).map(tri); return l.length ? [0, 1, 2].map(i => l.map(c => c[i]).join(i ? '; ' : '　')) : null; };
/* the TV page's season: its opening and ending themes (which the cue sheets don't list), each linked to its album track */
/* a song's version row on the songs page (sg-moonlight-legend-0: the DALI TV size, -1: the Moon Lips one…), by its album
   place; the song itself when the place isn't one of its versions */
function versionRow(sid, place){
  const song = D.songs.find(x => x.id === sid), n = song ? songVersions(song).findIndex(v => keyPlace(v.key) === place) : -1;
  return n >= 0 ? `sg-${sid}-${n}` : `song-${sid}`;
}
function seasonThemes(sid){
  // one grid for them all, so the songs line up whatever the labels' widths
  const items = (D.themes || []).filter(t => t.s === sid).map(t => {
    const label = `<span class="tn-l" title="${t.l ? 'The ending of this episode; its cue sheet lists it' : "Heard in every episode; the cue sheets don't list it"}">${en((t.r === 'opening' ? 'Opening theme' : 'Ending theme') + (t.a ? (t.a === t.b ? `, ep ${t.a}` : `, eps ${t.a}–${t.b}`) : '') + (t.a && t.o ? ' &amp; SP' : '') + ':')}</span>`;
    // a version on no album: the song, linked to the songs page, then what it is
    if (!t.p) { const g = D.songs.find(x => x.id === t.g), tt = tri(g.t), at = joinCredits(singerCredit(g), t.c);
      const own = D.themes.filter(x => !x.l && !x.p && x.g === g.id && x.w).indexOf(t);   // its row on the songs page (sgx-…), in THEME_SONG's order
      return label + `<a class="go ref-link tn-t" href="${esc(SONGS_PAGE)}#${own >= 0 ? `sgx-${esc(g.id)}-${own}` : `song-${esc(g.id)}`}" title="Show on the songs page"><span class="ref-go">${NO_CD_ICON}</span><span>${stack(tt.map((x, i) => esc(x) + (at ? ` <span class="artist">(${esc(at[i])})</span>` : '')), h => h)}</span></a>`; }
    const o = parseCd(t.p), title = o && ALBUMS[o.code]?.t[o.key], ar = o && ALBUMS[o.code]?.ar?.[o.key];
    // each language on its own line: the title, then who sings it
    const tt = title ? tri(title) : ['', '', ''], at = joinCredits(ar, t.c);
    const name = title ? stack(tt.map((x, i) => esc(x) + (at ? ` <span class="artist">(${esc(at[i])})</span>` : '')), h => h) : '';
    return label
      // as the albums page's BGM list links: an icon (a CD), then the text, no underline until hovered. Two links: the CD
      // to the album track, the text to the song on the songs page (both to the track for a recording of no song there)
      + (title ? (sg => { const track = `${esc(ALBUMS_PAGE)}#${esc(trackId(o.code, o.key))}`, place = esc(placeLabel(t.p).replace(/<[^>]+>/g, ''));
          return `<span class="ref-link tn-t split"><a class="go ref-go" href="${track}" title="${place}: show on the albums page" aria-label="${place}">${CD_ICON}</a>`
            + `<a class="go" href="${sg ? `${esc(SONGS_PAGE)}#${versionRow(sg, t.p)}` : track}" title="${sg ? 'Show this version on the songs page' : `${place}: show on the albums page`}">${name}</a></span>`; })(t.g || songsOf([t.p])[0]) : `<span class="tn-t">${placeLabel(t.p)}</span>`)
      + (t.w && !t.c ? `<span class="tn-p tn-w">${en(esc(t.w))}</span>` : '');
  }).join('');
  return items ? `<div class="note theme-note" id="themes-${esc(sid)}">${items}</div>` : '';   // id: so Back from the album track it links to returns here
}
/* one section per season: on index.html its BGM list; on tv.html its TV cue sheets; on movies.html its films */
const pointer = (html, id) => { const p = document.createElement('p'); p.className = 'note page-pointer'; p.id = id; p.innerHTML = en(html); return p; };   // id: so Back from the page it links to returns here
if (VIEW === 'albums') renderAlbums();
else if (VIEW === 'songs') renderSongs();
else ['SM','R','S','SS','ST'].forEach(sid => {
  const films = D.works.filter(w => w.type === 'movie' && FILMS[w.id]?.season === sid);
  if (VIEW === 'films' && !films.length) return;   // the movies page has only the seasons with films
  const logo = `<img src="${D.logos[sid]}" alt="${esc(D.logoAlt[sid])}">`;
  const box = section('sec-' + sid, logo + (VIEW === 'tv' ? `<span class="sec-name">${tx(D.ser[sid])}${epSpan(sid)}</span>` : tx(D.ser[sid])));
  if (VIEW === 'films') films.forEach(w => box.appendChild(filmPanel(w)));
  else if (VIEW === 'tv') {
    box.insertAdjacentHTML('beforeend', seasonThemes(sid) + tvList(sid));
    if (films.length) box.appendChild(pointer(`The ${films.length > 1 ? 'movies\' cue sheets are' : 'movie\'s cue sheet is'} on the <a href="${pageHref('films')}#sec-${sid}">Movie Cue Sheets &amp; BGM Lists</a> page.`, 'to-films-' + sid));
  } else {
    const list = D.bgm.find(b => b.id === sid); if (list) box.appendChild(bgmFlat(list, box.parentNode));
    box.appendChild(pointer(`The TV cue sheets are on the <a href="${pageHref('tv')}#sec-${sid}">TV Cue Sheets</a> page.`, 'to-tv-' + sid));
    if (films.length) box.appendChild(pointer(`The ${films.length > 1 ? 'movies\' BGM lists are' : 'movie\'s BGM list is'} on the <a href="${pageHref('films')}#sec-${sid}">Movie Cue Sheets &amp; BGM Lists</a> page.`, 'to-films-' + sid));
  }
});
/* an episode's cue sheet is built the first time it is opened */
function buildEpisode(d){
  if (d.dataset.done) return;
  const w = D.works.find(x => x.id === d.dataset.w);
  d.querySelector('.epbody').innerHTML = cueTable(w, true) + noteBlock(plainNotes.filter(n => n.w === w.id)) + pageTag(w.pp[0], w.pp[1]) + epTitleNote(w);
  fixSpanBorders(d);
  d.dataset.done = 1;
}
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('epi') && d.open) buildEpisode(d); }, true);

/* ---------- expand / collapse ---------- */
/* Expand all / Collapse all: light-blue text buttons just above the page's first section, and again at the end of the
   where-you-are line while it shows (ALL_TOOLS, added there each time the line is redrawn) */
document.addEventListener('click', e => { const b = e.target.closest('[data-all]'); if (b) document.querySelectorAll('details').forEach(d => d.open = b.dataset.all === 'open'); });
{ const first = document.querySelector('#app>details');
  if (first) first.insertAdjacentHTML('beforebegin', `<div class="all-tools">${ALL_TOOLS}</div>`); }

/* ---------- language checkboxes ---------- */
const langBox = document.getElementById('langs'), langInputs = [...langBox.querySelectorAll('input')];
function setLangs(on){
  ['ja', 'ro', 'en'].forEach(l => document.body.classList.toggle('l-' + l, on.includes(l)));
  // the page's main language (for screen readers and font choice): Japanese only when English is off
  document.documentElement.lang = on.includes('ja') && !on.includes('en') ? 'ja' : 'en';
  langInputs.forEach(i => { i.checked = on.includes(i.dataset.l); });
  // the button shows what's on, in short: 日 · RŌ · EN
  langNow.textContent = ['ja', 'ro', 'en'].filter(l => on.includes(l)).map(l => ({ja: '日', ro: 'RŌ', en: 'EN'})[l]).join(' · ');
}
/* the language button opens its little box of choices under it; a click outside, Escape or the button again closes it */
const langBtn = document.getElementById('langBtn'), langNow = document.getElementById('langNow');
const showLangs = open => { langBox.hidden = !open; langBtn.setAttribute('aria-expanded', open); if (open) langInputs.find(i => i.checked)?.focus(); };
langBtn.addEventListener('click', () => showLangs(langBox.hidden));
document.addEventListener('click', e => { if (!langBox.hidden && !e.target.closest('.lang-wrap')) showLangs(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !langBox.hidden) { showLangs(false); langBtn.focus(); } });
/* the page opens in English; a choice the reader makes is remembered for later visits */
langBox.addEventListener('change', e => {
  const on = langInputs.filter(i => i.checked).map(i => i.dataset.l);
  if (!on.length) { e.target.checked = true; return; }  // keep at least one language
  setLangs(on); measureXcols();   // what fits changes with the languages shown
  try { localStorage.setItem('mmb-lang-choice', on.join(',')); } catch (e) {}
});
let saved = null; try { saved = localStorage.getItem('mmb-lang-choice'); } catch (e) {}
const savedLangs = (saved || '').split(',').filter(l => ['ja', 'ro', 'en'].includes(l));
setLangs(savedLangs.length ? savedLangs : ['en']);

/* a "← Back" button floats at the bottom of the screen after a jump: one within this page, or a link from the other page
   (a Track link to the albums, a code or Uses link back to the BGM lists), which Back returns to */
const backBtn = document.createElement('button');
backBtn.className = 'btn back'; backBtn.type = 'button'; backBtn.hidden = true;
backBtn.innerHTML = en('← ' + UI.back);
backBtn.onclick = () => history.back();
document.body.appendChild(backBtn);
const pageOf = path => path.replace(/index\.html$/, '');
const tagged = new URLSearchParams(location.search).has('from') && history.length > 1;
const moved = new URLSearchParams(location.search).has('moved');
const fromOther = tagged || !moved && (() => { try { const r = new URL(document.referrer); return r.origin === location.origin && pageOf(r.pathname) !== pageOf(location.pathname); } catch (e) { return false; } })();
if (fromOther && !history.state?.depth) history.replaceState({...history.state, depth: 1}, '');
// tidy the address (a copied link shouldn't carry the tag); some browsers refuse this for files, which is harmless
if (tagged || moved) { try { const u = new URL(location.href); u.searchParams.delete('from'); u.searchParams.delete('moved'); history.replaceState(history.state, '', u.href); } catch (e) {} }
let depth = history.state?.depth || 0;   // jumps since arriving, so Back is only offered when it goes somewhere on the site
const showBack = () => { backBtn.hidden = depth < 1; };
/* a link to the other page: remember the row it was in (an album track, a BGM-list or cue-sheet row, or an episode), and
   whether it was inside an open Uses list, so Back to this page returns to that row */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
  let u; try { u = new URL(a.href, location.href); } catch (err) { return; }
  if (u.origin !== location.origin || pageOf(u.pathname) === pageOf(location.pathname)) return;
  const inPop = a.closest('#uses-pop'), from = inPop && usesPop.owner || a.closest('#pop-dlg') && popDlg.owner || a;   // a link in the uses box (or a heading's lightbox): the row of its button
  // a link in a column heading's box (the CD key): back to the table's first row, with no box reopened
  const head = from.classList.contains('tip-btn') && from.closest('table')?.querySelector('tbody tr[id]');
  const row = head || from.closest('tbody[id^="al-"], tr[id], details.epi, .page-pointer, .theme-note, details[id^="song-"]'), tr = head || from.closest('tr');
  history.replaceState({...history.state, anchor: row?.id, row: row?.tBodies || !row?.rows ? -1 : [...row.rows].indexOf(tr),
    uses: !!inPop && !head, y: scrollY, depth}, '');
}, true);
// set when this page was left by such a link and is now being returned to; a refresh starts fresh instead
const navType = performance.getEntriesByType?.('navigation')[0]?.type;
// the browser's own scroll restore would land on an arbitrary row, since panels reopen closed: Back to a row is handled above
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (navType === 'reload' && history.state?.anchor) history.replaceState({...history.state, anchor: undefined, uses: false}, '');
const backTo = navType === 'back_forward' ? history.state?.anchor : undefined;
// Back to this page from the other one, restored from the browser's back-forward cache: the page is as it was left
// (no reload, so nothing reopens it), so just flash the row the link was in, as a jump does
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  const el = history.state?.anchor && document.getElementById(history.state.anchor); if (!el) return;
  el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800);
});
/* a piece's uses (the Uses column on both pages): its button opens the list in a box under it, which
   closes on a second click, a click elsewhere or Escape. A column heading's ? opens its notes in it too. */
const usesPop = document.createElement('div');
usesPop.id = 'uses-pop'; usesPop.className = 'uses-pop'; usesPop.hidden = true; usesPop.tabIndex = -1;
usesPop.setAttribute('role', 'dialog');
document.body.appendChild(usesPop);
const closeUses = () => {
  if (usesPop.hidden) return;
  usesPop.hidden = true; usesPop.owner?.setAttribute('aria-expanded', 'false'); usesPop.owner = null; usesPop.byHover = false;
};
const openUses = b => {
  closeUses();
  // a column heading's ? (tip-btn): its notes; a Uses button: its list
  const isTip = b.classList.contains('tip-btn');
  usesPop.innerHTML = isTip ? `<div class="pop-tip">${b.nextElementSibling.innerHTML}</div>` : `<ul>${b.closest('td').querySelector('.du-uses').innerHTML}</ul>`;
  usesPop.setAttribute('aria-label', isTip ? b.closest('th').querySelector('.cv:not([hidden])')?.textContent.trim() || 'About this column' : b.textContent.trim());
  usesPop.owner = b; b.setAttribute('aria-expanded', 'true'); usesPop.hidden = false;
  // under the button, its list lined up with the button's text; kept inside the window
  const r = b.getBoundingClientRect(), w = usesPop.offsetWidth;
  const left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8));
  usesPop.style.left = left + scrollX + 'px'; usesPop.style.top = r.bottom + scrollY + 4 + 'px';
};
// a click on a ? whose notes the pointer opened keeps them open
const toggleUses = b => (usesPop.owner !== b ? openUses(b) : usesPop.byHover ? (usesPop.byHover = false) : closeUses());
/* a column heading's ? shows its notes on hover too, after the hover hints' short pause; they go when the pointer
   leaves both the ? and the box (a moment's grace to cross the gap), unless a click kept them open */
if (matchMedia('(hover: hover)').matches) {
  let openTimer = 0, closeTimer = 0;
  document.addEventListener('mouseover', e => {
    const b = e.target.closest('.tip-btn');
    if (b && !b.dataset.pop) {
      clearTimeout(closeTimer);
      if (usesPop.owner !== b) { clearTimeout(openTimer); openTimer = setTimeout(() => { openUses(b); usesPop.byHover = true; }, 200); }
      return;
    }
    clearTimeout(openTimer);
    if (e.target.closest('#uses-pop')) { clearTimeout(closeTimer); return; }
    if (usesPop.byHover) { clearTimeout(closeTimer); closeTimer = setTimeout(() => { if (usesPop.byHover) closeUses(); }, 250); }
  });
}
/* a column heading's larger box (the CD key): a lightbox in the middle of the window, over a dimmed page, like the
   Notes dialog; it closes with its Close button, a click on the dimmed page or Escape */
const popDlg = document.createElement('dialog');
popDlg.id = 'pop-dlg'; popDlg.className = 'notes-dlg pop-dlg'; popDlg.setAttribute('aria-labelledby', 'popDlgH');
document.body.appendChild(popDlg);
const openPopDlg = b => {
  const pop = POP_HTML[b.dataset.pop];
  popDlg.innerHTML = `<div class="dlg-head"><h2 id="popDlgH">${stack(pop.title)}</h2><button class="btn dlg-x" type="button">${en(UI.close)}</button></div>`
    + `<div class="dlg-body">${pop.body()}</div>`;
  popDlg.owner = b; popDlg.showModal();
};
popDlg.addEventListener('click', e => { if (e.target === popDlg || e.target.closest('.dlg-x')) popDlg.close(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !usesPop.hidden) { const b = usesPop.owner; closeUses(); b?.focus(); } });
addEventListener('resize', closeUses);
document.addEventListener('click', e => {
  const b = e.target.closest('.du-toggle, .tip-btn'); if (b) { if (b.dataset.pop) { closeUses(); openPopDlg(b); } else toggleUses(b); return; }
  if (!e.target.closest('#uses-pop')) closeUses();
});
/* back to the row a link left from: its uses list open again if the link was in it */
const reopenUses = el => { const b = history.state?.uses && el?.querySelector('.du-toggle'); if (b) setTimeout(() => openUses(b), 800); };   // after the scroll to the row settles

if (VIEW === 'songs') {
  // back from another page: the song row the link was in (its uses list open again if the link was in it); otherwise the
  // song the address names (#song-moonlight-legend)
  const id = decodeURIComponent(location.hash.slice(1));
  if (backTo && revealSong(backTo)) reopenUses(document.getElementById(backTo));
  else if (id) revealSong(id);
  addEventListener('hashchange', () => revealSong(decodeURIComponent(location.hash.slice(1))));
  showBack();
} else if (VIEW === 'albums') {
  // the box set opens by default; a link to a disc or track (#al-7-22) opens straight to it
  document.getElementById('al-MMB')?.setAttribute('open', '');
  // back from the other page: the track the link was in, with its uses list open again if the link was in it;
  // otherwise a link to a disc or track (#al-7-22) opens straight to it
  const st = history.state || {}, id = decodeURIComponent(location.hash.slice(1));
  if (backTo && revealAlbum(backTo)) reopenUses(document.getElementById(backTo)?.rows[st.row]);
  else if (id) revealAlbum(id);
  // Back/Forward already went to its track: the hashchange that follows (when the address changed) needn't
  let popped = false, lastHash = location.hash;
  addEventListener('hashchange', () => { lastHash = location.hash; if (popped) { popped = false; return; } revealAlbum(decodeURIComponent(location.hash.slice(1))); });
  /* a link to another track on this page (Related, Same as): a jump, as on the BGM-list page, so Back returns to the
     track the link was in. Each jump is a history entry (the address shows #al-...). */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#al-"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const href = a.getAttribute('href'), id = decodeURIComponent(href.slice(1));
    let from = a.closest('#uses-pop') ? usesPop.owner : a;   // a link in the uses box: it started from its button's row
    closeUses();
    history.replaceState({...history.state, anchor: from?.closest('tbody[id^="al-"]')?.id, y: scrollY, depth}, '');
    depth++;
    history.pushState({anchor: id, depth}, '', href); lastHash = location.hash;
    revealAlbum(id); showBack();
  });
  addEventListener('popstate', e => {
    const s = e.state || {};
    depth = s.depth || 0;
    // the track the link was in (or the address's track); failing both, where the page was
    const id = s.anchor || decodeURIComponent(location.hash.slice(1));
    popped = location.hash !== lastHash;
    if (!(id && revealAlbum(id)) && s.y != null) scrollTo(0, s.y);
    showBack();
  });
  showBack();
} else {
/* ---------- links to a row elsewhere on the page (credit codes, Uses, notes) ----------
   A jump opens the row's section, panel and episode, scrolls to it and flashes it. Each jump is a browser history
   entry (the address shows #row-id), so Back returns to the row the link was in, and any row can be linked to. */
function reveal(id, flash = true){
  const p = ROW_PANEL[id]; if (!p || pageOfRow(id) !== VIEW) return false;   // a row on the other page
  openPanel(p.section, p.panel);
  if (p.ep) { const d = document.getElementById(p.ep); if (d) { d.open = true; buildEpisode(d); } }
  const el = document.getElementById(id); if (!el) return false;
  goTo(el, 'center', flash ? 1800 : 0);
  return true;
}
function jump(id, from){
  if (from?.closest('#uses-pop')) from = usesPop.owner;   // a link in the uses box: it started from its button's row
  closeUses();
  // remember where the jump started (the row the link is in, or failing that the scroll position)
  history.replaceState({...history.state, anchor: from?.closest('tr[id], details.epi')?.id, y: scrollY, depth}, '');
  depth++;
  history.pushState({anchor: id, depth}, '', '#' + id);
  reveal(id); showBack();
}
addEventListener('popstate', e => {
  const s = e.state || {};
  depth = s.depth || 0;
  if (!(s.anchor && reveal(s.anchor))) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!(id && reveal(id)) && s.y != null) scrollTo(0, s.y);
  }
  showBack();
});
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-go]'); if (!a || pageOfRow(a.dataset.go) !== VIEW) return;   // a row on another page: its link goes there
  e.preventDefault();
  if (ROW_PANEL[a.dataset.go]) jump(a.dataset.go, a);
});

/* open the first season so the page doesn't start as a wall of closed headings */
document.querySelector('details.sec').open = true;   // the movies page starts at R
/* a link to a row or episode (#r-TV-98-B-19, #cue-M-206, #ep98) opens straight to it */
{ const nid = decodeURIComponent(location.hash.slice(1)); if (nid && document.querySelector(`#notesDlg section[id="${nid}"], #notesDlg #${CSS.escape(nid)}`)) openNotes(nid); }
// back from the albums page: the row the link was in; otherwise the row the address names
{ const id = decodeURIComponent(location.hash.slice(1));
  const ptr = backTo && document.getElementById(backTo);
  if (backTo && ROW_PANEL[backTo]) { reveal(backTo, true); reopenUses(document.getElementById(backTo)); }
  else if (ptr?.matches('.page-pointer, .theme-note')) {   // back from a season's link to another page (or a theme's album track): that line again
    const sec = ptr.closest('details.sec'); sec.open = true; sec.querySelector('.flat')?.build();
    goTo(ptr, 'center', 1800);
  }
  else if (id && ROW_PANEL[id]) { history.replaceState({anchor: id, depth}, ''); reveal(id); }
  else if (/^sec-/.test(id)) { const sec = document.getElementById(id); if (sec) { sec.open = true; goTo(sec, 'start', 0); } } }   // a season (from the other page's pointer)
showBack();
}
})();

/* hover hints: the site's own tooltip for every title attribute, after a short pause instead of the browser's long
   one. While it shows, the element's title waits in data-tip, so the browser's own doesn't appear as well; inside an
   open dialog (the top layer) it goes into the dialog, so it isn't hidden behind it. Not on touch screens. */
if (matchMedia('(hover: hover)').matches) {
  const hint = document.createElement('div');
  hint.className = 'hover-tip'; hint.setAttribute('role', 'tooltip'); hint.hidden = true;
  let owner = null, timer = 0;
  const hide = () => {
    clearTimeout(timer); hint.hidden = true;
    if (owner) { if (owner.dataset.tip !== undefined) { owner.title = owner.dataset.tip; delete owner.dataset.tip; } owner = null; }
  };
  const place = () => {
    const r = owner.getBoundingClientRect(), w = hint.offsetWidth, h = hint.offsetHeight;
    const left = Math.max(6, Math.min(r.left, innerWidth - w - 6));
    const top = r.bottom + 6 + h <= innerHeight ? r.bottom + 6 : r.top - 6 - h;   // below, or above when it would run off the screen
    hint.style.left = left + 'px'; hint.style.top = Math.max(6, top) + 'px';
  };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest?.('[title], [data-tip]');
    if (el === owner) return;
    hide();
    if (!el || !el.getAttribute('title')) return;
    owner = el; el.dataset.tip = el.title; el.removeAttribute('title');
    timer = setTimeout(() => {
      (el.closest('dialog[open]') || document.body).appendChild(hint);
      hint.textContent = el.dataset.tip; hint.hidden = false; place();
    }, 200);
  });
  ['scroll', 'mousedown', 'keydown'].forEach(t => addEventListener(t, hide, true));
  document.addEventListener('mouseleave', hide);
}

/* the content's white panel (.wrap) widens with an open table wider than the page (the page then scrolls sideways
   as a whole), so the background pattern doesn't show beside the table; checked whenever the content changes size */
{
  const app = document.getElementById('app');
  if (app && window.ResizeObserver) {
    const fit = () => {
      app.style.minWidth = '';
      const over = app.scrollWidth > app.clientWidth + 1;   // something sticks out past the panel
      // the panel's width: its content's, with the same room on the right as on the left, and its side bands
      const cs = getComputedStyle(app), px = k => parseFloat(cs[k]) || 0;
      app.style.minWidth = over ? Math.ceil(app.scrollWidth + px('paddingRight') + px('borderLeftWidth') + px('borderRightWidth')) + 'px' : '';
    };
    new ResizeObserver(() => requestAnimationFrame(fit)).observe(app);
    addEventListener('resize', fit); addEventListener('load', fit); document.fonts?.ready.then(fit);
    document.addEventListener('toggle', () => requestAnimationFrame(fit), true);   // a section opened or closed
  }
}
