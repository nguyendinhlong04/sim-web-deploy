// Kiểu của trang Khám phá. Chuỗi thay vì tệp .css: chỉ có mặt khi trang này đang mở. `--page` = chiều cao cửa sổ trừ
// thanh giá (`--bar`), `--top` = phần nằm dưới thanh trạng thái, `--text` = đoạn chữ dài nhất: máy thấp hoặc cỡ chữ lớn thì sân khấu nhường bớt chỗ
// cho chữ. Ngày sang đêm: nền trắng đứng yên, lớp `.night` phủ lên đậm dần (chỉ đổi độ mờ, không tô lại trang), chữ đổi màu một lần ở giữa
// (`.dark`); trời tối thì nhãn trên sân khấu đổi sang trắng (`.late`).
//
// Trang dựng như trang cuộn thường (đọc được cả khi không có hình 3D). `.deck` = vuốt từng đoạn (`deck.ts`): các đoạn chữ xếp chồng ngay dưới hình, chỉ
// đoạn đang xem (`.on`) hiện ra.
//
// Cỡ và khoảng cách dòng của tiêu đề: `--h` theo màn, `--k` và `--lh` theo chữ viết (`type.ts`).
import { SPILL } from './edge';
import { facesOf, typeOf } from './type';

export const cssOf = (lang: string) => `${facesOf(lang)}
*{box-sizing:border-box;min-width:0;margin:0;-webkit-tap-highlight-color:transparent}
html{-webkit-text-size-adjust:100%;overscroll-behavior:none;background:#fff}
html.dark{background:#0a1230}
/* Trang phủ kín cửa sổ: đầu trang, chân trang, nút chat của web nhường chỗ. */
body>:not(main):not(script){display:none!important}
main{max-width:none!important;padding:0 0 var(--bar)!important;overflow:visible!important}
:root{--bar:calc(76px + env(safe-area-inset-bottom))}
body{overflow-x:hidden;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#explore{--ink:#101b33;--soft:#46546e;--line:#d8dfeb;--good:#0f7a4c;--mint:#e4f6ec;--blue:#1e63d0;--gut:20px;--h:29px;--k:1;--lh:1.14;
  --tail:0px;--text:0px;--stage:calc(var(--top) + clamp(min(236px,41vh),calc(var(--page) - var(--top) - var(--text)),min(58vh,680px)));
  --page:calc(100dvh - var(--bar));
  position:relative;background:#fff;color:var(--ink);font:400 16px/1.5 ${typeOf(lang).family}}
#explore.dark{--ink:#fff;--soft:#c5d1ea;--line:#2f3f6b;--good:#6fe0ab;--mint:#143a3c}
h1,h2{font-weight:700;font-size:calc(var(--h)*var(--k));line-height:var(--lh);letter-spacing:-.02em;text-wrap:balance}
h1 span,h2 span{display:inline-block}
p,small,li{text-wrap:pretty}
.w{white-space:nowrap}.p{display:inline-block}
ol,ul{list-style:none;padding:0}
em{font-style:normal}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-appearance:none;appearance:none}

.night{opacity:0;will-change:opacity}
.veil{position:fixed;inset:0;background:#0a1230;pointer-events:none}
#hold{position:sticky;top:0;z-index:2;height:var(--stage);margin-bottom:var(--tail)}
#script{position:relative;z-index:1;margin-top:calc(var(--tail)*-1)}
#stage{position:absolute;inset:0;touch-action:pan-y;overflow:hidden}
#view{position:absolute;left:0;top:0;width:100%;height:calc(100% + ${SPILL}px);display:block;pointer-events:none}
#hint{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);padding:5px 14px;border-radius:999px;background:#ffffffd9;color:#101b33;font-size:14px;font-weight:600;white-space:nowrap;opacity:0;transition:opacity .3s;pointer-events:none}
#marks [data-m]{position:absolute;left:0;top:0;font-size:15px;line-height:1.4;font-weight:700;white-space:nowrap;opacity:0;pointer-events:none;will-change:transform,opacity;color:#101b33}
.late #marks [data-m]{color:#fff}
#marks [data-m=count]{padding:5px 14px;border-radius:999px;background:#fff;color:#101b33;box-shadow:0 0 0 2px var(--blue);font-variant-numeric:tabular-nums}
.dark #marks [data-m=count]{background:#0a1230;color:#fff}
#marks [data-m=lamp]{display:flex;align-items:center;gap:7px;padding:7px 13px 7px 10px;border-radius:999px;background:#fff;color:#101b33;box-shadow:0 3px 14px rgba(16,40,90,.22)}
#marks [data-m=lamp] i{width:11px;height:11px;border-radius:50%}
#marks [data-m=lamp]::before{content:"";position:absolute;right:100%;top:50%;width:18px;height:2px;margin-top:-1px;background:#fff}
#marks [data-m=lamp].up::before{right:auto;left:var(--tip,23px);top:100%;width:2px;height:14px;margin:0}

article{position:relative}
.say{position:sticky;top:var(--stage);padding:${SPILL}px var(--gut) 24px;display:grid;gap:10px}
.say p{color:var(--soft)}
.cue{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:14px;font-weight:600;color:var(--ink)!important}
.cue .wheel{display:none}
@media(hover:hover) and (pointer:fine){.cue .swipe{display:none}.cue .wheel{display:flex}.cue .wheel svg{rotate:180deg}#stage{cursor:grab}#stage:active{cursor:grabbing}}
.cue span{display:flex;align-items:center;gap:8px}
.cue svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;animation:nudge 1.8s ease-in-out infinite}
@keyframes nudge{0%,60%,100%{transform:none}30%{transform:translateY(-5px)}}

.deck{position:fixed!important;inset:0 0 var(--bar);overflow:hidden;touch-action:none}
.deck #hold{position:absolute;left:0;right:0;margin:0;will-change:transform}
.deck #script{position:absolute;inset:0;margin:0}
.deck #stage{touch-action:none}
.deck article{position:static;min-height:0!important}
.deck .say{position:absolute;left:0;right:0}
.deck .say.on{will-change:transform,opacity}
.deck .say:not(.on),.deck .say:not(.on) *{visibility:hidden!important}
.deck .chips{touch-action:pan-x}

.days{display:grid;gap:10px}
.days li{color:var(--soft)}.days b{display:block;color:var(--ink);font-weight:700}
.ready:not(.still) .days{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 8px}
.ready:not(.still) .days li{display:contents}
.ready:not(.still) .days b{grid-row:1;border-top:4px solid var(--line);padding-top:7px;color:var(--soft)}
.ready:not(.still) .days span{grid-area:2/1/3/-1;opacity:0;visibility:hidden;transition:opacity .1s,visibility .1s}
.ready .days li[aria-current] b{border-color:var(--blue);color:var(--ink)}
.ready:not(.still) .days li[aria-current] span{opacity:1;visibility:visible;transition:opacity .24s .08s,visibility 0s}

.chips{position:relative;display:flex;gap:8px;overflow-x:auto;overscroll-behavior-x:contain;margin-inline:calc(var(--gut)*-1);padding:2px var(--gut) 4px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chips button{flex:none;min-height:44px;padding:0 16px;border-radius:12px;border:1.5px solid var(--line);font-weight:600;font-size:15px}
.chips button[aria-pressed=true]{background:#101b33;border-color:#101b33;color:#fff}
.dark .chips button[aria-pressed=true]{background:#fff;border-color:#fff;color:#101b33}
.texts{display:grid;margin-top:10px}
.texts p{grid-area:1/1;opacity:0;visibility:hidden;transition:opacity .1s,visibility .1s}
.texts .on{opacity:1;visibility:visible;transition:opacity .24s .08s,visibility 0s}

s{color:var(--soft);font-weight:400}
.was{display:flex;align-items:center;gap:10px;margin-bottom:10px;font-size:18px}
.was em,.cost em{padding:2px 9px;border-radius:999px;background:var(--mint);color:var(--good);font-size:14px;font-weight:700;white-space:nowrap}
.keep{display:grid;gap:3px;margin-bottom:12px;font-size:15px;font-weight:600;color:var(--ink)}
.keep li::before{content:"";display:inline-block;width:.62em;height:.32em;margin:0 .55em .22em .1em;border:solid #22b573;border-width:0 0 .17em .17em;transform:rotate(-45deg)}
.plans{border-top:1px solid var(--line)}
.plans button{display:flex;align-items:center;gap:10px;width:100%;min-height:60px;padding:10px 0;border-bottom:1px solid var(--line);text-align:left;font-size:15px;line-height:1.35}
.plans b{font-weight:700;font-size:16px}
.what{flex:1;display:grid;gap:2px}
.what small{font-size:13px;color:var(--soft)}
.cost{display:grid;justify-items:end;gap:3px;white-space:nowrap}
.cost s{font-size:13px}
.cost em{font-size:13px}
.plans svg{flex:none;width:18px;height:18px;fill:none;stroke:var(--soft);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.plans button:active{opacity:.6}

.nogl{padding:calc(var(--top) + 60px) var(--gut) 0;font-weight:600}
.flat #hold{display:none}
.flat article{min-height:0!important}
.flat .say{position:static}
.flat .texts p{grid-area:auto;opacity:1;visibility:visible}
@media(min-width:600px){#explore{--gut:max(32px,calc(50vw - 330px));--h:36px}}
@media(max-width:380px),(max-height:560px){#explore{--h:26px}}
${typeOf(lang).css}
.still *,.still *::before,.still *::after{transition:none!important;animation:none!important}
`;
