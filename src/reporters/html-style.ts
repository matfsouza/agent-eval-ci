export const HTML_STYLE = `
:root{color-scheme:light dark;--bg:#f7f7f5;--surface:#fff;--text:#1b1b1a;--muted:#6b6b66;--line:oklch(0 0 0/.08);
--ok:#1f8a4c;--bad:#c4372f;--warn:#a86a00;--new:#2f6fc4;--bar:oklch(0 0 0/.06);--band:oklch(0.55 0.12 250/.28);
--shadow:0 0 0 1px oklch(0 0 0/.06),0 1px 2px oklch(0 0 0/.04),0 4px 12px oklch(0 0 0/.04)}
@media (prefers-color-scheme:dark){:root{--bg:#111110;--surface:#1a1a19;--text:#ededea;--muted:#9b9b95;--line:oklch(1 0 0/.08);
--ok:#4cc27d;--bad:#ff6b61;--warn:#f0b43c;--new:#6ea8ff;--bar:oklch(1 0 0/.07);--band:oklch(0.7 0.12 250/.35);
--shadow:0 0 0 1px oklch(1 0 0/.07),0 4px 16px oklch(0 0 0/.4)}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:1040px;margin:0 auto;padding:40px 24px 64px}
header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:28px}
h1{font-size:22px;margin:0;letter-spacing:-.01em}
h2{font-size:15px;margin:40px 0 12px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.06em}
.meta{color:var(--muted);font-size:13px}
.pill{display:inline-block;padding:4px 12px;border-radius:999px;font-weight:600;font-size:13px}
.pill.ok{color:var(--ok);background:color-mix(in oklch,var(--ok) 14%,transparent)}
.pill.bad{color:var(--bad);background:color-mix(in oklch,var(--bad) 14%,transparent)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}
.stat,.card{background:var(--surface);border-radius:12px;box-shadow:var(--shadow)}
.stat{padding:14px 16px}
.stat b{display:block;font-size:22px;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.stat span{color:var(--muted);font-size:13px}
.notice{margin-top:16px;padding:12px 16px;border-radius:12px;color:var(--warn);background:color-mix(in oklch,var(--warn) 12%,transparent)}
.card{overflow:hidden}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{padding:10px 16px;text-align:left;vertical-align:middle}
th{font-size:12px;color:var(--muted);font-weight:600;border-bottom:1px solid var(--line)}
tr+tr td{border-top:1px solid var(--line)}
td.num{text-align:right;white-space:nowrap}
.name{font-weight:500;min-width:200px}.suite{color:var(--muted);font-size:13px}
.tag{font-size:11px;font-weight:600;padding:1px 6px;border-radius:6px;margin-left:6px;color:var(--muted);background:var(--bar)}
.mark{width:28px;font-weight:700}.mark.ok{color:var(--ok)}.mark.bad{color:var(--bad)}.mark.warn{color:var(--warn)}.mark.new{color:var(--new)}
.rate{position:relative;width:160px;height:8px;border-radius:4px;background:var(--bar)}
.rate i{position:absolute;inset:0 auto 0 0;border-radius:4px;background:var(--ok);transform-origin:left;animation:grow .6s cubic-bezier(.2,0,0,1) both}
.rate.bad i{background:var(--bad)}.rate.warn i{background:var(--warn)}.rate.new i{background:var(--new)}
.rate s{position:absolute;top:-3px;bottom:-3px;background:var(--band);border-radius:3px}
.rate u{position:absolute;top:-5px;bottom:-5px;width:2px;margin-left:-1px;background:var(--text);opacity:.55}
.why{color:var(--muted);font-size:13px}
td.why{max-width:240px}
.why.bad{color:var(--bad)}
details{border-top:1px solid var(--line)}
details:first-child{border-top:0}
summary{cursor:pointer;padding:12px 16px;list-style:none;display:flex;gap:10px;align-items:baseline}
summary::-webkit-details-marker{display:none}
summary::before{content:"›";display:inline-block;width:10px;color:var(--muted);transition:rotate .15s ease-out}
details[open]>summary::before{rotate:90deg}
summary:hover{background:var(--bar)}
.runs{padding:0 16px 16px 36px}
.check{margin:4px 0;font-size:13px}.check.bad{color:var(--bad)}.check.ok{color:var(--muted)}
pre{margin:10px 0 0;padding:12px 14px;border-radius:8px;background:var(--bg);overflow:auto;max-height:420px;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre-wrap;word-break:break-word}
.empty{padding:20px 16px;color:var(--muted)}
footer{margin-top:40px;color:var(--muted);font-size:12px}
section{animation:rise .4s cubic-bezier(.2,0,0,1) both}
section:nth-of-type(2){animation-delay:.08s}section:nth-of-type(3){animation-delay:.16s}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes rise{from{opacity:0;translate:0 6px}}
@media (prefers-reduced-motion:reduce){*,*::before{animation:none!important;transition:none!important}}
@media (max-width:640px){.rate{width:90px}th.hide,td.hide{display:none}}
`;
