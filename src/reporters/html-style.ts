export const HTML_STYLE = `
:root{color-scheme:light dark;
--bg:#fff;--text:#37352f;--muted:#6f6e69;--line:rgba(55,53,47,.09);--hover:rgba(55,53,47,.05);--code:#f7f6f3;--accent:#2383e2;
--ok-bg:#dbeddb;--ok-fg:#1c3829;--bad-bg:#ffe2dd;--bad-fg:#5d1715;--warn-bg:#fadec9;--warn-fg:#49290e;--new-bg:#e3e2e0;--new-fg:#32302c;--crit-bg:#e8deee;--crit-fg:#412454;
--ok-soft:#edf3ec;--bad-soft:#fdebec;--warn-soft:#fbf3db;
--ok-ink:#448361;--bad-ink:#d44c47;--warn-ink:#c4610b;--new-ink:#9b9a97}
@media (prefers-color-scheme:dark){:root{
--bg:#191919;--text:rgba(255,255,255,.81);--muted:#9b9a97;--line:rgba(255,255,255,.094);--hover:rgba(255,255,255,.055);--code:#202020;--accent:#529cca;
--ok-bg:#2b4b3a;--ok-fg:#d6eadb;--bad-bg:#5c2f2b;--bad-fg:#f8dcd8;--warn-bg:#5c3b1e;--warn-fg:#f6e0cb;--new-bg:#373737;--new-fg:#e3e2e0;--crit-bg:#443256;--crit-fg:#eadcf5;
--ok-soft:#1f2a22;--bad-soft:#2f1f1e;--warn-soft:#2e2619;
--ok-ink:#5bb385;--bad-ink:#e5625c;--warn-ink:#d9893f;--new-ink:#7f7e7b}}
*{box-sizing:border-box}
::selection{background:rgba(35,131,226,.28)}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI Variable Text","Segoe UI",Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
main{max-width:960px;margin:0 auto;padding:72px 48px 96px}
.icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.page-icon{width:44px;height:44px;stroke-width:1.5;color:var(--muted);margin-bottom:8px}
h1{font-size:40px;line-height:1.2;font-weight:700;letter-spacing:-.02em;margin:0 0 20px;text-wrap:balance}
h2{font-size:20px;line-height:1.3;font-weight:600;margin:44px 0 10px}
.muted{color:var(--muted);font-size:14px}
.props{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:32px;margin:0;font-size:14px}
.props div{display:flex;align-items:center;min-height:34px}
.props dt{display:flex;align-items:center;gap:8px;width:136px;flex:none;color:var(--muted)}
.props dd{margin:0;font-variant-numeric:tabular-nums}
.callout{display:flex;gap:10px;align-items:flex-start;margin:28px 0 0;padding:16px 16px 16px 14px;border-radius:6px;background:var(--ok-soft)}
.callout+.callout{margin-top:8px}
.callout .lead{width:20px;height:20px;margin-top:2px;color:var(--ok-ink)}
.callout.bad{background:var(--bad-soft)}.callout.bad .lead{color:var(--bad-ink)}
.callout.warn{background:var(--warn-soft)}.callout.warn .lead{color:var(--warn-ink)}
.callout b{font-weight:600}
.table{overflow-x:auto;border-top:1px solid var(--line)}
table{width:100%;min-width:720px;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
th{font-weight:500;color:var(--muted);text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:9px 10px;vertical-align:top;border-bottom:1px solid var(--line)}
th:first-child,td:first-child{padding-left:2px}
tbody tr{transition:background-color .1s ease-out}
@media (hover:hover){tbody tr:hover{background:var(--hover)}}
.num{text-align:right;white-space:nowrap}
.name{font-weight:500;min-width:220px;text-wrap:pretty}
.reason{margin-top:3px;max-width:190px;font-size:13px}
.tag{display:inline-block;padding:0 6px;border-radius:3px;font-size:12px;line-height:20px;font-weight:500;white-space:nowrap;background:var(--new-bg);color:var(--new-fg)}
.tag.ok{background:var(--ok-bg);color:var(--ok-fg)}.tag.bad{background:var(--bad-bg);color:var(--bad-fg)}
.tag.warn{background:var(--warn-bg);color:var(--warn-fg)}.tag.critical{background:var(--crit-bg);color:var(--crit-fg);margin-left:8px;vertical-align:1px}
.rate{display:flex;align-items:center;gap:10px;white-space:nowrap}
.rate .num{width:3.2em}
.plot{position:relative;width:96px;height:14px;flex:none;--ink:var(--new-ink)}
.plot::before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed var(--line)}
.plot.ok{--ink:var(--ok-ink)}.plot.bad{--ink:var(--bad-ink)}.plot.warn{--ink:var(--warn-ink)}
.plot s{position:absolute;top:3px;bottom:3px;border:solid var(--ink);border-width:0 1.5px;opacity:.55}
.plot s::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:1.5px solid var(--ink)}
.plot i{position:absolute;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--ink);box-shadow:0 0 0 2px var(--bg)}
.plot u{position:absolute;top:0;bottom:0;width:0;margin-left:-.5px;border-left:1px solid var(--text);opacity:.6}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.toggles{font-size:14px}
summary{display:flex;align-items:center;gap:6px;padding:5px 6px 5px 2px;margin:1px 0;border-radius:4px;cursor:pointer;list-style:none;transition:background-color .1s ease-out}
summary::-webkit-details-marker{display:none}
@media (hover:hover){summary:hover{background:var(--hover)}}
summary:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
summary b{font-weight:600;overflow-wrap:anywhere}
.chevron{width:14px;height:14px;padding:1px;color:var(--muted);transition:rotate .15s ease-out}
details[open]>summary>.chevron{rotate:90deg}
.body{padding:2px 0 8px 22px}
.body>p{margin:8px 0 4px 2px}
.checks{list-style:none;margin:6px 0 0;padding:0 0 0 2px}
.checks li{display:flex;gap:8px;align-items:flex-start;padding:2px 0;overflow-wrap:anywhere}
.checks .icon{margin-top:3px}
.checks .ok{color:var(--muted)}.checks .ok .icon{color:var(--ok-ink)}.checks .bad .icon{color:var(--bad-ink)}
pre{margin:8px 0 6px;padding:14px 16px;border-radius:4px;background:var(--code);overflow:auto;max-height:420px;font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2}
footer{margin-top:48px;padding-top:12px;border-top:1px solid var(--line);color:var(--muted);font-size:13px}
footer p{margin:0;max-width:68ch}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media (max-width:640px){main{padding:40px 20px 64px}h1{font-size:30px}.props{grid-template-columns:1fr}.props dt{width:120px}.name{min-width:160px}}
`;
