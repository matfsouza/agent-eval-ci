/**
 * Ink on warm paper: black pen strokes, soft pastel fills, a serif for the big words.
 * Light and dark follow the system setting. Motion is CSS only and opt-in.
 */
export const HTML_STYLE = `
:root{color-scheme:light dark;
--paper:#fbfaf6;--ink:#2a2824;--ink-2:#67625a;--rule:rgba(42,40,36,.13);--rule-2:rgba(42,40,36,.3);--code:#f3f0e8;--hover:rgba(42,40,36,.045);--focus:#2c6bab;
--mint:#d7efd9;--peach:#fde0cc;--yellow:#fbeeb2;--sky:#d4e8f7;--pink:#f9dce6;--lilac:#e7ddf8;--sand:#ece7dc;
--ok-fg:#1d4a2a;--bad-fg:#76290f;--warn-fg:#5a4106;--crit-fg:#47276b;--new-fg:#3b3832;
--ok-ink:#3a8752;--bad-ink:#c4502f;--warn-ink:#ad7413;--new-ink:#8a8479;
--serif:"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;
--sans:ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI Variable Text","Segoe UI","Helvetica Neue",Arial,sans-serif;
--mono:ui-monospace,SFMono-Regular,"Cascadia Mono",Menlo,Consolas,monospace;
--hand:10px 4px 9px 5px/5px 9px 4px 10px;--ease:cubic-bezier(.23,1,.32,1)}
@media (prefers-color-scheme:dark){:root{
--paper:#1d1b18;--ink:#ece6da;--ink-2:#a69f92;--rule:rgba(236,230,218,.13);--rule-2:rgba(236,230,218,.32);--code:#26231f;--hover:rgba(236,230,218,.05);--focus:#8bb9e8;
--mint:#24402c;--peach:#4d2d1f;--yellow:#433817;--sky:#1e3448;--pink:#472638;--lilac:#362b50;--sand:#2d2a25;
--ok-fg:#cfecd5;--bad-fg:#fbd6c5;--warn-fg:#f6e4a6;--crit-fg:#e4d7fb;--new-fg:#e1dbcf;
--ok-ink:#78c290;--bad-ink:#ef8b6d;--warn-ink:#e0ad4c;--new-ink:#8d867a}}
*{box-sizing:border-box}
html{scrollbar-color:var(--rule-2) transparent}
::selection{background:var(--yellow);color:var(--ink)}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.55 var(--sans);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
main{max-width:1000px;margin:0 auto;padding:64px 40px 88px}
.icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.muted{color:var(--ink-2);font-size:13.5px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

header{display:flex;align-items:center;gap:18px}
.mark{width:60px;height:60px;flex:none}
.mark .ink{fill:none;stroke:var(--ink);stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
.mark .liquid{fill:var(--mint)}
.bad .mark .liquid{fill:var(--peach)}
h1{position:relative;display:inline-block;margin:0;font:600 42px/1.1 var(--serif);letter-spacing:-.012em}
.squiggle{position:absolute;left:-2px;bottom:-11px;width:calc(100% + 8px);height:12px;overflow:visible;fill:none;stroke:var(--ok-ink);stroke-width:2.4;stroke-linecap:round;vector-effect:non-scaling-stroke}
.squiggle path{vector-effect:non-scaling-stroke}
.bad .squiggle{stroke:var(--bad-ink)}
.meta{margin:18px 0 0;color:var(--ink-2);font-size:14px}

.verdict{position:relative;isolation:isolate;display:flex;align-items:center;gap:22px;margin:40px 0 0;padding:14px 32px 14px 14px;min-height:140px}
.frame{position:absolute;inset:0;z-index:-1;width:100%;height:100%;overflow:visible}
.frame path{fill:var(--mint);stroke:var(--ink);stroke-width:1.6;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.verdict.bad .frame path{fill:var(--peach)}
.verdict p{margin:0;max-width:62ch;font-size:16px;text-wrap:pretty}
.verdict b{display:block;margin-bottom:4px;font:600 30px/1.15 var(--serif);letter-spacing:-.01em;text-wrap:balance}
.doodle{width:124px;height:124px;flex:none;overflow:visible}
.doodle .ink,.doodle .hair,.doodle .face,.doodle .sign,.doodle .bar,.doodle .drop,.doodle .fist{stroke:var(--ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.doodle .ink{fill:none}.doodle .ink .dot{stroke-width:3.4}
.doodle .face,.doodle .fist{fill:var(--paper)}.doodle .hair{fill:var(--ink)}
.doodle .blob{fill:var(--yellow)}.doodle.worried .blob{fill:var(--pink)}
.doodle .sign{fill:var(--bad-ink)}.doodle .bar{fill:none;stroke:var(--paper);stroke-width:2.6}.doodle .drop{fill:var(--sky);stroke-width:1.6}

.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:20px 28px;margin:40px 0 0;padding:0 0 26px;border-bottom:1px dashed var(--rule-2)}
.stats div{min-width:0}
.stats dt{display:flex;align-items:center;gap:7px;color:var(--ink-2);font-size:13.5px}
.stats dd{margin:6px 0 0;font:500 30px/1.1 var(--serif);font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}
.stats small{font-size:.6em;color:var(--ink-2)}

.note{display:flex;gap:10px;align-items:flex-start;margin:16px 0 0;padding:10px 14px;border-radius:var(--hand);background:var(--yellow);color:var(--warn-fg);font-size:14px}
.note .icon{margin-top:2px}

h2{margin:56px 0 14px;font:600 25px/1.25 var(--serif);letter-spacing:-.005em}
.table{position:relative;overflow-x:auto}
table{width:100%;min-width:760px;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
th{padding:0 12px 9px;border-bottom:1.5px solid var(--ink);color:var(--ink-2);font-size:13px;font-weight:500;text-align:left;white-space:nowrap}
td{padding:12px;vertical-align:top;border-bottom:1px solid var(--rule)}
th:first-child,td:first-child{padding-left:4px}
tbody tr{transition:background-color .15s ease}
@media (hover:hover){tbody tr:hover{background:var(--hover)}}
.num{text-align:right;white-space:nowrap}
.name{min-width:220px;font-weight:500;text-wrap:pretty}
.reason{margin-top:4px;max-width:200px;font-size:13px}

.tag{display:inline-flex;align-items:center;gap:4px;padding:0 8px 0 6px;border-radius:var(--hand);background:var(--sand);color:var(--new-fg);font-size:12.5px;font-weight:500;line-height:22px;white-space:nowrap}
.tag .icon{width:14px;height:14px;stroke-width:2.2}
.tag.ok{background:var(--mint);color:var(--ok-fg)}.tag.bad{background:var(--peach);color:var(--bad-fg)}
.tag.warn{background:var(--yellow);color:var(--warn-fg)}.tag.new{background:var(--sky)}
.tag.critical{margin-left:8px;padding:0 7px;background:var(--lilac);color:var(--crit-fg);vertical-align:1px}

.rate{display:flex;align-items:center;gap:10px;white-space:nowrap}
.rate .num{width:3.2em}
.plot{position:relative;width:96px;height:14px;flex:none;--tone:var(--new-ink)}
.plot::before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed var(--rule-2)}
.plot.ok{--tone:var(--ok-ink)}.plot.bad{--tone:var(--bad-ink)}.plot.warn{--tone:var(--warn-ink)}
.plot s{position:absolute;top:3px;bottom:3px;border:solid var(--tone);border-width:0 1.5px;opacity:.6}
.plot s::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:1.5px solid var(--tone)}
.plot i{position:absolute;top:50%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border:1.5px solid var(--ink);border-radius:50% 45% 52% 48%;background:var(--tone)}
.plot u{position:absolute;top:0;bottom:0;width:0;margin-left:-.75px;border-left:1.5px solid var(--ink);opacity:.7}

.toggles{font-size:14px}
.toggles>details{border-bottom:1px solid var(--rule)}
summary{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 4px;border-radius:8px;cursor:pointer;list-style:none;transition:background-color .15s ease}
summary::-webkit-details-marker{display:none}
@media (hover:hover){summary:hover{background:var(--hover)}}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
summary b{font-weight:600;overflow-wrap:anywhere}
.chevron{width:15px;height:15px;color:var(--ink-2);transition:rotate .15s var(--ease)}
details[open]>summary>.chevron{rotate:90deg}
.body{padding:2px 0 10px 26px}
.body>p{margin:8px 0 4px 4px}
.body details summary{padding-block:6px}
.checks{list-style:none;margin:6px 0 0;padding:0 0 0 4px}
.checks li{display:flex;gap:8px;align-items:flex-start;padding:2px 0;overflow-wrap:anywhere}
.checks .icon{margin-top:3px;stroke-width:2}
.checks .ok{color:var(--ink-2)}.checks .ok .icon{color:var(--ok-ink)}.checks .bad .icon{color:var(--bad-ink)}
pre{margin:10px 0 8px;padding:14px 16px;border:1px solid var(--rule);border-radius:var(--hand);background:var(--code);overflow:auto;max-height:420px;font:12.5px/1.6 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2}

footer{display:flex;gap:14px;align-items:center;margin-top:56px;padding-top:16px;border-top:1px dashed var(--rule-2);color:var(--ink-2);font-size:13px}
footer .mark{width:30px;height:30px}
footer p{margin:0;max-width:68ch}

@media (prefers-reduced-motion:no-preference){
.draw path,.squiggle path{stroke-dasharray:1;animation:draw .42s var(--ease) .12s both}
.squiggle path{animation-duration:.5s}
details[open]>.body{animation:appear .15s ease-out}}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes appear{from{opacity:0}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (max-width:640px){main{padding:40px 20px 64px}header{gap:14px}.mark{width:48px;height:48px}h1{font-size:32px}
.verdict{flex-direction:column;align-items:flex-start;gap:8px;padding:18px 22px 22px}.doodle{width:88px;height:88px}.verdict b{font-size:25px}
.stats dd{font-size:26px}.name{min-width:160px}}
`;
