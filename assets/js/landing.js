/* ============================================================
 * landing.js — 주제별 유입 페이지(gunghap-*.html, saju-ilju.html) 계산기
 * ------------------------------------------------------------
 * index.html 과 같은 만세력 엔진·결과지 원고를 그대로 쓴다(별도 계산 없음).
 *   - 같은 입력 → 같은 점수·같은 문장 (engine.js / report.js 재사용)
 *   - 입력값은 이 브라우저 안에서만 계산하고 어디에도 보내지 않는다.
 *   - 결과를 index.html 로 넘길 때는 sessionStorage 한 칸만 쓴다(주소에 생년월일 없음).
 * 설정은 각 페이지가 window.LANDING 으로 넘긴다.
 *   {mode:'pair'|'single', rel:'연인', rels:[{key,base,label}], show:['ddi']}
 * ============================================================ */
(function () {
  'use strict';
  var M = window.ManSe, C = window.CONTENT, R = window.Report;
  var L = window.LANDING || { mode: 'pair', rel: '연인' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var OH_CLASS = { 목: 'oh-mok', 화: 'oh-hwa', 토: 'oh-to', 금: 'oh-geum', 수: 'oh-su' };

  var state = { rel: L.rel || '연인', rels: L.rels || null, last: null };

  // 생년월일은 1930년부터 올해까지(해가 바뀌면 자동으로 늘어난다)
  var MAX_YEAR = new Date().getFullYear();

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function relLabel(key) {
    if (L.rels) {
      var hit = L.rels.filter(function (r) { return r.key === key; })[0];
      if (hit) return hit.label;
    }
    return (C.relation && C.relation[key] && C.relation[key].label) || key;
  }
  function baseRel(key) {
    if (L.rels) {
      var hit = L.rels.filter(function (r) { return r.key === key; })[0];
      if (hit && hit.base) return hit.base;
    }
    return key;
  }

  /* ---------------- 날짜 입력 ---------------- */
  function bindDateInput(el) {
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
    if (y < 1930 || y > MAX_YEAR) return null;
    return [y, mo, d];
  }
  function readPerson(p) {
    var nameEl = $('#l' + p + 'Name'), dateEl = $('#l' + p + 'Date');
    var lunarEl = $('#l' + p + 'Lunar'), leapEl = $('#l' + p + 'Leap');
    var val = dateEl ? dateEl.value : '';
    if (!val) return null;
    var date = parseDate(val);
    if (!date) return { bad: true, name: nameEl ? nameEl.value.trim() : '' };
    var lunar = !!(lunarEl && lunarEl.checked);
    return {
      name: (nameEl ? nameEl.value.trim() : ''),
      y: date[0], m: date[1], d: date[2], hour: null, minute: 0,
      calendar: lunar ? 'lunar' : 'solar',
      leap: !!(leapEl && leapEl.checked) && lunar,
      gender: null
    };
  }
  function showErr(msg) {
    var e = $('#landErr');
    if (!e) return;
    e.textContent = msg;
    e.classList.add('show');
  }
  function clearErr() { var e = $('#landErr'); if (e) e.classList.remove('show'); }

  /* ---------------- 관계 칩 ---------------- */
  function renderRels() {
    var box = $('#landRels');
    if (!box || !L.rels || L.rels.length < 2) { if (box) box.style.display = 'none'; return; }
    box.innerHTML = L.rels.map(function (r) {
      return '<button type="button" class="rel" data-rel="' + esc(r.key) + '" aria-pressed="' + (r.key === state.rel) + '">' + esc(r.label) + '</button>';
    }).join('');
    $$('.rel', box).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.rel', box).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        state.rel = b.getAttribute('data-rel');
        if (state.last) run(false);
      });
    });
  }

  /* ---------------- 결과: 두 사람 ---------------- */
  function ddiPair(A, B) {
    var r = M.branchRelation(A.year.branch, B.year.branch);
    var map = { yukhap: '육합', samhap: '삼합', chung: '충', wonjin: '원진', hyeong: '형', hae: '해', same: '같은 띠', none: '무난한 사이' };
    return { label: map[r.type] || r.label, points: r.points, a: A.animal, b: B.animal };
  }

  function renderPair(A, B, compat, report) {
    var out = $('#landOut');
    var aName = A.displayName, bName = B.displayName;
    var label = relLabel(state.rel);
    var ddi = ddiPair(A, B);
    var facs = compat.factors.slice().sort(function (x, y) { return Math.abs(y.points) - Math.abs(x.points); }).slice(0, 4);
    var showDdi = (L.show || []).indexOf('ddi') >= 0;

    out.innerHTML =
      '<div class="top"><div class="score">' + compat.score + '<small>of 100</small></div>'
      + '<div><p class="grade">' + esc(compat.grade) + '</p>'
      + '<p class="who">' + esc(label) + ' · ' + esc(aName) + ' · ' + esc(bName) + '</p></div></div>'
      + '<p class="sum">' + esc(report.summary) + '</p>'
      + '<div class="kw">' + report.keywords.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div>'
      + (showDdi ? '<div class="ddi"><div class="a">' + esc(ddi.a) + '</div>'
        + '<div class="t"><b>' + esc(ddi.a) + '띠 ↔ ' + esc(ddi.b) + '띠</b>' + esc(ddi.label)
        + (ddi.points ? ' (' + (ddi.points > 0 ? '+' : '') + ddi.points + ')' : '') + '</div>'
        + '<div class="a">' + esc(ddi.b) + '</div></div>' : '')
      + '<div class="duo">'
      + [A, B].map(function (p) {
        return '<div class="who-card"><b>' + esc(p.displayName) + '</b>'
          + '<div class="il">' + esc(M.toLabel(p.year)) + '년 ' + esc(M.toLabel(p.month)) + '월 ' + esc(M.toLabel(p.day)) + '일<br>'
          + esc(p.animal) + '띠 · ' + esc(p.solar.y) + '.' + pad2(p.solar.m) + '.' + pad2(p.solar.d) + '</div>'
          + '<div class="oh">일간 ' + esc(p.ilgan) + ' · ' + esc(p.ilganOH) + ' 기운</div></div>';
      }).join('')
      + '</div>'
      + '<div class="facs">' + facs.map(function (f) {
        return '<div class="fac"><span><b>' + esc(f.label) + '</b> ' + esc(f.detail) + '</span>'
          + '<span class="pt ' + (f.points > 0 ? 'plus' : f.points < 0 ? 'minus' : '') + '">' + (f.points > 0 ? '+' : '') + f.points + '</span></div>';
      }).join('') + '</div>'
      + '<div class="next">'
      + '<a class="btn primary" href="index.html?rel=' + encodeURIComponent(state.rel) + '#fateForm" data-go="1">이 결과로 8장 결과지 보기 <span aria-hidden="true">→</span></a>'
      + '<button class="btn ghost" type="button" id="landShare">공유 문구 복사</button>'
      + '</div>'
      + '<p class="next-note">지금 보이는 결과가 <b>첫 장(무료)</b>입니다. 2~8장(기질·끌리는 이유·부딪히는 지점·2027년 흐름·약속)은 이어서 볼 수 있고, 전체는 A4 10면 PDF <b>5,000원</b>입니다.'
      + '<span>공유 문구에는 점수와 링크만 담기고, 생년월일은 담기지 않습니다.</span></p>';
    out.classList.add('show');
    state.last = {
      kind: 'pair',
      text: aName + '·' + bName + ' ' + label + ' ' + compat.score + '점 · ' + compat.grade
        + '\n연(緣)에서 만세력으로 계산해 봤어. 너도 해볼래?'
    };
    wireResult();
  }

  /* ---------------- 결과: 한 사람(일주·오행) ---------------- */
  var TODAY_LINE = {
    same: '오늘은 내 기운과 같은 결이 겹치는 날입니다. 잘하는 일이 두 배로 되지만 고집도 두 배가 됩니다.',
    saeng: '오늘의 기운이 내 기운을 살려 주는 날입니다. 미뤄 둔 연락·약속을 꺼내기 좋습니다.',
    saengOut: '오늘은 내 기운이 밖으로 나가는 날입니다. 남을 돕기 좋지만 다 쓰고 나면 비기니 한 번은 사양하세요.',
    geukIn: '오늘은 내가 무언가를 정리하기 좋은 날입니다. 미뤄 둔 서류·청소·정산에 손을 대 보세요.',
    geuk: '오늘의 기운이 내 기운을 누르는 날입니다. 큰 결정은 하루 미루고 몸을 먼저 쉬게 하세요.'
  };

  function todayLine(me) {
    var t = M.todayPillar(new Date());
    var order = ['목', '화', '토', '금', '수'];
    var mi = order.indexOf(me.ilganOH), ti = order.indexOf(t.stemOH), key;
    if (mi === ti) key = 'same';
    else if (order[(mi + 1) % 5] === t.stemOH) key = 'saengOut';
    else if (order[(ti + 1) % 5] === me.ilganOH) key = 'saeng';
    else if (order[(mi + 2) % 5] === t.stemOH) key = 'geukIn';
    else key = 'geuk';
    return { today: t, text: TODAY_LINE[key] };
  }

  function renderSingle(P) {
    var out = $('#landOut');
    var stem = C.stem[P.ilgan] || {};
    var total = 0;
    ['목', '화', '토', '금', '수'].forEach(function (o) { total += P.ohCount[o] || 0; });
    var tl = todayLine(P);
    var iljuNo = (function () {
      for (var i = 0; i < 60; i++) if (i % 10 === P.day.stem && i % 12 === P.day.branch) return i + 1;
      return 0;
    })();

    out.innerHTML =
      '<div class="top"><div class="ilju"><b class="' + OH_CLASS[P.ilganOH] + '">' + esc(M.toHanja(P.day)) + '</b>'
      + '<span>' + esc(M.toLabel(P.day)) + ' 일주</span></div>'
      + '<div><p class="grade">' + esc(stem.nature || '') + ' · ' + esc(P.ilganOH) + '</p>'
      + '<p class="who">' + esc(P.displayName) + ' · ' + esc(P.animal) + '띠 · 60갑자 ' + iljuNo + '번째</p></div></div>'
      + '<p class="sum">' + esc(stem.one || '') + '</p>'
      + '<div class="duo"><div class="who-card"><b>사주 네 기둥</b>'
      + '<div class="il">' + esc(M.toLabel(P.year)) + '년 · ' + esc(M.toLabel(P.month)) + '월 · ' + esc(M.toLabel(P.day)) + '일'
      + (P.hour ? ' · ' + esc(M.toLabel(P.hour)) + '시' : ' · 시주 미입력') + '<br>'
      + '양력 ' + P.solar.y + '.' + pad2(P.solar.m) + '.' + pad2(P.solar.d)
      + (P.calendarNote && P.calendarNote.indexOf('음력') === 0 ? ' · ' + esc(P.calendarNote) : '') + '</div></div>'
      + '<div class="who-card"><b>신강·신약</b><div class="il">' + esc(P.strength.grade) + ' (' + P.strength.score + ')<br>'
      + '일간 ' + esc(P.ilgan) + '(' + esc(P.ilganOH) + ') 기준</div></div></div>'
      + '<div class="bars">' + ['목', '화', '토', '금', '수'].map(function (o) {
        var n = P.ohCount[o] || 0;
        return '<div class="bar-row"><div class="bt"><span>' + o + '</span><span>' + n + ' / ' + total + '</span></div>'
          + '<div class="bar">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
            return '<i class="' + (i < Math.round(n / Math.max(1, total) * 8) ? 'on' : '') + '"></i>';
          }).join('') + '</div></div>';
      }).join('') + '</div>'
      + '<div class="facs"><div class="fac"><span><b>십신</b> 일간 기준 · 년·월·일·시 순서</span><span></span></div>' + P.tenGods.map(function (g) {
        return '<div class="fac"><span><b>' + esc(g.kind) + '주</b> 천간 ' + esc(g.stem) + ' · 지지 ' + esc(g.branch) + '</span></div>';
      }).join('') + '</div>'
      + '<div class="land-note" style="margin:0 0 12px"><b>오늘(' + esc(tl.today.label) + '일)</b> ' + esc(tl.text) + '</div>'
      + '<div class="next">'
      + '<a class="btn primary" href="index.html#fateForm" data-go="1">이 생일로 궁합 보기 <span aria-hidden="true">→</span></a>'
      + '<button class="btn ghost" type="button" id="landShare">공유 문구 복사</button>'
      + '</div>'
      + '<p class="next-note">여기까지는 <b>무료</b> 계산입니다. 이 생일로 두 사람 궁합을 보면 <b>첫 장은 무료</b>, 전체 8장은 A4 10면 PDF <b>5,000원</b>입니다.'
      + '<span>공유 문구에는 일주와 링크만 담기고, 생년월일은 담기지 않습니다.</span></p>';
    out.classList.add('show');
    state.last = {
      kind: 'single',
      text: P.displayName + '의 일주는 ' + M.toLabel(P.day) + '(' + M.toHanja(P.day) + ') · ' + P.animal + '띠'
        + '\n연(緣)에서 만세력으로 뽑아 봤어. 너도 해볼래?'
    };
    wireResult();
  }

  /* ---------------- 결과: 한 사람 × 2027 정미년 (신년운세) ----------------
   * sinyeon-2027.html — 내 띠(년지)와 정미년(미)의 관계 · 삼재 여부 · 일간 오행 한 줄.
   * 값은 모두 엔진(engine.js branchRelation · pillars)이 낸 것을 그대로 쓴다.
   */
  var SINYEON = {
    year: 2027, branch: 7,   // 정미년의 지지 = 미(未)
    REL_LINE: {
      yukhap: '정미년과 육합입니다. 열두 띠 중 가장 가까이 붙는 자리라, 사람과 일이 가까이에서 들어옵니다.',
      samhap: '해·묘·미 삼합의 한 자리입니다. 같은 방향을 보고 힘을 보태는 해라, 함께하는 일이 풀립니다.',
      same: '내 띠가 돌아오는 본명년입니다. 닮아서 편하고, 닮아서 부딪히니 속도를 한 번씩 늦추세요.',
      hyeong: '축·술·미 삼형의 한 자리입니다. 예민한 곳을 서로 건드리기 쉬워, 말이 오가기 전에 한 번 쉬어 가세요.',
      wonjin: '가까운데 설명이 안 되는 서운함이 남는 자리입니다. 말의 온도만 조절해도 달라집니다.',
      chung: '정면으로 마주 보는 자리입니다. 다름이 크고, 그만큼 배울 것도 큰 해입니다.',
      hae: '서로의 자리를 건드리기 쉬운 자리입니다. 먼저 물어보고 움직이면 한결 편합니다.',
      none: '직접 얽히는 자리가 없는 담담한 해입니다. 무엇을 할지는 내가 정합니다.'
    },
    REL_SHORT: {
      yukhap: '가까운 사람과 일이 함께 들어옵니다',
      samhap: '같은 방향으로 힘을 보태는 해입니다',
      same: '닮아서 편하고, 닮아서 부딪힙니다',
      hyeong: '예민한 곳은 한 번 쉬어 가세요',
      wonjin: '말의 온도만 조절해도 달라집니다',
      chung: '다름이 크고, 배울 것도 큽니다',
      hae: '서로의 자리를 먼저 물어보세요',
      none: '무엇을 할지는 내가 정하는 해입니다'
    },
    // 삼합 묶음별 삼재 — 2027 정미년은 해묘미(돼지·토끼·양)의 날삼재
    SAMJAE: [
      { b: [11, 3, 7], tag: '날삼재', span: '2025~2027' },
      { b: [2, 6, 10], next: '2028년' },
      { b: [5, 9, 1], next: '2031년' },
      { b: [8, 0, 4], next: '2034년' }
    ],
    OH_LINE: {
      '목': '내가 먼저 표현하고 챙기는 해입니다. 다 내어주고 나서 비지 않게, 받는 연습을 함께 하세요.',
      '화': '들떠 있던 감정이 가라앉고 관계가 제자리를 잡는 해입니다. 잠잠함을 무관심으로 오해하지 마세요.',
      '토': '쌓아 온 것이 결실로 바뀌고 기반이 단단해지는 해입니다. 굳은 자리가 고집이 되지 않게 한 번씩 새로 물으세요.',
      '금': '흔들리던 것이 단단해지고 두 사람 사이의 규칙이 정해지는 해입니다. 벌보다 약속을 먼저 두세요.',
      '수': '하고 싶은 일이 더디게 풀려 답답함이 쌓이는 해입니다. 막힌 곳은 혼자 뚫지 말고 말로 물길을 내세요.'
    },
    OH_SHORT: { '목': '먼저 내어주는 해', '화': '감정이 가라앉는 해', '토': '쌓은 것이 결실이 되는 해', '금': '규칙이 정해지는 해', '수': '물길을 내는 해' }
  };

  function sinyeonInfo(P) {
    var rel = M.branchRelation(SINYEON.branch, P.year.branch);
    var relLabel = rel.points === 0 ? '관계 없음'
      : rel.label + ' ' + (rel.points > 0 ? '+' : '−') + Math.abs(rel.points);
    var grp = null;
    SINYEON.SAMJAE.forEach(function (g) { if (!grp && g.b.indexOf(P.year.branch) >= 0) grp = g; });
    var samjae = !!(grp && grp.tag);
    var samjaeShort = samjae ? grp.tag : '아님';
    var samjaeNote = samjae ? grp.span : ('다음 ' + ((grp && grp.next) || ''));
    return {
      rel: rel, relLabel: relLabel,
      relLine: SINYEON.REL_LINE[rel.type] || SINYEON.REL_LINE.none,
      relShort: SINYEON.REL_SHORT[rel.type] || SINYEON.REL_SHORT.none,
      samjae: samjae, samjaeShort: samjaeShort, samjaeNote: samjaeNote,
      grp: grp, benmyeong: P.year.branch === 7,
      oh: P.ilganOH,
      ohLine: SINYEON.OH_LINE[P.ilganOH] || '',
      ohShort: SINYEON.OH_SHORT[P.ilganOH] || ''
    };
  }

  function renderSinyeon(P) {
    var out = $('#landOut');
    var I = sinyeonInfo(P);
    var yBranchH = M.BRANCH_H[SINYEON.branch] || '未';
    var bH = M.BRANCH_H[P.year.branch] || '';
    var who = esc(P.displayName);

    out.innerHTML =
      '<div class="top"><div class="ilju"><b>' + yBranchH + '</b><span>정미년</span></div>'
      + '<div><p class="grade">' + esc(P.animal) + '띠 · 정미년과 ' + esc(I.relLabel) + '</p>'
      + '<p class="who">' + who + ' · ' + P.solar.y + '년생 · 일간 ' + esc(P.ilgan) + '(' + esc(P.ilganOH) + ')'
      + (I.benmyeong ? ' · 본명년' : '') + '</p></div></div>'
      + '<p class="sum">' + esc(I.relLine) + '</p>'
      + '<div class="duo">'
      + '<div class="who-card"><b>2027년 삼재</b><div class="il">'
      + (I.samjae ? esc(I.samjaeShort) + ' · ' + esc(I.samjaeNote) + ' 마지막 해' : '아닙니다 · ' + esc(I.samjaeNote) + '부터')
      + '</div></div>'
      + '<div class="who-card"><b>내 띠</b><div class="il">' + esc(P.animal) + ' (' + bH + ')<br>태어난 달 '
      + esc(M.BRANCH[P.month.branch]) + '월 · 일주 ' + esc(M.toLabel(P.day)) + '</div></div>'
      + '</div>'
      + '<div class="land-note" style="margin:0 0 12px"><b>일간 ' + esc(P.ilgan) + '(' + esc(P.ilganOH) + ')로 보는 2027년</b> '
      + esc(I.ohLine) + '</div>'
      + '<div class="sy-canvas-wrap"><canvas id="syCanvas" width="1080" height="1350" aria-label="2027 신년운세 카드"></canvas></div>'
      + '<div class="next"><button class="btn ghost" type="button" id="sySave">카드 이미지 저장</button>'
      + '<button class="btn ghost" type="button" id="syShare">카드 보내기</button></div>'
      + '<div class="next">'
      + '<a class="btn primary" href="index.html#fateForm" data-go="1">이 생일로 두 사람 궁합 보기 <span aria-hidden="true">→</span></a>'
      + '<button class="btn ghost" type="button" id="landShare">공유 문구 복사</button>'
      + '</div>'
      + '<p class="next-note">여기까지는 <b>무료</b> 계산입니다. 이 생일로 두 사람 궁합을 보면 <b>첫 장은 무료</b>, 전체 8장은 A4 10면 PDF <b>5,000원</b>입니다.'
      + '<span>공유 카드와 문구에는 띠·관계·링크만 담기고, 생년월일은 담기지 않습니다.</span></p>';
    out.classList.add('show');

    state.last = {
      kind: 'sinyeon',
      text: P.displayName + '의 2027 정미년 — ' + P.animal + '띠, 정미년과 ' + I.relLabel
        + ' · 삼재 ' + (I.samjae ? I.samjaeShort : '아님') + ' · 일간 ' + P.ilganOH + ', ' + I.ohShort
        + '\n연(緣)에서 만세력으로 계산해 봤어. 너도 2027 띠 운세 볼래?'
    };
    wireSinyeon(P, I);
    wireResult();   // 공유 문구 복사·궁합으로 이어받기(data-go) 연결
  }

  function wireSinyeon(P, I) {
    var cv = $('#syCanvas');
    var card = {
      seed: 2027 + P.year.branch * 13 + P.day.stem * 7,
      style: 'hanji',
      label: '신년운세 · 2027 정미년',
      source: (P.displayName && P.displayName !== '나') ? P.displayName + ' 님' : '2027 정미년',
      title: P.animal + '띠',
      titleSub: '정미년과 ' + I.relLabel,
      lunarNote: '일간 ' + P.ilgan + '(' + P.ilganOH + ')' + (I.benmyeong ? ' · 본명년' : ''),
      rows: [
        { k: '내 띠', v: P.animal + ' (' + (M.BRANCH_H[P.year.branch] || '') + ')', note: '' },
        { k: '삼재', v: I.samjae ? I.samjaeShort : '아님', note: I.samjae ? I.samjaeNote : ('다음 ' + I.samjaeNote.replace('다음 ', '')) },
        { k: '일간', v: P.ilgan + '(' + P.ilganOH + ')', note: I.ohShort }
      ],
      pillarNote: I.relShort,
      foot: '연(緣) · 2027 신년운세',
      foot2: '무료 · 가입 없음 · 브라우저에서만 계산'
    };
    try { if (window.YeonCard && window.YeonCard.drawYear) window.YeonCard.drawYear(cv, card); } catch (e) { /* 카드 없이도 결과는 보인다 */ }

    var save = $('#sySave');
    if (save) save.addEventListener('click', function () {
      try {
        var a = document.createElement('a');
        a.download = '연_2027신년운세_' + P.animal + '띠.png';
        a.href = cv.toDataURL('image/png');
        a.click();
        toast('카드 이미지를 저장했습니다');
      } catch (e) { toast('이미지 저장을 지원하지 않는 브라우저입니다. 화면을 캡처해 주세요.'); }
    });

    var sh = $('#syShare');
    if (sh) sh.addEventListener('click', function () {
      var msg = state.last ? state.last.text + '\n' + shareURL() : '';
      cv.toBlob(function (blob) {
        if (blob && navigator.canShare) {
          var file = new File([blob], 'yeon-2027.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: '2027 신년운세', text: msg }).catch(function () { /* 취소 */ });
            return;
          }
        }
        copyText(msg);
      }, 'image/png');
    });
  }

  /* ---------------- 공유·이동 ---------------- */
  function shareURL() {
    var u = location.origin + location.pathname;
    return u + '?utm_source=share&utm_medium=msg';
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
  function prefill() {
    var a = readPerson('a');
    if (!a || a.bad) return;
    var data = { a: a, rel: state.rel };
    if (L.mode !== 'single') {
      var b = readPerson('b');
      if (b && !b.bad) data.b = b;
    }
    try { sessionStorage.setItem('yeon.prefill', JSON.stringify(data)); } catch (e) { /* 저장소를 막은 브라우저 */ }
  }
  function wireResult() {
    var sh = $('#landShare');
    if (sh) {
      sh.addEventListener('click', function () {
        if (!state.last) return;
        copyText(state.last.text + '\n' + shareURL());
      });
    }
    $$('[data-go]').forEach(function (a) {
      if (a.getAttribute('data-wired') === '1') return;
      a.setAttribute('data-wired', '1');
      a.addEventListener('click', function () { prefill(); });
    });
  }

  /* ---------------- 실행 ---------------- */
  function run(scroll) {
    clearErr();
    var a = readPerson('a');
    if (!a) { showErr('첫 번째 사람의 생년월일을 넣어 주세요. (예: 1992-06-12)'); return; }
    if (a.bad) { showErr('날짜를 1992-06-12 형식으로 넣어 주세요. 1930~' + MAX_YEAR + '년만 계산합니다.'); return; }
    if (L.mode === 'single') {
      a.name = a.name || L.nameA || '나';
      var P;
      try { P = M.pillars(a); } catch (err) { showErr(err.message || '음력 날짜를 확인해 주세요.'); return; }
      if (L.year) renderSinyeon(P); else renderSingle(P);
    } else {
      var b = readPerson('b');
      if (!b) { showErr('두 번째 사람의 생년월일도 넣어 주세요.'); return; }
      if (b.bad) { showErr('두 번째 사람의 날짜를 다시 확인해 주세요.'); return; }
      a.name = a.name || L.nameA || '나';
      b.name = b.name || L.nameB || '상대';
      var A, B;
      try { A = M.pillars(a); B = M.pillars(b); }
      catch (err) { showErr(err.message || '음력 날짜를 확인해 주세요. (음력 1930~2050년 지원)'); return; }
      var compat = M.compat(A, B);
      var report = R.build(compat, baseRel(state.rel), {});
      renderPair(A, B, compat, report);
    }
    if (scroll) {
      var out = $('#landOut');
      if (out) setTimeout(function () { out.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
    }
  }

  function bindPerson(p) {
    var lunar = $('#l' + p + 'Lunar'), leap = $('#l' + p + 'LeapWrap');
    if (!lunar) return;
    lunar.addEventListener('change', function () {
      if (leap) leap.style.display = lunar.checked ? 'flex' : 'none';
      if (!lunar.checked) { var l = $('#l' + p + 'Leap'); if (l) l.checked = false; }
    });
    bindDateInput($('#l' + p + 'Date'));
  }

  function boot() {
    renderRels();
    bindPerson('a'); bindPerson('b');
    var f = $('#landForm');
    if (f) {
      f.addEventListener('submit', function (e) { e.preventDefault(); run(true); });
    }
    // 주소에 ?rel= 이 있으면 그 관계로 시작 (공유 링크로 들어온 사람)
    try {
      var q = new URLSearchParams(location.search).get('rel');
      if (q && (!L.rels || L.rels.some(function (r) { return r.key === q; }))) state.rel = q;
    } catch (e) { /* 구형 브라우저 */ }
    renderRels();
    $$('#landRels .rel').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-rel') === state.rel));
    });
    window.__LANDING__ = { ready: true, run: run, state: state };
  }

  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
