import { DUNE_STYLE } from "./html-dune.js";
import { FUNNEL_DISPLAY, FUNNEL_SANS } from "./html-fonts.js";

/**
 * Same look as the project site: near-black or near-white paper, blue for right, red for wrong
 * and grey for the rest. Light and dark follow the system setting. Motion is CSS only.
 */
export const HTML_STYLE = `
@font-face{font-family:"Funnel Display";font-weight:700;src:url(data:font/woff2;base64,${FUNNEL_DISPLAY}) format("woff2")}
@font-face{font-family:"Funnel Sans";font-weight:400 700;src:url(data:font/woff2;base64,${FUNNEL_SANS}) format("woff2")}
:root{color-scheme:light dark;
--paper:#f6f6f7;--ink:#0b0b0d;--ink-2:#55565e;--rest:#babbc3;--rule:#dcdce1;
--pass:#2a37ff;--pass-ink:#1c27cf;--fail:#ff4124;--fail-ink:#bd1f07;
--display:"Funnel Display",ui-sans-serif,system-ui,sans-serif;
--sans:"Funnel Sans",ui-sans-serif,system-ui,sans-serif;
--mono:"JetBrains Mono",ui-monospace,SFMono-Regular,"Cascadia Mono",Menlo,Consolas,monospace;
--ease:cubic-bezier(.23,1,.32,1)}
@media (prefers-color-scheme:dark){:root{
--paper:#08080a;--ink:#f1f1f4;--ink-2:#a5a6af;--rest:#3c3d45;--rule:#24252b;
--pass:#7583ff;--pass-ink:#a3adff;--fail:#ff6145;--fail-ink:#ff9a86}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scrollbar-color:var(--rest) transparent}
::selection{background:var(--ink);color:var(--paper)}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.5 var(--sans);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
main{max-width:1120px;margin:0 auto;padding:28px clamp(20px,4vw,48px) 72px}
.icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:square}
.muted{color:var(--ink-2);font-size:14.5px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:focus-visible{outline:2px solid var(--ink);outline-offset:3px}

header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 24px}
h1{margin:0;font:700 17px/1.6 var(--mono)}
.mark{margin-right:10px;font-weight:800;font-size:22px;letter-spacing:-.12em}
.mark b{color:var(--pass)}.mark i{color:var(--fail);font-style:normal}
.meta{margin:0;color:var(--ink-2);font-size:14.5px}

.verdict{margin:clamp(40px,7vw,72px) 0 0}
.verdict p{max-width:60ch;margin:0;color:var(--ink-2);font-size:18px;text-wrap:pretty}
.verdict b{display:block;margin-bottom:12px;color:var(--pass-ink);font:700 clamp(38px,6.4vw,72px)/.98 var(--display);letter-spacing:-.04em;text-wrap:balance}
.verdict.bad b{color:var(--fail-ink)}
.dune{display:block;width:100%;height:auto;margin-top:28px;font:600 10px/1 var(--mono);fill:var(--pass);mask-image:linear-gradient(#000 78%,transparent)}
.dune text{white-space:pre}.dune .f{fill:var(--fail)}.dune.slim{display:none}
${DUNE_STYLE}

.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:24px 28px;margin:32px 0 0}
.stats div{min-width:0}
.stats dt{color:var(--ink-2);font-size:14.5px}
.stats dd{margin:4px 0 0;font:700 30px/1.1 var(--display);font-variant-numeric:tabular-nums;letter-spacing:-.03em;white-space:nowrap}
.stats small{color:var(--ink-2);font-size:.62em}

.note{display:flex;gap:10px;align-items:flex-start;max-width:75ch;margin:24px 0 0}
.note .icon{margin-top:4px;color:var(--fail)}

h2{margin:clamp(56px,8vw,84px) 0 18px;font:700 clamp(28px,3.6vw,38px)/1.05 var(--display);letter-spacing:-.03em}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th{padding:0 20px 10px 0;color:var(--ink-2);font-size:14.5px;font-weight:400;text-align:left;white-space:nowrap}
td{padding:18px 20px 18px 0;vertical-align:top;border-top:1px dashed var(--rest)}
th:last-child,td:last-child{padding-right:0;text-align:right;white-space:nowrap}
.name{font-weight:600;text-wrap:pretty}
.reason{max-width:210px;margin-top:2px}
.tag{font-weight:600;white-space:nowrap}
.tag.ok{color:var(--pass-ink)}.tag.bad{color:var(--fail-ink)}
.critical{color:var(--fail-ink)}

.rate{white-space:nowrap}
.plot{position:relative;display:block;width:104px;height:12px;margin-top:6px;--tone:var(--pass)}
.plot.bad{--tone:var(--fail)}
.plot::before{content:"";position:absolute;inset:auto 0 0;height:1px;background:var(--rest)}
.plot s{position:absolute;bottom:0;height:3px;background:var(--tone);opacity:.55}
.plot i{position:absolute;bottom:0;width:4px;height:12px;margin-left:-2px;background:var(--tone)}
.plot u{position:absolute;bottom:0;width:1px;height:12px;background:var(--ink)}

/* Right stands tall and wrong falls short, so colour is never the only cue. */
.runs{display:flex;flex-wrap:wrap;align-items:flex-end;gap:4px 3px;max-width:120px;margin-top:6px}
.runs i{width:3px;height:16px;background:var(--pass)}
.runs .f{height:7px;background:var(--fail)}

.toggles>details{border-top:1px dashed var(--rest)}
summary{display:flex;align-items:baseline;gap:10px;padding:12px 0;cursor:pointer;list-style:none}
summary::-webkit-details-marker{display:none}
summary b{font-weight:600;overflow-wrap:anywhere}
summary .muted{white-space:nowrap}
.chevron{align-self:center;color:var(--ink-2);transition:rotate .2s var(--ease)}
details[open]>summary>.chevron{rotate:90deg}
.body{padding:0 0 14px 26px}
.body>p{margin:8px 0}
.body details summary{padding-block:7px}
.checks{list-style:none;margin:4px 0 0;padding:0}
.checks li{display:flex;gap:10px;align-items:flex-start;padding:2px 0;overflow-wrap:anywhere}
.checks .icon{margin-top:4px}
.checks .ok{color:var(--ink-2)}.checks .ok .icon{color:var(--pass)}.checks .bad .icon{color:var(--fail)}
pre{margin:12px 0 10px;padding:14px 0;border:dashed var(--rest);border-width:1px 0;overflow:auto;max-height:420px;font:13px/1.65 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2}

footer{max-width:75ch;margin-top:64px;color:var(--ink-2);font-size:14.5px}
footer p{margin:0}

@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (max-width:820px){
.dune.wide{display:none}.dune.slim{display:block}
thead{display:none}
tr{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px 24px;padding:18px 0;border-top:1px dashed var(--rest)}
td,td:last-child{padding:0;border:0;text-align:left}
td:first-child{grid-column:1/-1}
.reason{max-width:none}
.body{padding-left:14px}}
@media print{.dune g{animation:none}}
`;
