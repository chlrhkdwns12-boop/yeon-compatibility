/* ============================================================
 * convert.js — lunar-solar.html 음력 ↔ 양력 변환기
 * ------------------------------------------------------------
 * index.html·landing.js 와 같은 만세력 엔진(engine.js)을 그대로 쓴다.
 *   - 음력 → 양력: ManSe.lunarToSolar(연, 월, 일, 윤달)
 *   - 양력 → 음력: ManSe.solarToLunar(연, 월, 일)
 *   - 변환한 날의 만세력 기둥(년·월·일)·띠·일간 오행은 ManSe.pillars()
 * 입력한 날짜는 이 브라우저 안에서만 계산하고 어디에도 보내지 않는다.
 * 궁합으로 넘길 때는 sessionStorage 한 칸(yeon.prefill)만 쓴다(주소에 생년월일 없음).
 * ============================================================ */
(function () {
  'use strict';
  var M = window.ManSe;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var OH_CLASS = { 목: 'oh-mok', 화: 'oh-hwa', 토: 'oh-to', 금: 'oh-geum', 수: 'oh-su' };
  var MIN_Y = 1930, MAX_Y = 2050;

  var state = { mode: 'l2s', last: null };
  // 카드 디자인 — index.html의 궁합 카드와 같은 선택을 기억한다
  var cardStyle = 'cosmic';
  try {
    var savedStyle = localStorage.getItem('yeon.cardStyle');
    if (savedStyle && window.YeonCard && window.YeonCard.styles[savedStyle]) cardStyle = savedStyle;
  } catch (e) { /* 저장소를 막은 브라우저는 기본값으로 */ }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(o) { return o.y + '-' + pad2(o.m) + '-' + pad2(o.d); }
  function weekday(y, m, d) { return WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; }
  function showErr(msg) {
    var e = $('#convErr');
    if (!e) return;
    e.textContent = msg;
    e.classList.add('show');
    // 앞서 나온 결과가 남아 있으면 오해를 준다 — 오류일 때는 결과를 접는다
    var out = $('#convOut');
    if (out) { out.classList.remove('show'); out.innerHTML = ''; }
    state.last = null;
  }
  function clearErr() { var e = $('#convErr'); if (e) e.classList.remove('show'); }

  function bindDateInput(el) {
    if (!el) return;
    el.addEventListener('input', function () {
      var v = el.value.replace(/[^0-9]/g, '').slice(0, 8);
      if (v.length > 6) el.value = v.slice(0, 4) + '-' + v.slice(4, 6) + '-' + v.slice(6);
      else if (v.length > 4) el.value = v.slice(0, 4) + '-' + v.slice(4);
      else el.value = v;
    });
  }
  function parseDate(val) {
    var m = /^(\d{4})[-.\/ ]?(\d{1,2})[-.\/ ]?(\d{1,2})$/.exec(String(val || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    if (y < MIN_Y || y > MAX_Y) return null;
    return [y, mo, d];
  }

  /* 음력 달의 길이(29/30일) — 1일을 양력으로 바꾼 뒤 되돌려 그 달의 길이를 읽는다 */
  function lunarMonthLen(y, m, leap) {
    var first = M.lunarToSolar(y, m, 1, leap);
    if (!first) return null;
    var back = M.solarToLunar(first.y, first.m, first.d);
    return back ? back.monthLen : null;
  }

  /* ---------------- 결과 ---------------- */
  /* 그 음력 해에 윤달이 있는지 — 카드에 "윤달 없음 / 윤6월 있음"으로 적는다 */
  function yearLeapNote(y) {
    var D = window.LUNAR_DATA && window.LUNAR_DATA[y];
    if (!D) return '';
    return D.leap ? ' · 윤' + D.leap + '월 있음' : ' · 윤달 없음';
  }

  function pillarsLine(solar) {
    var p = M.pillars({ name: 'x', y: solar.y, m: solar.m, d: solar.d, hour: null, calendar: 'solar' });
    return {
      year: M.toLabel(p.year) + '(' + M.toHanja(p.year) + ')',
      month: M.toLabel(p.month) + '(' + M.toHanja(p.month) + ')',
      day: M.toLabel(p.day) + '(' + M.toHanja(p.day) + ')',
      animal: p.animal,
      ilgan: p.ilgan,
      ilganOH: p.ilganOH,
      season: M.monthSeason(p.month.branch)
    };
  }

  function render(conv) {
    var out = $('#convOut');
    var pl = pillarsLine(conv.solar);
    // who-card 안의 <b> 는 block 으로 잡혀 줄을 끊으므로, 카드 문구에는 글자만 넣는다
    var lunarText = conv.lunar.y + '년 ' + (conv.lunar.leap ? '윤' : '') + conv.lunar.m + '월 '
      + conv.lunar.d + '일';
    var solarText = conv.solar.y + '년 ' + conv.solar.m + '월 ' + conv.solar.d + '일 (' + weekday(conv.solar.y, conv.solar.m, conv.solar.d) + ')';
    var big = state.mode === 'l2s' ? solarText : '음력 ' + lunarText;

    out.innerHTML =
      '<div class="top"><div><p class="grade">' + big + '</p>'
      + '<p class="who">' + (state.mode === 'l2s' ? '음력 ' + lunarText + '에서 바꾼 양력 날짜' : '양력 ' + iso(conv.solar) + '에 해당하는 음력 날짜') + '</p></div></div>'
      + '<div class="duo">'
      + '<div class="who-card"><b>양력</b><div class="il">' + esc(solarText) + '<br>' + esc(iso(conv.solar)) + '</div>'
      + '<div class="oh">' + esc(pl.year) + '년 · ' + esc(pl.month) + '월</div></div>'
      + '<div class="who-card"><b>음력</b><div class="il">' + esc(lunarText) + (conv.lunar.leap ? ' · 윤달' : '')
      + ' · 그 달은 ' + conv.lunar.monthLen + '일까지</div>'
      + '<div class="oh">' + esc('음력 ' + conv.lunar.y + '년' + yearLeapNote(conv.lunar.y)) + '</div></div>'
      + '</div>'
      + '<div class="facs">'
      + '<div class="fac"><span><b>년주</b> ' + esc(pl.year) + '</span><span class="pt">' + esc(pl.animal) + '띠</span></div>'
      + '<div class="fac"><span><b>월주</b> ' + esc(pl.month) + '</span><span class="pt">' + esc(pl.season) + '</span></div>'
      + '<div class="fac"><span><b>일주</b> ' + esc(pl.day) + '</span><span class="pt">일간 ' + esc(pl.ilgan) + ' · ' + esc(pl.ilganOH) + '</span></div>'
      + '</div>'
      + '<p class="next-note" style="margin:0 0 10px">해는 입춘, 달은 12절로 가릅니다. 태어난 시간을 넣으면 월·시가 더 정확해집니다.</p>'
      + '<div class="next">'
      + '<a class="btn primary" href="index.html#fateForm" data-go="1">이 생일로 궁합 보기 <span aria-hidden="true">→</span></a>'
      + '<button class="btn ghost" type="button" id="convShare">공유 문구 복사</button>'
      + '</div>'
      + '<p class="next-note">여기까지는 <b>무료</b> 변환입니다. 이 생일로 두 사람 궁합을 보면 <b>첫 장은 무료</b>, 전체 8장은 A4 10면 PDF <b>5,000원</b>입니다.'
      + '<span>공유 문구에는 날짜와 링크만 담기고, 이름은 담기지 않습니다.</span></p>'
      + '<div class="conv-card">'
      + '<p class="conv-card-cap"><b>변환 결과 카드</b> — 저장해 두거나, 보내면 받은 사람도 같은 날짜 변환을 바로 봅니다.</p>'
      + '<div class="card-styles" id="convCardStyles" role="group" aria-label="카드 디자인">'
      + ['cosmic:우주빛', 'hanji:한지', 'ink:먹빛'].map(function (p) {
        var v = p.split(':');
        return '<button type="button" class="card-style" data-style="' + v[0] + '" aria-pressed="'
          + (cardStyle === v[0]) + '">' + v[1] + '</button>';
      }).join('')
      + '</div>'
      + '<div class="share-canvas-wrap conv-canvas-wrap"><canvas id="convCanvas" width="1080" height="1350" aria-label="음력·양력 변환 결과 카드"></canvas></div>'
      + '<div class="share-actions" style="margin-top:10px">'
      + '<button class="btn ghost sm" id="convSave" type="button">이미지로 저장</button>'
      + '<button class="btn ghost sm" id="convImgShare" type="button">카톡으로 보내기</button>'
      + '</div>'
      + '</div>';
    out.classList.add('show');

    state.last = {
      kind: 'convert',
      text: '음력 ' + conv.lunar.y + '년 ' + (conv.lunar.leap ? '윤' : '')
        + conv.lunar.m + '월 ' + conv.lunar.d + '일 = 양력 ' + iso(conv.solar)
        + ' (' + weekday(conv.solar.y, conv.solar.m, conv.solar.d) + ') · ' + pl.animal + '띠'
        + '\n연(緣) 음력·양력 변환기 — 링크를 누르면 같은 날짜 변환이 바로 열립니다.'
    };
    state.conv = conv;
    state.pl = pl;
    drawCard();
    wire();
  }

  /* ---------------- 변환 결과 카드 ---------------- */
  function cardData() {
    var conv = state.conv, pl = state.pl;
    if (!conv || !pl) return null;
    var wd = weekday(conv.solar.y, conv.solar.m, conv.solar.d);
    var lunarText = conv.lunar.y + '년 ' + (conv.lunar.leap ? '윤' : '') + conv.lunar.m + '월 ' + conv.lunar.d + '일';
    var solarText = conv.solar.y + '년 ' + conv.solar.m + '월 ' + conv.solar.d + '일 (' + wd + ')';
    var monthLen = conv.lunar.monthLen ? '그 달은 ' + conv.lunar.monthLen + '일까지' : '';
    var leapNote = yearLeapNote(conv.lunar.y).replace(/^ · /, '');
    var d = {
      style: cardStyle,
      seed: conv.solar.y * 10000 + conv.solar.m * 100 + conv.solar.d,
      rows: [
        { k: '년주', v: pl.year, note: pl.animal + '띠' },
        { k: '월주', v: pl.month, note: pl.season },
        { k: '일주', v: pl.day, note: '일간 ' + pl.ilgan + ' · ' + pl.ilganOH }
      ],
      foot: '연(緣) · 음력·양력 변환기',
      foot2: '무료 · 가입 없음 · 브라우저에서만 계산'
    };
    d.lunarNote = [monthLen, leapNote].filter(Boolean).join(' · ');
    if (state.mode === 'l2s') {
      d.label = '음력 → 양력 변환';
      d.title = conv.solar.y + '년 ' + conv.solar.m + '월 ' + conv.solar.d + '일';
      d.titleSub = wd + '요일 · 양력 ' + conv.solar.y + '년';
      d.source = '음력 ' + lunarText;
    } else {
      d.label = '양력 → 음력 변환';
      d.title = lunarText;
      d.titleSub = '음력 ' + conv.lunar.y + '년';
      d.source = '양력 ' + solarText;
    }
    return d;
  }

  function drawCard() {
    var cv = $('#convCanvas');
    var data = cardData();
    if (!cv || !data || !window.YeonCard) return;
    window.YeonCard.drawConvert(cv, data);
    var box = $('#convCardStyles');
    if (box) {
      $$('.card-style', box).forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-style') === cardStyle));
      });
    }
  }

  function saveCard() {
    var cv = $('#convCanvas');
    if (!cv || !state.conv) return;
    try {
      var a = document.createElement('a');
      a.download = '연_음력양력_' + iso(state.conv.solar) + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      toast('카드 이미지를 저장했습니다');
    } catch (e) {
      toast('이미지 저장을 지원하지 않는 브라우저입니다. 화면을 길게 눌러 저장해 주세요.');
    }
  }

  function shareCardImage() {
    var cv = $('#convCanvas');
    if (!cv || !state.conv) return;
    var doShare = function (blob) {
      if (blob && navigator.canShare) {
        var file;
        try { file = new File([blob], 'yeon-lunar-solar.png', { type: 'image/png' }); } catch (e) { file = null; }
        if (file && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], text: state.last ? state.last.text + '\n' + deepURL() : '' }).catch(function () {});
          return;
        }
      }
      saveCard();
    };
    if (cv.toBlob) cv.toBlob(doShare, 'image/png');
    else saveCard();
  }

  /* ---------------- 공유받은 사람 모드 ----------------
   * 링크로 들어온 사람은 "음력→양력이 뭐지" 하는 소개가 아니라 방금 보낸 그 변환을 보러 온 사람이다.
   * 그래서 ?date= 가 있으면 소개(히어로)를 접고, 결과가 첫 화면에 들어오게 위쪽을 줄인다.
   * body.recv 로만 동작하므로 그냥 들어온 방문자 화면은 그대로다.
   */
  function recvLabel() {
    var c = state.conv;
    if (!c) return '';
    return state.mode === 'l2s'
      ? '음력 ' + c.lunar.y + '년 ' + (c.lunar.leap ? '윤' : '') + c.lunar.m + '월 ' + c.lunar.d + '일'
      : '양력 ' + iso(c.solar);
  }

  function showRecv() {
    document.body.classList.add('recv');
    if ($('#recvBar')) return;
    var anchor = $('.land .crumb') || $('.land .wrap');
    if (!anchor || !anchor.parentNode) return;
    var bar = document.createElement('div');
    bar.className = 'recv-bar';
    bar.id = 'recvBar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<span class="recv-tag">공유받은 변환</span>'
      + '<span class="recv-what"><b>' + esc(recvLabel()) + '</b>의 결과를 먼저 보여 드립니다</span>'
      + '<button type="button" class="recv-own" id="recvOwn">내 생일로 바꾸기 ↓</button>';
    anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    var own = $('#recvOwn');
    if (own) own.addEventListener('click', function () {
      var el = $('#convDate');
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }, 260);
    });
  }

  /* 다른 날짜로 직접 바꾸기 시작하면 "보내 주신 결과" 안내는 더 이상 맞지 않는다 */
  function hideRecvBar() {
    var bar = $('#recvBar');
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
  }

  /* ---------------- 변환 ---------------- */
  function run(scroll) {
    clearErr();
    var el = $('#convDate');
    var date = parseDate(el ? el.value : '');
    if (!date) {
      showErr('날짜를 1990-05-05 형식으로 넣어 주세요. 음력·양력 모두 ' + MIN_Y + '~' + MAX_Y + '년을 계산합니다.');
      return;
    }
    var y = date[0], m = date[1], d = date[2];

    if (state.mode === 'l2s') {
      var leap = !!($('#convLeap') && $('#convLeap').checked);
      var D = window.LUNAR_DATA && window.LUNAR_DATA[y];
      if (!D) {
        showErr('음력 ' + y + '년은 표에 없습니다. 음력은 ' + MIN_Y + '~' + MAX_Y + '년까지 계산합니다.');
        return;
      }
      if (leap && D.leap !== m) {
        showErr(y + '년에는 윤' + m + '월이 없습니다. ' + (D.leap ? '이 해의 윤달은 윤' + D.leap + '월입니다.' : '이 해에는 윤달이 없습니다.'));
        return;
      }
      var len = lunarMonthLen(y, m, leap);
      if (len && d > len) {
        showErr('음력 ' + y + '년 ' + (leap ? '윤' : '') + m + '월은 ' + len + '일까지입니다. 30일이 없는 달이 있습니다.');
        return;
      }
      var solar = M.lunarToSolar(y, m, d, leap);
      if (!solar) {
        showErr('음력 ' + y + '-' + m + '-' + d + '을 양력으로 바꿀 수 없습니다. 날짜를 확인해 주세요.');
        return;
      }
      var back = M.solarToLunar(solar.y, solar.m, solar.d);
      render({ solar: solar, lunar: back || { y: y, m: m, d: d, leap: leap, monthLen: len || 0 } });
    } else {
      if (y === MIN_Y && (m < 1 || (m === 1 && d < 30))) {
        showErr('양력 ' + MIN_Y + '년 1월 30일 이전은 음력 표(' + MIN_Y + '년 설날부터)에 없습니다.');
        return;
      }
      var lunar = M.solarToLunar(y, m, d);
      if (!lunar) {
        showErr('양력 ' + y + '-' + m + '-' + d + '을 음력으로 바꿀 수 없습니다. 날짜를 확인해 주세요.');
        return;
      }
      render({ solar: { y: y, m: m, d: d }, lunar: lunar });
    }
    if (scroll) {
      var out = $('#convOut');
      if (out) setTimeout(function () { out.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
    }
  }

  /* ---------------- 공유·이동 ---------------- */
  /* 링크를 받은 사람이 같은 날짜·같은 방향의 변환 결과를 바로 보게 한다(?date=&mode=&leap=) */
  function deepURL() {
    var el = $('#convDate');
    var date = parseDate(el ? el.value : '');
    var q = new URLSearchParams();
    if (date) {
      q.set('date', iso({ y: date[0], m: date[1], d: date[2] }));
      q.set('mode', state.mode);
      if (state.mode === 'l2s' && $('#convLeap') && $('#convLeap').checked) q.set('leap', '1');
    }
    q.set('utm_source', 'share');
    q.set('utm_medium', 'msg');
    return location.origin + location.pathname + '?' + q.toString();
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast('공유 문구를 복사했습니다 — 카카오톡이나 문자에 붙여넣으세요'); },
        function () { fallbackCopy(t); });
    } else fallbackCopy(t);
  }
  function fallbackCopy(t) {
    var ta = document.createElement('textarea');
    ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('공유 문구를 복사했습니다 — 카카오톡이나 문자에 붙여넣으세요'); }
    catch (e) { toast('복사할 수 없습니다. 주소를 직접 복사해 주세요.'); }
    ta.remove();
  }
  function toast(msg) {
    var d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:rgba(20,16,36,.96);border:1px solid rgba(232,200,146,.4);color:#F3EEE7;padding:11px 18px;border-radius:12px;font-size:13px;z-index:99;max-width:86vw;text-align:center';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 2400);
  }
  /* 입력한 날짜를 궁합 입력으로 넘긴다 — 음력·윤달 체크도 그대로 */
  function prefill() {
    var el = $('#convDate');
    var date = parseDate(el ? el.value : '');
    if (!date) return;
    var lunar = state.mode === 'l2s';
    var data = {
      a: { name: '', y: date[0], m: date[1], d: date[2], hour: null, minute: 0,
           calendar: lunar ? 'lunar' : 'solar', leap: lunar && !!($('#convLeap') && $('#convLeap').checked) },
      rel: '연인'
    };
    try { sessionStorage.setItem('yeon.prefill', JSON.stringify(data)); } catch (e) { /* 저장소를 막은 브라우저 */ }
  }
  function wire() {
    var sh = $('#convShare');
    if (sh) sh.addEventListener('click', function () {
      if (state.last) copyText(state.last.text + '\n' + deepURL());
    });
    var sv = $('#convSave');
    if (sv) sv.addEventListener('click', saveCard);
    var si = $('#convImgShare');
    if (si) si.addEventListener('click', shareCardImage);
    var box = $('#convCardStyles');
    if (box) {
      $$('.card-style', box).forEach(function (b) {
        b.addEventListener('click', function () {
          cardStyle = b.getAttribute('data-style');
          try { localStorage.setItem('yeon.cardStyle', cardStyle); } catch (e) { /* 저장소를 막은 브라우저 */ }
          drawCard();
        });
      });
    }
    $$('[data-go]').forEach(function (a) {
      if (a.getAttribute('data-wired') === '1') return;
      a.setAttribute('data-wired', '1');
      a.addEventListener('click', prefill);
    });
  }

  /* ---------------- 모드 전환 ---------------- */
  function setMode(mode) {
    state.mode = mode === 's2l' ? 's2l' : 'l2s';
    $$('#convMode .rel').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === state.mode));
    });
    var wrap = $('#convLeapWrap');
    if (wrap) wrap.style.display = state.mode === 'l2s' ? 'flex' : 'none';
    var lb = $('#convBtnLabel');
    if (lb) lb.textContent = state.mode === 'l2s' ? '양력으로 바꾸기' : '음력으로 바꾸기';
    var ph = $('#convDate');
    if (ph) ph.placeholder = state.mode === 'l2s' ? '음력 생일 예: 1990-05-05' : '양력 생일 예: 1990-05-28';
    clearErr();
  }

  function boot() {
    setMode('l2s');
    bindDateInput($('#convDate'));
    $$('#convMode .rel').forEach(function (b) {
      b.addEventListener('click', function () {
        setMode(b.getAttribute('data-mode'));
        if ($('#convDate') && $('#convDate').value) run(false);
      });
    });
    var btn = $('#convBtn');
    if (btn) btn.addEventListener('click', function () { hideRecvBar(); run(true); });
    var f = $('#convForm');
    if (f) f.addEventListener('submit', function (e) { e.preventDefault(); hideRecvBar(); run(true); });
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('date')) {
        setMode(q.get('mode') === 's2l' ? 's2l' : 'l2s');
        $('#convDate').value = q.get('date');
        var leapBox = $('#convLeap');
        if (leapBox) leapBox.checked = q.get('leap') === '1';
        run(false);
        // 변환이 실제로 됐을 때만 — 잘못된 날짜로 링크가 왔으면 소개 화면을 그대로 두고 오류를 보여 준다
        if (state.last) showRecv();
      }
    } catch (e) { /* 구형 브라우저 */ }
    wire();
    window.__CONV__ = {
      ready: true, run: run, state: state,
      card: { draw: drawCard, data: cardData, style: function () { return cardStyle; } },
      deepURL: deepURL,
      recv: { active: function () { return document.body.classList.contains('recv'); } }
    };
  }

  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
