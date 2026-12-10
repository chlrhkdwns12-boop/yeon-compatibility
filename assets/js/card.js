/* ============================================================
 * card.js — 공유 카드의 재료 (디자인 3종 · 난수 · 변환 카드)
 * ------------------------------------------------------------
 * index.html(궁합 카드·오늘의 인연 카드)과 lunar-solar.html(음력↔양력 변환 카드)이
 * 같은 디자인 정의를 쓴다. 디자인을 고치면 이 파일 한 곳만 고친다.
 *   window.YeonCard = { seeded, styles, drawConvert, SERIF, SANS }
 * ============================================================ */
(function () {
  'use strict';

  /* 같은 입력 → 같은 그림(별·결의 흩뿌림이 매번 달라지지 않게) */
  function seeded(seed) {
    var s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  var SERIF = '"Noto Serif CJK KR","Noto Serif KR",serif';
  var SANS = '"Noto Sans CJK KR","Noto Sans KR",sans-serif';

  // 카드 발치에 찍는 사이트 주소 — config.js 한 곳에서 온다(주소가 바뀌면 카드도 같이 바뀐다)
  var SITE_URL = (window.YEON_CONFIG && window.YEON_CONFIG.siteUrl)
    || 'chlrhkdwns12-boop.github.io/yeon-compatibility';

  /* 공유 카드 디자인 3종 — 같은 계산 결과를 '우주빛 / 한지 / 먹빛'으로 다르게 담는다 */
  var STYLES = {
    cosmic: {
      bg: function (ctx, W, H, rnd) {
        var g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#0B0918'); g.addColorStop(.45, '#151030'); g.addColorStop(1, '#0A0816');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        var rg = ctx.createRadialGradient(W * .78, H * .12, 0, W * .78, H * .12, W * .9);
        rg.addColorStop(0, 'rgba(150,120,255,.35)'); rg.addColorStop(1, 'rgba(150,120,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        var rg2 = ctx.createRadialGradient(W * .2, H * .95, 0, W * .2, H * .95, W * .8);
        rg2.addColorStop(0, 'rgba(199,154,85,.22)'); rg2.addColorStop(1, 'rgba(199,154,85,0)');
        ctx.fillStyle = rg2; ctx.fillRect(0, 0, W, H);
        for (var i = 0; i < 90; i++) {
          var x = rnd() * W, y = rnd() * H, r = rnd() * 1.9 + .5;
          ctx.fillStyle = 'rgba(255,255,255,' + (rnd() * .5 + .25).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
      },
      frame: 'rgba(232,200,146,.45)', frame2: 'rgba(232,200,146,.16)',
      seal: '#E8C892', name: '#F5F0E8', sub: 'rgba(245,240,232,.62)',
      track: 'rgba(255,255,255,.12)', ring1: '#F2D7A6', ring2: '#C79A55',
      score: '#E8C892', summary: 'rgba(245,240,232,.82)', kw: 'rgba(232,200,146,.9)',
      foot: 'rgba(245,240,232,.62)', foot2: 'rgba(245,240,232,.52)',
      panel: 'rgba(255,255,255,.05)', panelLine: 'rgba(232,200,146,.22)'
    },
    hanji: {
      bg: function (ctx, W, H, rnd) {
        var g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#FAF4E6'); g.addColorStop(.55, '#F3E7D0'); g.addColorStop(1, '#EADBBC');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        var rg = ctx.createRadialGradient(W * .5, H * .04, 0, W * .5, H * .04, W * .92);
        rg.addColorStop(0, 'rgba(255,255,255,.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        var rg2 = ctx.createRadialGradient(W * .5, H * 1.02, 0, W * .5, H * 1.02, W * .8);
        rg2.addColorStop(0, 'rgba(198,158,96,.2)'); rg2.addColorStop(1, 'rgba(198,158,96,0)');
        ctx.fillStyle = rg2; ctx.fillRect(0, 0, W, H);
        // 한지 섬유결 — 짧고 옅은 결을 흩뿌린다
        for (var i = 0; i < 300; i++) {
          var x = rnd() * W, y = rnd() * H;
          ctx.fillStyle = 'rgba(140,108,64,' + (rnd() * .07 + .02).toFixed(3) + ')';
          ctx.fillRect(x, y, rnd() * 28 + 4, .9);
        }
      },
      frame: 'rgba(150,112,58,.52)', frame2: 'rgba(150,112,58,.24)',
      seal: '#A8792F', name: '#2B2318', sub: 'rgba(43,35,24,.70)',
      track: 'rgba(43,35,24,.13)', ring1: '#C08A3C', ring2: '#8A5F22',
      score: '#8A5F22', summary: 'rgba(43,35,24,.8)', kw: '#8A5F22',
      foot: 'rgba(43,35,24,.70)', foot2: 'rgba(43,35,24,.74)',
      panel: 'rgba(255,255,255,.34)', panelLine: 'rgba(150,112,58,.26)'
    },
    ink: {
      bg: function (ctx, W, H, rnd) {
        ctx.fillStyle = '#0A0A0C'; ctx.fillRect(0, 0, W, H);
        var rg = ctx.createRadialGradient(W * .5, H * .34, 0, W * .5, H * .34, W * .78);
        rg.addColorStop(0, 'rgba(255,252,244,.07)'); rg.addColorStop(1, 'rgba(255,252,244,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        // 먹의 붓결 — 아주 옅은 세로 결
        for (var i = 0; i < 14; i++) {
          var x = W * .1 + rnd() * W * .8;
          ctx.strokeStyle = 'rgba(255,252,244,' + (rnd() * .03 + .01).toFixed(3) + ')';
          ctx.lineWidth = rnd() * 3 + 1;
          ctx.beginPath(); ctx.moveTo(x, H * .06); ctx.lineTo(x + (rnd() - .5) * 16, H * .94); ctx.stroke();
        }
      },
      frame: 'rgba(239,231,214,.5)', frame2: 'rgba(239,231,214,.14)',
      seal: '#F4F1EA', name: '#F4F1EA', sub: 'rgba(244,241,234,.62)',
      track: 'rgba(255,255,255,.1)', ring1: '#EDE5D4', ring2: '#988C74',
      score: '#F4F1EA', summary: 'rgba(244,241,234,.76)', kw: 'rgba(233,226,210,.82)',
      foot: 'rgba(244,241,234,.62)', foot2: 'rgba(244,241,234,.52)',
      panel: 'rgba(255,255,255,.045)', panelLine: 'rgba(239,231,214,.18)'
    }
  };

  /* 폭에 맞춰 글자 크기를 줄여 가며 한 줄로 그린다(긴 날짜·이름이 카드 밖으로 나가지 않게) */
  function fitOne(ctx, text, maxW, size, minSize, weight, family) {
    var s = size;
    while (s > minSize) {
      ctx.font = weight + ' ' + s + 'px ' + family;
      if (ctx.measureText(text).width <= maxW) break;
      s -= 1;
    }
    ctx.font = weight + ' ' + s + 'px ' + family;
    return s;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------------- 음력 ↔ 양력 변환 카드 (1080×1350) ----------------
   * d = {
   *   style: 'cosmic'|'hanji'|'ink', seed, label, title, titleSub, source,
   *   lunarNote, rows: [{k, v, note}], foot, foot2
   * }
   * rows 는 년주·월주·일주 세 줄을 그대로 받는다(값은 엔진이 낸 것만 넣는다).
   */
  function drawConvert(cv, d) {
    if (!cv || !cv.getContext) return false;
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;
    var P = STYLES[d.style] || STYLES.cosmic;
    var rnd = seeded(d.seed || 7);

    ctx.clearRect(0, 0, W, H);
    P.bg(ctx, W, H, rnd);

    ctx.strokeStyle = P.frame; ctx.lineWidth = 2;
    ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    ctx.textAlign = 'center';
    ctx.fillStyle = P.seal;
    ctx.font = '600 66px ' + SERIF;
    ctx.fillText('緣', W / 2, 200);

    ctx.fillStyle = P.sub;
    ctx.font = '500 21px ' + SANS;
    ctx.fillText('L U N A R   ·   S O L A R', W / 2, 250);

    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 88, 280); ctx.lineTo(W / 2 + 88, 280); ctx.stroke();

    // 무엇을 바꾼 카드인지 (음력→양력 / 양력→음력)
    ctx.fillStyle = P.sub;
    ctx.font = '400 24px ' + SANS;
    ctx.fillText(d.label, W / 2, 348);

    // 넣은 날짜(작게) → 바꾼 날짜(크게)
    ctx.fillStyle = P.score;
    fitOne(ctx, d.source, W - 300, 34, 22, '600', SERIF);
    ctx.fillText(d.source, W / 2, 408);

    ctx.fillStyle = P.name;
    fitOne(ctx, d.title, W - 250, 74, 40, '600', SERIF);
    ctx.fillText(d.title, W / 2, 512);

    if (d.titleSub) {
      ctx.fillStyle = P.sub;
      ctx.font = '400 24px ' + SANS;
      ctx.fillText(d.titleSub, W / 2, 556);
    }
    if (d.lunarNote) {
      ctx.fillStyle = P.sub;
      ctx.font = '400 22px ' + SANS;
      ctx.fillText(d.lunarNote, W / 2, 596);
    }

    // 년주·월주·일주 — 세 줄 상자
    var rows = d.rows || [];
    var x0 = 128, x1 = W - 128, top = 650, rh = 98, gap = 14;
    rows.forEach(function (r, i) {
      var y = top + i * (rh + gap);
      ctx.fillStyle = P.panel;
      roundRect(ctx, x0, y, x1 - x0, rh, 18); ctx.fill();
      ctx.strokeStyle = P.panelLine; ctx.lineWidth = 1;
      roundRect(ctx, x0, y, x1 - x0, rh, 18); ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = P.sub;
      ctx.font = '500 24px ' + SANS;
      ctx.fillText(r.k, x0 + 32, y + rh / 2 + 9);

      ctx.textAlign = 'center';
      ctx.fillStyle = P.name;
      fitOne(ctx, r.v, 320, 42, 24, '600', SERIF);
      ctx.fillText(r.v, W / 2 + 26, y + rh / 2 + 15);

      ctx.textAlign = 'right';
      ctx.fillStyle = P.kw;
      ctx.font = '400 23px ' + SANS;
      ctx.fillText(r.note || '', x1 - 32, y + rh / 2 + 9);
    });
    ctx.textAlign = 'center';

    // 상자 아래 한 줄 — 이 기둥이 무엇으로 갈린 날인지
    var noteY = top + rows.length * (rh + gap) + 44;
    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 70, noteY - 30); ctx.lineTo(W / 2 + 70, noteY - 30); ctx.stroke();
    ctx.fillStyle = P.foot;
    ctx.font = '400 21px ' + SANS;
    ctx.fillText(d.pillarNote || '해는 입춘, 달은 12절로 가릅니다', W / 2, noteY);

    // 발치 — 무엇으로 만든 카드인지(작게 두 줄), 그 아래 사이트 주소
    //   카드는 이미지로만 돌아다니니, 받은 사람이 사이트를 찾아올 길을 카드 안에 둔다.
    ctx.fillStyle = P.foot;
    ctx.font = '400 20px ' + SANS;
    ctx.fillText(d.foot || '연(緣) · 음력·양력 변환기', W / 2, H - 216);
    ctx.fillStyle = P.foot2;
    ctx.font = '400 20px ' + SANS;
    ctx.fillText(d.foot2 || '무료 · 가입 없음 · 브라우저에서만 계산', W / 2, H - 184);
    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 74, H - 164); ctx.lineTo(W / 2 + 74, H - 164); ctx.stroke();
    ctx.fillStyle = P.kw;
    fitOne(ctx, SITE_URL, W - 240, 29, 18, '500', SANS);
    ctx.fillText(SITE_URL, W / 2, H - 120);

    return true;
  }

  /* ---------------- 2027 신년운세 카드 (1080×1350) ----------------
   * d = { style, seed, label, source, title, titleSub, lunarNote,
   *       rows: [{k, v, note}], pillarNote, foot, foot2 }
   * 값은 엔진이 낸 띠·지지 관계·삼재·일간만 넣는다(생년월일은 넣지 않는다).
   */
  function drawYear(cv, d) {
    if (!cv || !cv.getContext) return false;
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;
    var P = STYLES[d.style] || STYLES.hanji;
    var rnd = seeded(d.seed || 2027);

    ctx.clearRect(0, 0, W, H);
    P.bg(ctx, W, H, rnd);

    ctx.strokeStyle = P.frame; ctx.lineWidth = 2;
    ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    ctx.textAlign = 'center';
    ctx.fillStyle = P.seal;
    ctx.font = '600 66px ' + SERIF;
    ctx.fillText('緣', W / 2, 200);

    ctx.fillStyle = P.sub;
    ctx.font = '500 21px ' + SANS;
    ctx.fillText('S I N Y E O N   2 0 2 7', W / 2, 250);

    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 88, 280); ctx.lineTo(W / 2 + 88, 280); ctx.stroke();

    ctx.fillStyle = P.sub;
    ctx.font = '400 24px ' + SANS;
    ctx.fillText(d.label || '신년운세 · 2027 정미년', W / 2, 348);

    ctx.fillStyle = P.score;
    fitOne(ctx, d.source || '', W - 300, 34, 22, '600', SERIF);
    ctx.fillText(d.source || '', W / 2, 408);

    ctx.fillStyle = P.name;
    fitOne(ctx, d.title || '', W - 250, 74, 40, '600', SERIF);
    ctx.fillText(d.title || '', W / 2, 512);

    if (d.titleSub) {
      ctx.fillStyle = P.sub;
      ctx.font = '400 24px ' + SANS;
      ctx.fillText(d.titleSub, W / 2, 562);
    }
    if (d.lunarNote) {
      ctx.fillStyle = P.sub;
      ctx.font = '400 22px ' + SANS;
      ctx.fillText(d.lunarNote, W / 2, 602);
    }

    var rows = d.rows || [];
    var x0 = 128, x1 = W - 128, top = 650, rh = 98, gap = 14;
    rows.forEach(function (r, i) {
      var y = top + i * (rh + gap);
      ctx.fillStyle = P.panel;
      roundRect(ctx, x0, y, x1 - x0, rh, 18); ctx.fill();
      ctx.strokeStyle = P.panelLine; ctx.lineWidth = 1;
      roundRect(ctx, x0, y, x1 - x0, rh, 18); ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = P.sub;
      ctx.font = '500 24px ' + SANS;
      ctx.fillText(r.k, x0 + 32, y + rh / 2 + 9);

      ctx.textAlign = 'center';
      ctx.fillStyle = P.name;
      fitOne(ctx, r.v, 320, 42, 24, '600', SERIF);
      ctx.fillText(r.v, W / 2 + 26, y + rh / 2 + 15);

      ctx.textAlign = 'right';
      ctx.fillStyle = P.kw;
      fitOne(ctx, r.note || '', 300, 23, 17, '400', SANS);
      ctx.fillText(r.note || '', x1 - 32, y + rh / 2 + 9);
    });
    ctx.textAlign = 'center';

    var noteY = top + rows.length * (rh + gap) + 44;
    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 70, noteY - 30); ctx.lineTo(W / 2 + 70, noteY - 30); ctx.stroke();
    ctx.fillStyle = P.foot;
    ctx.font = '400 21px ' + SANS;
    ctx.fillText(d.pillarNote || '해는 입춘, 달은 12절로 가릅니다', W / 2, noteY);

    // 발치 — 무엇으로 만든 카드인지(작게 두 줄), 그 아래 사이트 주소
    ctx.fillStyle = P.foot;
    ctx.font = '400 20px ' + SANS;
    ctx.fillText(d.foot || '연(緣) · 2027 신년운세', W / 2, H - 216);
    ctx.fillStyle = P.foot2;
    ctx.font = '400 20px ' + SANS;
    ctx.fillText(d.foot2 || '무료 · 가입 없음 · 브라우저에서만 계산', W / 2, H - 184);
    ctx.strokeStyle = P.frame2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 74, H - 164); ctx.lineTo(W / 2 + 74, H - 164); ctx.stroke();
    ctx.fillStyle = P.kw;
    fitOne(ctx, SITE_URL, W - 240, 29, 18, '500', SANS);
    ctx.fillText(SITE_URL, W / 2, H - 120);

    return true;
  }

  window.YeonCard = {
    seeded: seeded,
    styles: STYLES,
    drawConvert: drawConvert,
    drawYear: drawYear,
    fitOne: fitOne,
    SERIF: SERIF,
    SANS: SANS
  };
})();
