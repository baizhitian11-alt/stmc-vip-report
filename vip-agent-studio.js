/**
 * STMC VIP Portal — Cyberpunk DeepSeek Harness Full-Viewport Console
 * Mounts inside the Portal after AES-256-GCM login, providing:
 *   1. ⚡ DeepSeek Harness Dialog Terminal (multi-turn multimodal chat + web search + live plugins + video refs)
 *   2. ⚖️ Batch Video Comparison Lab (2~10 videos local 4-frame extraction + internal Compare Skill + DB archive)
 *   3. 📚 Personal Report Vault (per-account isolated DB reports with viewer, download & 1-click follow-up)
 *   4. 📅 Authorized Weekly Reports Rail (switch Harness context period or open full encrypted report)
 */
(function () {
  "use strict";
  if (window.__STMC_CYBER_HARNESS__) return;

  const esc = (s) => String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const safeUrl = (u) => {
    if (!u) return "";
    try {
      const p = new URL(u, location.href);
      return ["http:", "https:"].includes(p.protocol) ? p.href : "";
    } catch { return ""; }
  };
  const fmtNum = (v, d = 1) => {
    if (v == null || v === "") return "—";
    const n = Number(v);
    return Number.isFinite(n) ? n.toFixed(d) : String(v);
  };
  const fmtTs = (iso) => {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      const p = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    } catch { return String(iso); }
  };

  const SPARK_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L14.55 9.45L22 12L14.55 14.55L12 22L9.45 14.55L2 12L9.45 9.45L12 2Z"/><circle cx="18.6" cy="5.4" r="1.45" opacity=".85"/></svg>';

  const DEFAULT_DIMENSIONS =
`1. 前3秒视觉钩子与吸睛力度（开篇情绪 / 冲突 / 痛点抓手）
2. 剧情结构、卖点铺排与中段留存节奏
3. 核心卖点表达、产品露出与信任背书
4. 画面质感、人物表现力与花字字幕排版
5. 转化路径、行动号召与可复刻优化建议`;

  const CYBER_CSS = `
  html,body.cy-mode{margin:0!important;padding:0!important;width:100%!important;height:100%!important;overflow:hidden!important;background:#050811!important;color:#E2E8F0!important}
  .cy-app{
    position:fixed;inset:0;z-index:100;display:flex;width:100vw;height:100vh;overflow:hidden;
    background:
      radial-gradient(circle at 12% 14%, rgba(0,240,255,.11), transparent 36%),
      radial-gradient(circle at 88% 82%, rgba(168,85,247,.13), transparent 40%),
      linear-gradient(180deg,#050811 0%,#070D1C 100%);
    font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
    color:#E2E8F0;
  }
  .cy-app::before{
    content:"";position:absolute;inset:0;pointer-events:none;
    background-image:
      linear-gradient(rgba(0,240,255,.038) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,240,255,.038) 1px, transparent 1px);
    background-size:38px 38px;
    mask-image:radial-gradient(ellipse at center, rgba(0,0,0,.9) 35%, transparent 92%);
  }
  .cy-app,.cy-app *{box-sizing:border-box}

  /* Sidebar Rail */
  .cy-rail{
    position:relative;z-index:2;width:286px;flex:0 0 286px;height:100%;
    background:rgba(8,13,26,.88);border-right:1px solid rgba(56,189,248,.18);
    backdrop-filter:blur(16px);display:flex;flex-direction:column;overflow:hidden;
    transition:transform .22s ease;
  }
  .cy-brand{
    padding:16px 16px 13px;border-bottom:1px solid rgba(56,189,248,.14);
    display:flex;align-items:center;gap:10px;
  }
  .cy-logo{
    width:34px;height:34px;border-radius:10px;display:grid;place-items:center;flex-shrink:0;
    background:linear-gradient(135deg,#06B6D4,#6366F1 62%,#A855F7);color:#030712;
    box-shadow:0 0 18px rgba(0,240,255,.42);
  }
  .cy-logo svg{width:19px;height:19px;display:block}
  .cy-brand-txt{min-width:0;flex:1}
  .cy-brand-name{
    font-size:14px;font-weight:900;letter-spacing:.6px;
    background:linear-gradient(90deg,#E0F2FE,#22D3EE 55%,#C084FC);
    -webkit-background-clip:text;-webkit-text-fill-color:transparent;
  }
  .cy-brand-sub{font-family:ui-monospace,Menlo,monospace;font-size:10px;color:#7DD3FC;opacity:.85;display:flex;align-items:center;gap:5px;margin-top:1px}
  .cy-dot{width:7px;height:7px;border-radius:50%;background:#10B981;box-shadow:0 0 8px #10B981;display:inline-block}

  .cy-nav{padding:11px 12px;display:flex;flex-direction:column;gap:5px;border-bottom:1px solid rgba(56,189,248,.12)}
  .cy-nav-btn{
    width:100%!important;margin:0!important;cursor:pointer;border:1px solid transparent;border-radius:10px;
    background:transparent;color:#94A3B8;padding:9px 11px;font-size:13px;font-weight:700;
    display:flex;align-items:center;gap:9px;text-align:left;font-family:inherit;transition:.16s;
  }
  .cy-nav-btn:hover{background:rgba(34,211,238,.08);color:#E0F2FE;border-color:rgba(34,211,238,.2)}
  .cy-nav-btn.active{
    background:linear-gradient(90deg,rgba(6,182,212,.2),rgba(139,92,246,.16));
    color:#F8FAFC;border-color:rgba(34,211,238,.48);
    box-shadow:0 0 18px rgba(6,182,212,.14),inset 0 0 12px rgba(34,211,238,.08);
  }
  .cy-nav-cnt{margin-left:auto;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;padding:1px 7px;border-radius:999px;background:rgba(34,211,238,.16);color:#67E8F9;border:1px solid rgba(34,211,238,.32)}

  .cy-rail-sec{padding:11px 12px;border-bottom:1px solid rgba(56,189,248,.12);display:flex;flex-direction:column;gap:7px}
  .cy-sec-head{display:flex;align-items:center;justify-content:space-between;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;letter-spacing:.7px;color:#64748B;text-transform:uppercase}
  .cy-sec-head button{width:auto!important;margin:0!important;background:none;border:1px solid rgba(56,189,248,.22);color:#7DD3FC;border-radius:6px;padding:2px 7px;font-size:10.5px;cursor:pointer;font-family:inherit}
  .cy-sec-head button:hover{background:rgba(34,211,238,.14);color:#fff}

  .cy-mod-list{display:flex;flex-wrap:wrap;gap:5px}
  .cy-mod-pill{
    width:auto!important;margin:0!important;font-size:11px;padding:3px 8px;border-radius:7px;
    border:1px solid rgba(168,85,247,.32);background:rgba(168,85,247,.1);color:#E9D5FF;
    cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:4px;transition:.14s;
  }
  .cy-mod-pill:hover{background:rgba(168,85,247,.28);border-color:#C084FC;color:#fff}
  .cy-mod-pill.search-on{border-color:rgba(16,185,129,.42);background:rgba(16,185,129,.12);color:#6EE7B7;cursor:default}
  .cy-mod-pill.search-off{border-color:rgba(100,116,139,.3);background:rgba(30,41,59,.45);color:#94A3B8;cursor:default}

  .cy-weeks-wrap{flex:1;min-height:0;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
  .cy-wk-row{
    display:flex;align-items:center;gap:6px;padding:7px 9px;border-radius:9px;
    border:1px solid rgba(51,65,85,.65);background:rgba(15,23,42,.55);transition:.15s;
  }
  .cy-wk-row:hover{border-color:rgba(34,211,238,.4);background:rgba(15,23,42,.9)}
  .cy-wk-row.ctx-active{border-color:rgba(34,211,238,.7);background:rgba(6,182,212,.14);box-shadow:0 0 14px rgba(6,182,212,.12)}
  .cy-wk-sel{
    flex:1;min-width:0;background:none;border:0;color:inherit;text-align:left;cursor:pointer;padding:0;margin:0;font-family:inherit;
    display:flex;flex-direction:column;gap:1px;
  }
  .cy-wk-code{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;font-weight:800;color:#F1F5F9;display:flex;align-items:center;gap:6px}
  .cy-wk-tag{font-size:9.5px;padding:0 5px;border-radius:4px;background:rgba(34,211,238,.22);color:#67E8F9;font-weight:700}
  .cy-wk-open{
    flex:0 0 auto;text-decoration:none;font-size:11px;font-weight:700;color:#38BDF8;
    border:1px solid rgba(56,189,248,.32);background:rgba(14,116,144,.2);padding:3px 8px;border-radius:6px;white-space:nowrap;transition:.14s;
  }
  .cy-wk-open:hover{background:#06B6D4;color:#030712;border-color:#22D3EE}

  .cy-rail-foot{
    padding:10px 12px;border-top:1px solid rgba(56,189,248,.14);background:rgba(5,9,18,.7);
    display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;
  }
  .cy-user-id{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#CBD5E1;font-weight:700}
  .cy-user-id small{display:block;font-family:ui-monospace,Menlo,monospace;font-size:10.5px;color:#64748B;font-weight:500}

  /* Main Stage */
  .cy-main{position:relative;z-index:2;flex:1;min-width:0;height:100%;display:flex;flex-direction:column;overflow:hidden}
  .cy-topbar{
    height:56px;flex:0 0 56px;padding:0 20px;border-bottom:1px solid rgba(56,189,248,.15);
    background:rgba(8,13,26,.78);backdrop-filter:blur(12px);
    display:flex;align-items:center;gap:10px;
  }
  .cy-mob-btn{display:none;width:auto!important;margin:0!important;background:rgba(15,23,42,.8);border:1px solid rgba(56,189,248,.3);color:#E0F2FE;padding:5px 9px;border-radius:8px;cursor:pointer;font-size:14px}
  .cy-top-title{font-size:15px;font-weight:800;color:#F8FAFC;display:flex;align-items:center;gap:8px;margin-right:auto;min-width:0}
  .cy-hud-chip{
    font-family:ui-monospace,Menlo,monospace;font-size:11px;padding:3px 9px;border-radius:999px;
    border:1px solid rgba(34,211,238,.34);background:rgba(6,182,212,.12);color:#67E8F9;white-space:nowrap;
  }
  .cy-hud-sel{
    width:auto!important;margin:0!important;padding:5px 10px!important;border-radius:8px!important;
    border:1px solid rgba(56,189,248,.35)!important;background:#0B1325!important;color:#E0F2FE!important;
    font-family:ui-monospace,Menlo,monospace;font-size:12px!important;outline:none;cursor:pointer;
  }

  .cy-btn{
    width:auto!important;flex:0 0 auto!important;margin:0!important;cursor:pointer;
    border:1px solid rgba(148,163,184,.28);background:rgba(15,23,42,.75);color:#CBD5E1;
    padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:5px;
    transition:.15s;font-family:inherit;white-space:nowrap;text-decoration:none;
  }
  .cy-btn:hover:not(:disabled){border-color:#22D3EE;color:#E0F2FE;background:rgba(6,182,212,.16)}
  .cy-btn:disabled{opacity:.42;cursor:not-allowed}
  .cy-btn.cy-neon{
    background:linear-gradient(135deg,#06B6D4,#4F46E5)!important;border-color:rgba(34,211,238,.7)!important;color:#FFFFFF!important;
    box-shadow:0 0 18px rgba(6,182,212,.28);
  }
  .cy-btn.cy-neon:hover:not(:disabled){filter:brightness(1.12);box-shadow:0 0 24px rgba(34,211,238,.45)}
  .cy-btn.cy-danger{border-color:rgba(248,113,113,.4);background:rgba(127,29,29,.25);color:#FCA5A5}
  .cy-btn.cy-danger:hover:not(:disabled){background:rgba(185,28,28,.45);color:#fff;border-color:#F87171}
  .cy-btn.cy-sm{padding:4px 9px;font-size:11.5px}

  .cy-view{flex:1;min-height:0;display:none;flex-direction:column;overflow:hidden}
  .cy-view.active{display:flex}

  /* Chat Stream */
  .cy-stream{flex:1;overflow-y:auto;padding:22px 24px 16px;display:flex;flex-direction:column;gap:16px}
  .cy-stream-inner{width:min(940px,100%);margin:0 auto;display:flex;flex-direction:column;gap:16px}

  .cy-hero{
    border:1px solid rgba(34,211,238,.25);border-radius:16px;padding:22px 24px;
    background:linear-gradient(145deg,rgba(11,18,36,.92),rgba(17,24,48,.78));
    box-shadow:0 14px 40px rgba(0,0,0,.35),inset 0 1px 0 rgba(34,211,238,.22);
  }
  .cy-hero-kicker{font-family:ui-monospace,Menlo,monospace;font-size:11px;letter-spacing:1.2px;color:#22D3EE;margin-bottom:6px}
  .cy-hero h2{margin:0 0 8px;font-size:21px;font-weight:900;color:#F8FAFC;letter-spacing:-.2px}
  .cy-hero p{margin:0 0 16px;font-size:13px;color:#94A3B8;line-height:1.65}
  .cy-prompts{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px}
  .cy-pcard{
    width:100%!important;margin:0!important;cursor:pointer;text-align:left;padding:11px 13px;border-radius:11px;
    border:1px solid rgba(56,189,248,.22);background:rgba(15,23,42,.75);color:#E2E8F0;
    font-family:inherit;transition:.16s;display:flex;flex-direction:column;gap:3px;
  }
  .cy-pcard:hover{border-color:#22D3EE;background:rgba(6,182,212,.14);transform:translateY(-1px);box-shadow:0 6px 20px rgba(6,182,212,.15)}
  .cy-pcard b{font-size:12.8px;color:#F8FAFC}
  .cy-pcard span{font-size:11.3px;color:#94A3B8}
  .cy-plug-strip{margin-top:14px;padding-top:12px;border-top:1px dashed rgba(56,189,248,.2);display:flex;flex-wrap:wrap;gap:7px;align-items:center}

  .cy-msg{display:flex;flex-direction:column;gap:9px}
  .cy-q{
    align-self:flex-end;max-width:82%;padding:11px 15px;border-radius:14px 14px 3px 14px;
    background:linear-gradient(135deg,rgba(6,182,212,.26),rgba(99,102,241,.34));
    border:1px solid rgba(34,211,238,.48);color:#F8FAFC;font-size:13.6px;line-height:1.6;
    white-space:pre-wrap;word-break:break-word;box-shadow:0 6px 22px rgba(6,182,212,.12);
  }
  .cy-q img{display:block;max-width:240px;max-height:170px;border-radius:8px;margin-top:7px;border:1px solid rgba(34,211,238,.45)}

  .cy-a{
    background:rgba(11,18,35,.9);border:1px solid rgba(56,189,248,.22);border-radius:14px 14px 14px 3px;
    padding:14px 17px;display:flex;flex-direction:column;gap:11px;
    box-shadow:0 10px 30px rgba(0,0,0,.28),inset 0 1px 0 rgba(34,211,238,.14);
  }
  .cy-a-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:#94A3B8;font-family:ui-monospace,Menlo,monospace}
  .cy-a-head b{color:#22D3EE;font-family:inherit;font-size:12.5px}
  .cy-pulse{width:9px;height:9px;border-radius:50%;background:#22D3EE;box-shadow:0 0 10px #22D3EE;animation:cyPulse 1.1s infinite;flex-shrink:0}
  @keyframes cyPulse{0%,100%{transform:scale(.8);opacity:.45}50%{transform:scale(1.2);opacity:1}}

  .cy-steps{background:rgba(5,9,20,.72);border:1px solid rgba(56,189,248,.2);border-radius:9px;padding:7px 11px;font-size:11.5px;color:#94A3B8}
  .cy-steps summary{cursor:pointer;font-weight:700;color:#7DD3FC;outline:none}
  .cy-step-list{margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:3px;font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#A5F3FC}

  .cy-md{color:#E2E8F0;line-height:1.75;font-size:13.5px;word-break:break-word}
  .cy-md h1,.cy-md h2{font-size:15.5px;font-weight:800;color:#38BDF8;margin:14px 0 7px;padding-bottom:5px;border-bottom:1px solid rgba(56,189,248,.2)}
  .cy-md h3,.cy-md h4{font-size:14px;font-weight:800;color:#E0E7FF;margin:11px 0 5px}
  .cy-md p{margin:6px 0}
  .cy-md hr{border:0;border-top:1px solid rgba(56,189,248,.22);margin:14px 0}
  .cy-md ul,.cy-md ol{margin:6px 0;padding-left:20px}
  .cy-md li{margin:3px 0}
  .cy-md strong{color:#F8FAFC}
  .cy-md a{color:#22D3EE;text-decoration:underline}
  .cy-md blockquote{margin:9px 0;padding:8px 12px;border-left:3px solid #22D3EE;background:rgba(6,182,212,.1);border-radius:0 8px 8px 0;color:#CFFAFE}
  .cy-md code{background:rgba(30,41,59,.9);color:#67E8F9;padding:1px 6px;border-radius:5px;font-family:ui-monospace,Menlo,monospace;font-size:11.8px;border:1px solid rgba(56,189,248,.2)}
  .cy-md .cy-tbl-wrap{overflow-x:auto;margin:9px 0;border:1px solid rgba(56,189,248,.22);border-radius:9px}
  .cy-md table{width:100%;border-collapse:collapse;font-size:12.2px}
  .cy-md th,.cy-md td{padding:7px 10px;border-bottom:1px solid rgba(51,65,85,.7);text-align:left;vertical-align:top}
  .cy-md th{background:rgba(15,23,42,.95);font-weight:800;color:#7DD3FC;white-space:nowrap}
  .cy-md tr:last-child td{border-bottom:0}
  .cy-ref-inline{
    width:auto!important;margin:0 2px!important;display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:5px;
    background:rgba(6,182,212,.16);border:1px solid rgba(34,211,238,.55);color:#67E8F9;
    font-family:ui-monospace,Menlo,monospace;font-size:11.5px;font-weight:700;cursor:pointer;vertical-align:baseline;
  }
  .cy-ref-inline:hover{background:#06B6D4;color:#030712}

  .cy-refs{border-top:1px solid rgba(56,189,248,.16);padding-top:10px;display:flex;flex-direction:column;gap:7px}
  .cy-refs-title{font-size:11.5px;font-weight:700;color:#7DD3FC}
  .cy-refs-strip{display:flex;gap:9px;overflow-x:auto;padding-bottom:4px}
  .cy-rcard{
    width:228px!important;margin:0!important;flex:0 0 228px!important;display:flex;gap:9px;padding:8px;border-radius:10px;
    border:1px solid rgba(56,189,248,.24);background:rgba(15,23,42,.82);cursor:pointer;transition:.15s;text-align:left;font-family:inherit;
  }
  .cy-rcard:hover{border-color:#22D3EE;background:rgba(6,182,212,.14)}
  .cy-rthumb{position:relative;flex:0 0 44px;width:44px;height:66px;border-radius:7px;overflow:hidden;background:#020617;border:1px solid rgba(56,189,248,.3)}
  .cy-rthumb img{width:100%;height:100%;object-fit:cover;display:block}
  .cy-rplay{position:absolute;right:3px;bottom:3px;width:18px;height:18px;border-radius:50%;background:rgba(6,182,212,.9);color:#030712;display:grid;place-items:center;font-size:8px;padding-left:1.5px;font-weight:900}
  .cy-rinfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .cy-rname{font-size:11.8px;font-weight:700;color:#F1F5F9;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.3}
  .cy-rmeta{font-size:10.5px;color:#94A3B8;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

  /* Bottom Command Input Dock */
  .cy-dock{
    flex:0 0 auto;padding:12px 24px 16px;border-top:1px solid rgba(56,189,248,.16);
    background:rgba(6,10,22,.88);backdrop-filter:blur(14px);
  }
  .cy-dock-inner{width:min(940px,100%);margin:0 auto;display:flex;flex-direction:column;gap:7px}
  .cy-attach{display:none;align-items:center;gap:8px;padding:6px 11px;border-radius:9px;background:rgba(6,182,212,.14);border:1px solid rgba(34,211,238,.36);font-size:12px;color:#A5F3FC}
  .cy-attach.show{display:flex}
  .cy-attach img{width:34px;height:34px;object-fit:cover;border-radius:6px;border:1px solid rgba(34,211,238,.5)}
  .cy-in-box{
    display:flex;gap:9px;align-items:flex-end;padding:8px 10px;border-radius:13px;
    background:rgba(15,23,42,.92);border:1.5px solid rgba(56,189,248,.32);
    box-shadow:0 0 24px rgba(6,182,212,.08);transition:border-color .15s,box-shadow .15s;
  }
  .cy-in-box:focus-within{border-color:#22D3EE;box-shadow:0 0 24px rgba(34,211,238,.2)}
  .cy-textarea{
    flex:1 1 auto!important;width:auto!important;min-width:0!important;margin:0!important;min-height:40px;max-height:140px;resize:none;
    border:0!important;background:transparent!important;color:#F8FAFC!important;padding:8px 4px!important;
    font:13.8px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;outline:none;
  }
  .cy-textarea::placeholder{color:#64748B}
  .cy-dock-hint{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:#64748B;font-family:ui-monospace,Menlo,monospace}

  /* Compare & Reports Views */
  .cy-scroll{flex:1;overflow-y:auto;padding:20px 24px}
  .cy-panel{
    width:min(960px,100%);margin:0 auto 16px;padding:18px 20px;border-radius:14px;
    background:rgba(11,18,35,.88);border:1px solid rgba(56,189,248,.22);
    display:flex;flex-direction:column;gap:12px;
  }
  .cy-drop{
    border:2px dashed rgba(34,211,238,.45);border-radius:12px;padding:24px 16px;text-align:center;
    background:rgba(6,182,212,.05);cursor:pointer;transition:.16s;
  }
  .cy-drop:hover,.cy-drop.dragover{border-color:#22D3EE;background:rgba(6,182,212,.14);box-shadow:0 0 22px rgba(34,211,238,.16)}
  .cy-drop b{display:block;font-size:14.5px;color:#67E8F9;margin-bottom:4px}
  .cy-drop span{font-size:12px;color:#94A3B8}
  .cy-vitem{border:1px solid rgba(56,189,248,.22);border-radius:11px;padding:10px 12px;background:rgba(15,23,42,.72);display:flex;flex-direction:column;gap:8px}
  .cy-vtop{display:flex;align-items:center;gap:8px}
  .cy-vnum{width:23px;height:23px;border-radius:6px;background:linear-gradient(135deg,#06B6D4,#6366F1);color:#fff;font-size:11.5px;font-weight:900;display:grid;place-items:center;flex-shrink:0}
  .cy-vframes{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
  .cy-vframes img{width:100%;height:78px;object-fit:cover;border-radius:7px;border:1px solid rgba(56,189,248,.28);background:#020617}
  .cy-vinputs{display:grid;grid-template-columns:1fr 1.6fr;gap:8px}
  .cy-fin,.cy-fta{
    width:100%!important;margin:0!important;padding:8px 10px!important;font-size:12.5px!important;
    border:1px solid rgba(56,189,248,.25)!important;border-radius:8px!important;
    background:rgba(5,9,20,.8)!important;color:#F1F5F9!important;outline:none;font-family:inherit;
  }
  .cy-fin:focus,.cy-fta:focus{border-color:#22D3EE!important;box-shadow:0 0 0 2px rgba(34,211,238,.18)!important}
  .cy-lbl{display:block;font-size:12px;font-weight:700;color:#94A3B8;margin:0 0 5px!important}
  .cy-chk{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#CBD5E1;cursor:pointer}
  .cy-chk input{width:auto!important;margin:0!important}
  .cy-wk-picker{display:flex;flex-wrap:wrap;gap:6px}
  .cy-wk-btn{
    width:auto!important;margin:0!important;cursor:pointer;padding:6px 11px;border-radius:8px;
    border:1px solid rgba(56,189,248,.26);background:rgba(15,23,42,.75);color:#CBD5E1;
    font-family:ui-monospace,Menlo,monospace;font-size:12px;font-weight:700;transition:.15s;
  }
  .cy-wk-btn:hover{border-color:#22D3EE;color:#F8FAFC;background:rgba(6,182,212,.14)}
  .cy-wk-btn.active{
    background:linear-gradient(135deg,rgba(6,182,212,.32),rgba(99,102,241,.32));
    border-color:#22D3EE;color:#FFFFFF;box-shadow:0 0 14px rgba(34,211,238,.28);
  }
  .cy-wk-btn.none-opt.active{
    background:rgba(100,116,139,.28);border-color:#94A3B8;color:#F1F5F9;box-shadow:none;
  }
  .cy-err{background:rgba(127,29,29,.35);border:1px solid rgba(248,113,113,.45);color:#FECACA;border-radius:9px;padding:9px 12px;font-size:12.5px}

  .cy-rep-card{
    border:1px solid rgba(56,189,248,.22);border-radius:12px;padding:13px 15px;background:rgba(15,23,42,.75);
    display:flex;flex-direction:column;gap:9px;transition:.15s;
  }
  .cy-rep-card:hover{border-color:rgba(34,211,238,.55);background:rgba(15,23,42,.95)}
  .cy-rep-thumbs{display:flex;gap:7px;overflow-x:auto}
  .cy-rep-thumbs img{width:48px;height:70px;object-fit:cover;border-radius:6px;border:1px solid rgba(56,189,248,.3);flex-shrink:0}

  dialog.cy-vmodal{max-width:min(94vw,680px);width:100%;border:1px solid rgba(34,211,238,.45);border-radius:14px;padding:0;overflow:hidden;background:#070D1C;color:#F1F5F9;box-shadow:0 24px 60px rgba(0,0,0,.65)}
  dialog.cy-vmodal::backdrop{background:rgba(2,6,23,.78);backdrop-filter:blur(4px)}
  .cy-vm-head{padding:11px 15px;border-bottom:1px solid rgba(56,189,248,.2);display:flex;align-items:center;gap:8px;background:#0B1325}
  .cy-vm-head b{flex:1;font-size:13.2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#E0F2FE}
  .cy-vm-body{background:#020617;display:flex;justify-content:center}
  .cy-vm-body video{width:100%;max-height:72vh;object-fit:contain;background:#000}

  @media (max-width: 820px){
    .cy-rail{position:fixed;top:0;left:0;bottom:0;z-index:20;transform:translateX(-100%)}
    .cy-rail.open{transform:translateX(0)}
    .cy-mob-btn{display:inline-flex}
    .cy-stream,.cy-dock,.cy-scroll{padding-left:14px;padding-right:14px}
  }

  /* Clean Executive Light Theme (for Client #agent Wide Workbench) */
  body.cy-mode.cy-light-body{background:#F8FAFC!important;color:#0F172A!important}
  .cy-app.cy-light{background:#F8FAFC;color:#0F172A}
  .cy-app.cy-light::before{background-image:none}
  .cy-app.cy-light .cy-rail{background:#FFFFFF;border-right:1px solid #E2E8F0;backdrop-filter:none}
  .cy-app.cy-light .cy-brand{border-bottom:1px solid #E2E8F0}
  .cy-app.cy-light .cy-logo{background:linear-gradient(135deg,#2563EB,#4F46E5);color:#FFFFFF;box-shadow:0 4px 12px rgba(37,99,235,.26)}
  .cy-app.cy-light .cy-brand-name{background:none;-webkit-text-fill-color:#0F172A;color:#0F172A}
  .cy-app.cy-light .cy-brand-sub{color:#64748B}
  .cy-app.cy-light .cy-nav,.cy-app.cy-light .cy-rail-sec{border-bottom:1px solid #E2E8F0}
  .cy-app.cy-light .cy-nav-btn{color:#475569}
  .cy-app.cy-light .cy-nav-btn:hover{background:#F1F5F9;color:#0F172A;border-color:#CBD5E1}
  .cy-app.cy-light .cy-nav-btn.active{background:#EFF6FF;color:#1D4ED8;border-color:#93C5FD;box-shadow:none}
  .cy-app.cy-light .cy-nav-cnt{background:#DBEAFE;color:#1D4ED8;border-color:#93C5FD}
  .cy-app.cy-light .cy-sec-head button{border-color:#CBD5E1;color:#2563EB;background:#FFFFFF}
  .cy-app.cy-light .cy-sec-head button:hover{background:#EFF6FF;color:#1D4ED8}
  .cy-app.cy-light .cy-mod-pill{border-color:#DDD6FE;background:#F5F3FF;color:#4C1D95}
  .cy-app.cy-light .cy-mod-pill:hover{background:#4F46E5;border-color:#4F46E5;color:#FFFFFF}
  .cy-app.cy-light .cy-mod-pill.search-on{border-color:#A7F3D0;background:#ECFDF5;color:#047857}
  .cy-app.cy-light .cy-mod-pill.search-off{border-color:#E2E8F0;background:#F1F5F9;color:#64748B}
  .cy-app.cy-light .cy-wk-row{border-color:#E2E8F0;background:#F8FAFC}
  .cy-app.cy-light .cy-wk-row:hover{border-color:#93C5FD;background:#EFF6FF}
  .cy-app.cy-light .cy-wk-row.ctx-active{border-color:#2563EB;background:#EFF6FF;box-shadow:none}
  .cy-app.cy-light .cy-wk-code{color:#0F172A}
  .cy-app.cy-light .cy-wk-tag{background:#2563EB;color:#FFFFFF}
  .cy-app.cy-light .cy-wk-open{color:#2563EB;border-color:#BFDBFE;background:#FFFFFF}
  .cy-app.cy-light .cy-wk-open:hover{background:#2563EB;color:#FFFFFF;border-color:#2563EB}
  .cy-app.cy-light .cy-rail-foot{border-top:1px solid #E2E8F0;background:#F8FAFC}
  .cy-app.cy-light .cy-user-id{color:#0F172A}
  .cy-app.cy-light .cy-topbar{background:#FFFFFF;border-bottom:1px solid #E2E8F0;backdrop-filter:none}
  .cy-app.cy-light .cy-mob-btn{background:#F8FAFC;border-color:#CBD5E1;color:#0F172A}
  .cy-app.cy-light .cy-top-title{color:#0F172A}
  .cy-app.cy-light .cy-hud-chip{border-color:#BFDBFE;background:#EFF6FF;color:#1D4ED8}
  .cy-app.cy-light .cy-hud-sel{border-color:#CBD5E1!important;background:#FFFFFF!important;color:#0F172A!important}
  .cy-app.cy-light .cy-btn{border-color:#CBD5E1;background:#FFFFFF;color:#334155}
  .cy-app.cy-light .cy-btn:hover:not(:disabled){border-color:#2563EB;color:#2563EB;background:#EFF6FF}
  .cy-app.cy-light .cy-btn.cy-neon{background:#2563EB!important;border-color:#2563EB!important;color:#FFFFFF!important;box-shadow:0 4px 14px rgba(37,99,235,.22)}
  .cy-app.cy-light .cy-btn.cy-neon:hover:not(:disabled){background:#1D4ED8!important}
  .cy-app.cy-light .cy-btn.cy-danger{border-color:#FECACA;background:#FEF2F2;color:#B91C1C}
  .cy-app.cy-light .cy-btn.cy-danger:hover:not(:disabled){background:#FEE2E2;color:#991B1B;border-color:#EF4444}
  .cy-app.cy-light .cy-hero{background:#FFFFFF;border-color:#E2E8F0;box-shadow:0 4px 20px rgba(15,23,42,.05)}
  .cy-app.cy-light .cy-hero-kicker{color:#2563EB}
  .cy-app.cy-light .cy-hero h2{color:#0F172A}
  .cy-app.cy-light .cy-hero p{color:#475569}
  .cy-app.cy-light .cy-pcard{border-color:#E2E8F0;background:#F8FAFC;color:#0F172A}
  .cy-app.cy-light .cy-pcard:hover{border-color:#2563EB;background:#EFF6FF;box-shadow:0 4px 14px rgba(37,99,235,.1)}
  .cy-app.cy-light .cy-pcard b{color:#0F172A}
  .cy-app.cy-light .cy-pcard span{color:#64748B}
  .cy-app.cy-light .cy-plug-strip{border-top-color:#E2E8F0}
  .cy-app.cy-light .cy-q{background:linear-gradient(135deg,#2563EB,#4F46E5);border-color:#2563EB;color:#FFFFFF;box-shadow:0 4px 14px rgba(37,99,235,.18)}
  .cy-app.cy-light .cy-a{background:#FFFFFF;border-color:#E2E8F0;box-shadow:0 4px 16px rgba(15,23,42,.05)}
  .cy-app.cy-light .cy-a-head{color:#64748B}
  .cy-app.cy-light .cy-a-head b{color:#1D4ED8}
  .cy-app.cy-light .cy-pulse{background:#2563EB;box-shadow:none}
  .cy-app.cy-light .cy-steps{background:#F8FAFC;border-color:#E2E8F0;color:#475569}
  .cy-app.cy-light .cy-steps summary{color:#1E293B}
  .cy-app.cy-light .cy-step-list{color:#334155}
  .cy-app.cy-light .cy-md{color:#1E293B}
  .cy-app.cy-light .cy-md h1,.cy-app.cy-light .cy-md h2{color:#1D4ED8;border-bottom-color:#EFF6FF}
  .cy-app.cy-light .cy-md hr{border-top-color:#E2E8F0}
  .cy-app.cy-light .cy-md h3,.cy-app.cy-light .cy-md h4{color:#0F172A}
  .cy-app.cy-light .cy-md strong{color:#0F172A}
  .cy-app.cy-light .cy-md a{color:#2563EB}
  .cy-app.cy-light .cy-md blockquote{border-left-color:#2563EB;background:#EFF6FF;color:#1E3A8A}
  .cy-app.cy-light .cy-md code{background:#F1F5F9;color:#0F172A;border-color:#E2E8F0}
  .cy-app.cy-light .cy-md .cy-tbl-wrap{border-color:#E2E8F0}
  .cy-app.cy-light .cy-md th{background:#F8FAFC;color:#0F172A}
  .cy-app.cy-light .cy-md th,.cy-app.cy-light .cy-md td{border-bottom-color:#E2E8F0}
  .cy-app.cy-light .cy-ref-inline{background:#EFF6FF;border-color:#93C5FD;color:#1D4ED8}
  .cy-app.cy-light .cy-ref-inline:hover{background:#2563EB;color:#FFFFFF}
  .cy-app.cy-light .cy-refs{border-top-color:#E2E8F0}
  .cy-app.cy-light .cy-refs-title{color:#475569}
  .cy-app.cy-light .cy-rcard{border-color:#E2E8F0;background:#F8FAFC}
  .cy-app.cy-light .cy-rcard:hover{border-color:#2563EB;background:#EFF6FF}
  .cy-app.cy-light .cy-rname{color:#0F172A}
  .cy-app.cy-light .cy-rmeta{color:#475569}
  .cy-app.cy-light .cy-rplay{background:rgba(15,23,42,.82);color:#FFFFFF}
  .cy-app.cy-light .cy-dock{background:#FFFFFF;border-top:1px solid #E2E8F0;backdrop-filter:none}
  .cy-app.cy-light .cy-attach{background:#EFF6FF;border-color:#BFDBFE;color:#1E3A8A}
  .cy-app.cy-light .cy-in-box{background:#FFFFFF;border-color:#CBD5E1;box-shadow:none}
  .cy-app.cy-light .cy-in-box:focus-within{border-color:#2563EB;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
  .cy-app.cy-light .cy-textarea{color:#0F172A!important}
  .cy-app.cy-light .cy-panel{background:#FFFFFF;border-color:#E2E8F0;box-shadow:0 4px 16px rgba(15,23,42,.04)}
  .cy-app.cy-light .cy-panel strong{color:#0F172A!important}
  .cy-app.cy-light .cy-drop{border-color:#93C5FD;background:#F8FAFF}
  .cy-app.cy-light .cy-drop:hover,.cy-app.cy-light .cy-drop.dragover{border-color:#2563EB;background:#EFF6FF;box-shadow:none}
  .cy-app.cy-light .cy-drop b{color:#1D4ED8}
  .cy-app.cy-light .cy-drop span{color:#64748B}
  .cy-app.cy-light .cy-vitem{border-color:#E2E8F0;background:#F8FAFC}
  .cy-app.cy-light .cy-vnum{background:#2563EB}
  .cy-app.cy-light .cy-fin,.cy-app.cy-light .cy-fta{border-color:#CBD5E1!important;background:#FFFFFF!important;color:#0F172A!important}
  .cy-app.cy-light .cy-fin:focus,.cy-app.cy-light .cy-fta:focus{border-color:#2563EB!important;box-shadow:0 0 0 2px rgba(37,99,235,.12)!important}
  .cy-app.cy-light .cy-lbl{color:#334155}
  .cy-app.cy-light .cy-wk-btn{border-color:#CBD5E1;background:#F8FAFC;color:#334155}
  .cy-app.cy-light .cy-wk-btn:hover{border-color:#2563EB;color:#1D4ED8;background:#EFF6FF}
  .cy-app.cy-light .cy-wk-btn.active{background:#2563EB;border-color:#2563EB;color:#FFFFFF;box-shadow:none}
  .cy-app.cy-light .cy-wk-btn.none-opt.active{background:#475569;border-color:#475569;color:#FFFFFF}
  .cy-app.cy-light .cy-err{background:#FEF2F2;border-color:#FECACA;color:#B91C1C}
  .cy-app.cy-light .cy-rep-card{border-color:#E2E8F0;background:#F8FAFC}
  .cy-app.cy-light .cy-rep-card:hover{border-color:#93C5FD;background:#FFFFFF}
  .cy-app.cy-light #cyCmpStatus{color:#475569!important}
  `;

  function renderMd(md, refMap) {
    const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
    let html = "";
    let inList = "";
    let tbl = [];
    const flushList = () => { if (inList) { html += `</${inList}>`; inList = ""; } };
    const fmtInline = (s) => {
      let t = esc(s);
      t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
      t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
      t = t.replace(/\[([a-f0-9]{8,32})\]/gi, (m, code) => {
        const key = code.slice(0, 8).toLowerCase();
        if (refMap && refMap[key]) {
          return `<button type="button" class="cy-ref-inline" data-cy-md5="${esc(key)}" title="点击播放原视频">▶ ${esc(key)}</button>`;
        }
        return m;
      });
      return t;
    };
    const flushTbl = () => {
      if (!tbl.length) return;
      const rows = tbl.map((r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      const hasSep = rows.length > 1 && rows[1].every((c) => /^:?-+:?$/.test(c));
      const head = hasSep ? rows[0] : null;
      const bodyRows = hasSep ? rows.slice(2) : rows;
      html += '<div class="cy-tbl-wrap"><table>';
      if (head) html += "<thead><tr>" + head.map((c) => `<th>${fmtInline(c)}</th>`).join("") + "</tr></thead>";
      html += "<tbody>" + bodyRows.map((r) => "<tr>" + r.map((c) => `<td>${fmtInline(c)}</td>`).join("") + "</tr>").join("") + "</tbody></table></div>";
      tbl = [];
    };

    for (const ln of lines) {
      if (/^\s*\|.+\|\s*$/.test(ln)) { flushList(); tbl.push(ln.trim()); continue; }
      flushTbl();
      if (/^\s*[-*_]{3,}\s*$/.test(ln)) { flushList(); html += "<hr>"; continue; }
      const h = ln.match(/^(#{1,4})\s+(.+)$/);
      if (h) { flushList(); const lv = h[1].length; html += `<h${lv}>${fmtInline(h[2])}</h${lv}>`; continue; }
      const bq = ln.match(/^>\s?(.*)$/);
      if (bq) { flushList(); html += `<blockquote>${fmtInline(bq[1])}</blockquote>`; continue; }
      const ul = ln.match(/^\s*[-*•]\s+(.+)$/);
      if (ul) {
        if (inList !== "ul") { flushList(); inList = "ul"; html += "<ul>"; }
        html += `<li>${fmtInline(ul[1])}</li>`; continue;
      }
      const ol = ln.match(/^\s*\d+\.\s+(.+)$/);
      if (ol) {
        if (inList !== "ol") { flushList(); inList = "ol"; html += "<ol>"; }
        html += `<li>${fmtInline(ol[1])}</li>`; continue;
      }
      if (!ln.trim()) { flushList(); continue; }
      flushList();
      html += `<p>${fmtInline(ln)}</p>`;
    }
    flushList();
    flushTbl();
    return html;
  }

  function compressImageFile(file, maxDim = 1024, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("图片读取失败"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("图片解析失败"));
        img.onload = () => {
          let w = img.width, h = img.height;
          if (Math.max(w, h) > maxDim) {
            const r = maxDim / Math.max(w, h);
            w = Math.round(w * r);
            h = Math.round(h * r);
          }
          const cv = document.createElement("canvas");
          cv.width = w; cv.height = h;
          cv.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function isFrameDark(ctx2d, w, h) {
    try {
      const data = ctx2d.getImageData(0, 0, w, h).data;
      let sum = 0, cnt = 0;
      const stepX = Math.max(1, Math.floor(w / 10));
      const stepY = Math.max(1, Math.floor(h / 10));
      for (let y = 0; y < h; y += stepY) {
        for (let x = 0; x < w; x += stepX) {
          const i = (y * w + x) * 4;
          sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          cnt++;
        }
      }
      return cnt > 0 && (sum / cnt) < 12;
    } catch { return false; }
  }

  function extractVideoKeyframes(file) {
    if (file.type && file.type.startsWith("image/")) {
      return compressImageFile(file, 460, 0.76).then((u) => ({ duration_sec: 0, frames: [u] }));
    }
    return new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(file);
      const vid = document.createElement("video");
      vid.muted = true; vid.playsInline = true; vid.preload = "auto"; vid.crossOrigin = "anonymous";
      let done = false;
      const cleanup = () => {
        try { vid.pause(); vid.removeAttribute("src"); vid.load(); } catch (_) {}
        URL.revokeObjectURL(objUrl);
      };
      const fail = (msg) => { if (done) return; done = true; cleanup(); reject(new Error(msg)); };
      const timer = setTimeout(() => fail("视频解码超时（建议标准 MP4 H.264）"), 25000);

      const seekAndDraw = async (t, cv, ctx2d, cw, ch) => {
        await new Promise((resSeek) => {
          let settled = false;
          const finish = () => { if (!settled) { settled = true; resSeek(); } };
          const st = setTimeout(finish, 3500);
          vid.onseeked = () => {
            clearTimeout(st);
            requestAnimationFrame(() => setTimeout(finish, 60));
          };
          try { vid.currentTime = t; } catch (_) { clearTimeout(st); finish(); }
        });
        ctx2d.drawImage(vid, 0, 0, cw, ch);
        return { dark: isFrameDark(ctx2d, cw, ch), url: cv.toDataURL("image/jpeg", 0.74) };
      };

      vid.onerror = () => { clearTimeout(timer); fail("浏览器无法解码该视频格式（建议 MP4/MOV/WebM）"); };
      let started = false;
      const runExtract = async () => {
        if (started) return;
        started = true;
        try {
          const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 5;
          const rawTimes = dur <= 1.8
            ? [0.15, dur * 0.5, Math.max(0.15, dur - 0.15)]
            : [
                Math.min(0.8, dur * 0.08),
                Math.min(2.6, dur * 0.22),
                dur * 0.44,
                dur * 0.68,
                Math.max(dur * 0.86, dur - 0.6),
              ];
          const uniq = [];
          for (const t of rawTimes) {
            const ct = Math.max(0.05, Math.min(dur - 0.08, t));
            if (!uniq.length || Math.abs(ct - uniq[uniq.length - 1]) >= 0.25) uniq.push(ct);
          }
          const vw = vid.videoWidth || 480, vh = vid.videoHeight || 854, maxDim = 440;
          let cw = vw, ch = vh;
          if (Math.max(cw, ch) > maxDim) {
            const r = maxDim / Math.max(cw, ch);
            cw = Math.max(120, Math.round(cw * r));
            ch = Math.max(120, Math.round(ch * r));
          }
          const cv = document.createElement("canvas");
          cv.width = cw; cv.height = ch;
          const ctx2d = cv.getContext("2d", { willReadFrequently: true });
          const frames = [];
          for (const t of uniq) {
            let shot = await seekAndDraw(t, cv, ctx2d, cw, ch);
            // 自动跳过片头/转场/片尾黑场帧，自动微调抓真实有效画面
            if (shot.dark && dur > 1.5) {
              const deltas = t > dur * 0.7 ? [-0.6, -1.4, -2.4] : [0.55, 1.25, 2.2];
              for (const delta of deltas) {
                const nt = Math.max(0.08, Math.min(dur - 0.1, t + delta));
                if (Math.abs(nt - vid.currentTime) < 0.03) continue;
                const retry = await seekAndDraw(nt, cv, ctx2d, cw, ch);
                if (!retry.dark) { shot = retry; break; }
              }
            }
            frames.push(shot.url);
          }
          clearTimeout(timer); done = true; cleanup();
          resolve({ duration_sec: dur, frames });
        } catch (err) { clearTimeout(timer); fail(err && err.message ? err.message : "抽帧失败"); }
      };
      vid.onloadeddata = runExtract;
      vid.onloadedmetadata = () => setTimeout(runExtract, 450);
      vid.src = objUrl;
    });
  }

  function downloadMd(filename, content) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  function copyText(txt, btn) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        if (!btn) return;
        const old = btn.textContent;
        btn.textContent = "✓ 已复制";
        setTimeout(() => { btn.textContent = old; }, 1500);
      }, () => {});
    }
  }

  window.mountCyberHarness = function mountCyberHarness(opts) {
    if (window.__STMC_CYBER_HARNESS__) {
      if (opts && opts.initialView && typeof window.__STMC_CYBER_SWITCH__ === "function") {
        window.__STMC_CYBER_SWITCH__(opts.initialView);
      }
      return;
    }
    window.__STMC_CYBER_HARNESS__ = true;

    const account = String(opts.account || "unknown");
    const label = String(opts.label || account);
    const endpoint = String(opts.agentEndpoint || "/api/vip/harness").trim();
    const uploadCompareEndpoint = String(
      opts.uploadCompareEndpoint || (!opts.internalMode && endpoint.startsWith("/api/vip-agent") ? "/api/vip-agent/upload-compare" : "")
    ).trim();
    const agentToken = String(opts.agentToken || "").trim();
    const isInternal = Boolean(opts.internalMode);
    const isLight = String(opts.theme || (isInternal ? "cyber" : "light")) === "light";
    const weeks = Array.isArray(opts.weeks) ? opts.weeks : [];
    const onLogout = typeof opts.onLogout === "function" ? opts.onLogout : () => { location.href = "/dashboard/home.html"; };
    const onBackToPortal = typeof opts.onBackToPortal === "function" ? opts.onBackToPortal : null;
    const weekLinkHref = (w) => isInternal ? (`/历史周报/${encodeURIComponent(w)}/site/index.html`) : (`./${encodeURIComponent(w)}/index.html`);

    let sessionId = "";
    try {
      sessionId = sessionStorage.getItem("stmc_vip_qa_sid") || "";
      if (!sessionId) {
        sessionId = "cy_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem("stmc_vip_qa_sid", sessionId);
      }
    } catch { sessionId = "cy_" + Date.now().toString(36); }

    let st = document.getElementById("cyHarnessStyle");
    if (!st) {
      st = document.createElement("style");
      st.id = "cyHarnessStyle";
      st.textContent = CYBER_CSS;
      document.head.appendChild(st);
    }
    document.body.classList.add("cy-mode");
    if (isLight) document.body.classList.add("cy-light-body");
    else document.body.classList.remove("cy-light-body");

    const state = {
      view: "chat",
      period: weeks[0] || "",
      comparePeriod: weeks[0] || "",
      compareIncludeBench: weeks.length > 0,
      busy: false,
      history: [],
      refMap: {},
      pendingImage: "",
      focusReportId: 0,
      focusReportTitle: "",
      plugins: [],
      searchEngine: { enabled: true, provider: "duckduckgo", provider_label: "DuckDuckGo" },
      compareItems: [],
      compareBusy: false,
      reportsList: [],
      activeReport: null,
    };

    async function postAgent(payload) {
      const headers = { "Content-Type": "application/json" };
      if (!isInternal && agentToken) headers["X-Agent-Token"] = agentToken;
      const bodyObj = isInternal
        ? payload
        : Object.assign({ account, label, agent_token: agentToken }, payload);
      const resp = await fetch(endpoint, {
        method: "POST",
        credentials: isInternal ? "same-origin" : "omit",
        headers,
        body: JSON.stringify(bodyObj),
      });
      const data = await resp.json().catch(() => ({ ok: false, error: "HTTP " + resp.status }));
      if (!resp.ok || !data.ok) throw new Error(data.error || ("请求失败 (" + resp.status + ")"));
      return data;
    }

    const app = document.createElement("div");
    app.id = "cyHarnessRoot";
    app.className = "cy-app" + (isLight ? " cy-light" : "");
    app.innerHTML = `
      <aside class="cy-rail" id="cyRail">
        <div class="cy-brand">
          <div class="cy-logo">${SPARK_SVG}</div>
          <div class="cy-brand-txt">
            <div class="cy-brand-name">${isLight ? "AI AGENT 工作台" : "DEEPSEEK HARNESS"}</div>
            <div class="cy-brand-sub"><span class="cy-dot"></span><span id="cyModelTag">V4.1-FLASH · 1M</span></div>
          </div>
        </div>

        <nav class="cy-nav" id="cyNav">
          <button type="button" class="cy-nav-btn active" data-view="chat"><span>⚡</span><span>Harness 对话终端</span></button>
          <button type="button" class="cy-nav-btn" data-view="compare"><span>⚖️</span><span>批量视频对比实验室</span></button>
          <button type="button" class="cy-nav-btn" data-view="reports"><span>📚</span><span>专属对比报告库</span><span class="cy-nav-cnt" id="cyRepCnt">0</span></button>
        </nav>

        <div class="cy-rail-sec">
          <div class="cy-sec-head">
            <span>LIVE MODULES & PLUGINS</span>
            <button type="button" id="cySyncPlugBtn">↻ 同步</button>
          </div>
          <div class="cy-mod-list" id="cyModList">
            <span class="cy-mod-pill search-on">⏳ 同步插件池...</span>
          </div>
        </div>

        <div style="padding:10px 12px 4px;display:flex;justify-content:space-between;align-items:center">
          <span style="font-family:ui-monospace,Menlo,monospace;font-size:10.5px;letter-spacing:.7px;color:#64748B">ENCRYPTED REPORTS (${weeks.length})</span>
          <span style="font-size:10px;color:#475569">点期数切上下文</span>
        </div>
        <div class="cy-weeks-wrap" id="cyWeeksWrap"></div>

        <div class="cy-rail-foot">
          <div class="cy-user-id">${esc(label)}<small>${esc(account)} · ${isInternal ? "STMC INTERNAL" : "AES-256-GCM"}</small></div>
          <button type="button" class="cy-btn cy-sm" id="cyLogoutBtn">${isInternal ? "← 首页" : "退出"}</button>
        </div>
      </aside>

      <main class="cy-main">
        <header class="cy-topbar">
          <button type="button" class="cy-mob-btn" id="cyMobBtn">☰</button>
          <div class="cy-top-title">
            <span id="cyTopTitle">${isLight ? "✦ AI Agent 多模态工作台" : "⚡ DeepSeek Multimodal Harness"}</span>
            <span class="cy-hud-chip" id="cySearchHud">🌐 SEARCH: SYNCING</span>
          </div>
          ${onBackToPortal ? '<button type="button" class="cy-btn cy-sm" id="cyBackPortalBtn">← 返回周报入口</button>' : ""}
          ${isInternal ? '<a class="cy-btn cy-sm" href="/dashboard/vip-share.html#harnessCard" title="管理热插拔插件与联网搜索引擎">🧩 插件/搜索配置</a>' : ""}
          <select id="cyPeriodSel" class="cy-hud-sel" title="切换 Harness 当前分析的周报期数"></select>
          <button type="button" class="cy-btn cy-sm" id="cyClearChatBtn">清空对话</button>
        </header>

        <!-- View 1: Chat Terminal -->
        <section class="cy-view active" id="cyViewChat">
          <div class="cy-stream" id="cyStream">
            <div class="cy-stream-inner" id="cyStreamInner">
              <div class="cy-hero">
                <div class="cy-hero-kicker">STMC NEURAL TERMINAL // DEEPSEEK-V4.1-FLASH HARNESS</div>
                <h2>欢迎接入，${esc(label)}</h2>
                <p>已挂载全量加密周报数据、剧情标 v4.0、多模态关键帧视觉拆解、月度方法论、实时联网搜索及热插拔专家插件。点击回答里的 <code>▶ MD5</code> 可直接播放原片；左侧可随时切换任意历史周报期数或进入 <b>批量视频对比实验室</b>。</p>
                <div class="cy-prompts">
                  <button type="button" class="cy-pcard" data-q="本周消耗 Top 5 素材有什么共同点？请列出 MD5、核心指标和前3秒钩子">
                    <b>🔥 本期消耗 Top 5 拆解</b>
                    <span>提取头部素材共性钩子与可播放原片</span>
                  </button>
                  <button type="button" class="cy-pcard" data-q="总结本期剧情类素材里最容易起量的前 3 个细分套路并举例说明">
                    <b>🎬 剧情标 v4.0 爆款套路</b>
                    <span>按 6 大类剧情标签定位高转化剧本公式</span>
                  </button>
                  <button type="button" class="cy-pcard" data-q="对比本期品牌与非品牌跑量素材的核心数据与开篇差异，并给 2 条可执行改编建议">
                    <b>⚖️ 品牌 vs 非品牌聚合对比</b>
                    <span>调用确定性聚合工具精确对比 CTR/CVR/消耗</span>
                  </button>
                  <button type="button" class="cy-pcard" data-q="请联网搜索近期美妆护肤短视频信息流广告的最新爆款趋势，并结合本期周报给出下周测片建议">
                    <b>🌐 联网热点 × 周报趋势</b>
                    <span>调用实时搜索引擎抓取外部最新行业动向</span>
                  </button>
                </div>
                <div class="cy-plug-strip" id="cyHeroPlugs"></div>
              </div>
            </div>
          </div>

          <div class="cy-dock">
            <div class="cy-dock-inner">
              <div class="cy-attach" id="cyAttachBar">
                <img id="cyAttachThumb" alt="">
                <span id="cyAttachText" style="flex:1"></span>
                <button type="button" class="cy-btn cy-sm" id="cyAttachClear">移除</button>
              </div>
              <div class="cy-in-box">
                <input type="file" id="cyImgInput" accept="image/*" style="display:none">
                <button type="button" class="cy-btn" id="cyImgBtn" title="上传素材截图进行多模态视觉诊断（也支持 Ctrl+V 直接粘贴）" style="height:40px;padding:0 11px">🖼️</button>
                <textarea id="cyInput" class="cy-textarea" rows="1" placeholder="向 DeepSeek Harness 发出指令（支持数据对比、多模态看帧、联网搜索、插件脚本改写，或 Ctrl+V 粘贴截图）..."></textarea>
                <button type="button" class="cy-btn cy-neon" id="cySendBtn" style="height:40px;padding:0 18px">⚡ 发送</button>
              </div>
              <div class="cy-dock-hint">
                <span>ENTER 发送 · SHIFT+ENTER 换行 · CTRL+V 粘贴截图</span>
                <span id="cyFootStat">HARNESS READY</span>
              </div>
            </div>
          </div>
        </section>

        <!-- View 2: Batch Video Comparison Lab -->
        <section class="cy-view" id="cyViewCompare">
          <div class="cy-scroll">
            <div class="cy-panel">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <strong style="font-size:15.5px;color:#F8FAFC">⚖️ 批量视频对比实验室 · 内部同款 Skill</strong>
                <span class="cy-hud-chip">${uploadCompareEndpoint ? "🎙️ 画面5帧 + 音轨逐字台词双模态 · 上海直连" : "本地抽帧 5帧/条（自动跳过黑场）· 自动入专属库"}</span>
              </div>
              <div style="font-size:12.5px;color:#94A3B8">
                ${uploadCompareEndpoint
                  ? "一次拖入或选择 <b>2~10 条</b> 自有视频（MP4 / MOV / WebM）或分镜图。上海服务器将通过 <b>ffmpeg 精准抽 5 帧有效关键画面（自动跳过黑场）+ 本地语音识别转写完整逐字口播台词</b>，交由 DeepSeek-V4.1-Flash 多模态引擎结合画面与台词输出完整横向报告，并永久存入你的专属加密报告库。"
                  : "一次拖入或选择 <b>2~10 条</b> 自有视频（MP4 / MOV / WebM）或分镜图。浏览器本地自动按时间顺序抽取 5 帧有效关键画面（自动避开片头黑场），由 DeepSeek-V4.1-Flash 多模态引擎严格按照内部对比分析 Skill 输出完整横向报告，并永久存入你的专属加密报告库。"}
              </div>
              <input type="file" id="cyVidInput" accept="video/*,image/*" multiple style="display:none">
              <div class="cy-drop" id="cyVidDrop">
                <b>📁 点击选择或拖拽 2~10 条自有视频 / 图片到此处</b>
                <span>${uploadCompareEndpoint ? "支持 MP4 / MOV / WebM 原片直传（含 HEVC/H.265）· 自动听台词 + 看分镜 · 按账号严格隔离" : "支持多选批量上传 · 零大文件上传等待 · 数据按账号严格隔离"}</span>
              </div>
              <div id="cyVidList" style="display:flex;flex-direction:column;gap:9px"></div>
            </div>

            <div class="cy-panel">
              <div>
                <label class="cy-lbl" for="cyCmpTitle">报告标题</label>
                <input type="text" id="cyCmpTitle" class="cy-fin" placeholder="例如：12月面霜3条测试素材横向对比">
              </div>
              <div>
                <label class="cy-lbl" for="cyCmpDims">对比分析维度（每项独立章节横向拆解）</label>
                <textarea id="cyCmpDims" class="cy-fta" rows="5">${esc(DEFAULT_DIMENSIONS)}</textarea>
              </div>
              <div>
                <label class="cy-lbl">📅 选择对标的周报期数（点击按钮切换，AI 会在改版建议中对标该期大盘 Top 5 素材）</label>
                <div class="cy-wk-picker" id="cyBenchWeeksBar"></div>
              </div>
              <div style="display:flex;gap:9px;align-items:center;flex-wrap:wrap">
                <button type="button" class="cy-btn cy-neon" id="cyRunCmpBtn" style="padding:9px 18px;font-size:13px" disabled>🚀 启动多模态对比分析</button>
                <button type="button" class="cy-btn" id="cyClearCmpBtn">清空队列</button>
                <span id="cyCmpStatus" style="font-size:12px;color:#7DD3FC">请至少上传 2 条视频/素材</span>
              </div>
            </div>

            <div id="cyCmpResultBox" class="cy-panel" style="display:none"></div>
          </div>
        </section>

        <!-- View 3: Personal Report Vault -->
        <section class="cy-view" id="cyViewReports">
          <div class="cy-scroll">
            <div class="cy-panel">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <div>
                  <strong style="font-size:15.5px;color:#F8FAFC">📚 我的专属对比报告库</strong>
                  <div style="font-size:12px;color:#94A3B8">账号 ${esc(label)} (${esc(account)}) 独立存储，跨账号完全隔离</div>
                </div>
                <div style="display:flex;gap:7px">
                  <button type="button" class="cy-btn cy-sm cy-neon" id="cyNewCmpBtn">＋ 新建视频对比</button>
                  <button type="button" class="cy-btn cy-sm" id="cyRefreshRepBtn">↻ 刷新</button>
                </div>
              </div>
              <div id="cyReportsBody" style="display:flex;flex-direction:column;gap:10px"></div>
            </div>
          </div>
        </section>
      </main>
    `;

    const modal = document.createElement("dialog");
    modal.id = "cyHarnessModal";
    modal.className = "cy-vmodal";
    modal.innerHTML = `
      <div class="cy-vm-head">
        <b id="cyVmTitle">素材原视频</b>
        <a id="cyVmOpen" class="cy-btn cy-sm" href="#" target="_blank" rel="noopener">新窗口打开 ↗</a>
        <button type="button" class="cy-btn cy-sm" id="cyVmClose">关闭</button>
      </div>
      <div class="cy-vm-body"><video id="cyVmVideo" controls playsinline preload="metadata"></video></div>
    `;

    // For internal standalone page replace body; for client portal overlay cleanly so user can switch back to portal
    if (onBackToPortal) {
      document.body.append(app, modal);
    } else {
      document.body.innerHTML = "";
      document.body.append(app, modal);
    }

    function unmountSelf() {
      app.remove();
      modal.remove();
      document.body.classList.remove("cy-mode", "cy-light-body");
      window.__STMC_CYBER_HARNESS__ = false;
      window.__STMC_CYBER_SWITCH__ = null;
    }
    window.unmountCyberHarness = unmountSelf;
    if (onBackToPortal) {
      app.querySelector("#cyBackPortalBtn")?.addEventListener("click", () => {
        unmountSelf();
        onBackToPortal();
      });
    }

    const rail = app.querySelector("#cyRail");
    const streamEl = app.querySelector("#cyStream");
    const streamInner = app.querySelector("#cyStreamInner");
    const inputEl = app.querySelector("#cyInput");
    const sendBtn = app.querySelector("#cySendBtn");
    const attachBar = app.querySelector("#cyAttachBar");
    const attachThumb = app.querySelector("#cyAttachThumb");
    const attachText = app.querySelector("#cyAttachText");
    const imgInput = app.querySelector("#cyImgInput");
    const periodSel = app.querySelector("#cyPeriodSel");
    const weeksWrap = app.querySelector("#cyWeeksWrap");
    const modList = app.querySelector("#cyModList");
    const heroPlugs = app.querySelector("#cyHeroPlugs");
    const searchHud = app.querySelector("#cySearchHud");
    const footStat = app.querySelector("#cyFootStat");

    const vidInput = app.querySelector("#cyVidInput");
    const vidDrop = app.querySelector("#cyVidDrop");
    const vidList = app.querySelector("#cyVidList");
    const cmpTitle = app.querySelector("#cyCmpTitle");
    const cmpDims = app.querySelector("#cyCmpDims");
    const benchWeeksBar = app.querySelector("#cyBenchWeeksBar");
    const runCmpBtn = app.querySelector("#cyRunCmpBtn");
    const cmpStatus = app.querySelector("#cyCmpStatus");
    const cmpResultBox = app.querySelector("#cyCmpResultBox");
    const repCntEl = app.querySelector("#cyRepCnt");
    const reportsBody = app.querySelector("#cyReportsBody");

    function renderBenchWeekButtons() {
      const btns = weeks.map((w) => {
        const active = state.compareIncludeBench && state.comparePeriod === w;
        return `<button type="button" class="cy-wk-btn${active ? " active" : ""}" data-bench-wk="${esc(w)}">${active ? "✦ " : ""}${esc(w)} 期</button>`;
      });
      btns.push(`<button type="button" class="cy-wk-btn none-opt${!state.compareIncludeBench ? " active" : ""}" data-bench-wk="__none__">🚫 不对标周报（仅对比自有视频）</button>`);
      benchWeeksBar.innerHTML = btns.join("");
    }
    benchWeeksBar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-bench-wk]");
      if (!b) return;
      const val = b.getAttribute("data-bench-wk");
      if (val === "__none__") {
        state.compareIncludeBench = false;
      } else {
        state.compareIncludeBench = true;
        state.comparePeriod = val;
      }
      renderBenchWeekButtons();
    });

    function renderWeeks() {
      periodSel.innerHTML = weeks.length
        ? weeks.map((w) => `<option value="${esc(w)}"${w === state.period ? " selected" : ""}>上下文: ${esc(w)} 期</option>`).join("")
        : '<option value="">无已授权期数</option>';
      weeksWrap.innerHTML = weeks.map((w) => `
        <div class="cy-wk-row${w === state.period ? " ctx-active" : ""}">
          <button type="button" class="cy-wk-sel" data-pick-wk="${esc(w)}" title="设为 Harness 分析上下文">
            <span class="cy-wk-code">${esc(w)}${w === state.period ? '<span class="cy-wk-tag">CTX</span>' : ""}</span>
          </button>
          <a class="cy-wk-open" href="${weekLinkHref(w)}" target="_blank" rel="noopener">周报 ↗</a>
        </div>
      `).join("");
      renderBenchWeekButtons();
    }
    renderWeeks();

    periodSel.onchange = () => { state.period = periodSel.value; renderWeeks(); };
    weeksWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-wk]");
      if (btn) { state.period = btn.getAttribute("data-pick-wk"); renderWeeks(); }
    });

    function switchView(v) {
      state.view = v;
      rail.classList.remove("open");
      app.querySelectorAll(".cy-nav-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-view") === v));
      app.querySelector("#cyViewChat").classList.toggle("active", v === "chat");
      app.querySelector("#cyViewCompare").classList.toggle("active", v === "compare");
      app.querySelector("#cyViewReports").classList.toggle("active", v === "reports");
      const titles = {
        chat: isLight ? "✦ AI Agent 多模态对话" : "⚡ DeepSeek Multimodal Harness",
        compare: "⚖️ 批量视频对比实验室",
        reports: "📚 我的专属对比报告库",
      };
      app.querySelector("#cyTopTitle").textContent = titles[v] || titles.chat;
      app.querySelector("#cyClearChatBtn").style.display = v === "chat" ? "" : "none";
      if (v === "reports") loadMyReports(false);
      if (v === "chat") setTimeout(() => inputEl.focus(), 60);
    }
    window.__STMC_CYBER_SWITCH__ = switchView;

    app.querySelector("#cyNav").addEventListener("click", (e) => {
      const b = e.target.closest(".cy-nav-btn[data-view]");
      if (b) switchView(b.getAttribute("data-view"));
    });
    app.querySelector("#cyMobBtn").onclick = () => rail.classList.toggle("open");
    app.querySelector("#cyLogoutBtn").onclick = onLogout;

    async function syncClientConfig() {
      try {
        const res = await postAgent({ action: "client_config" });
        state.plugins = Array.isArray(res.plugins) ? res.plugins : [];
        state.searchEngine = res.search_engine || { enabled: false, provider: "", provider_label: "未开启" };
        if (res.model) app.querySelector("#cyModelTag").textContent = `${String(res.model).toUpperCase()} · 1M`;
        const se = state.searchEngine;
        searchHud.textContent = se.enabled ? `🌐 SEARCH: ${String(se.provider || "ON").toUpperCase()}` : "🌐 SEARCH: OFF";
        footStat.textContent = `${(res.builtin_tools || []).length} BUILTIN TOOLS · ${state.plugins.length} LIVE PLUGINS`;

        const pills = [];
        pills.push(`<span class="cy-mod-pill ${se.enabled ? "search-on" : "search-off"}">${se.enabled ? "🌐 " + esc(se.provider_label || se.provider) : "🌐 联网搜索已关闭"}</span>`);
        state.plugins.forEach((p) => {
          if (p.id === "internal_compare_skill") {
            pills.push(`<button type="button" class="cy-mod-pill" data-open-cmp="1" title="${esc(p.description)}">⚖️ ${esc(p.trigger_chip || p.name)}</button>`);
          } else {
            const prompt = p.prompt_example || `请启用「${p.name}」插件分析本期周报`;
            pills.push(`<button type="button" class="cy-mod-pill" data-plug-id="${esc(p.id)}" data-q="${esc(prompt)}" title="${esc(p.description)}">🧩 ${esc(p.trigger_chip || p.name)}</button>`);
          }
        });
        modList.innerHTML = pills.join("");
        heroPlugs.innerHTML = `<span style="font-size:11px;color:#64748B;font-family:ui-monospace,Menlo,monospace">LIVE PLUGINS:</span>` + pills.join("");
      } catch (err) {
        modList.innerHTML = `<span class="cy-mod-pill search-off">同步失败</span>`;
      }
    }
    app.querySelector("#cySyncPlugBtn").onclick = syncClientConfig;

    function updateAttachUI() {
      if (state.pendingImage || state.focusReportId) {
        attachBar.classList.add("show");
        attachThumb.style.display = state.pendingImage ? "block" : "none";
        if (state.pendingImage) attachThumb.src = state.pendingImage;
        const parts = [];
        if (state.focusReportId) parts.push(`已载入对比报告 #${state.focusReportId}《${state.focusReportTitle}》`);
        if (state.pendingImage) parts.push("已附带截图（多模态视觉诊断）");
        attachText.textContent = parts.join(" · ");
      } else {
        attachBar.classList.remove("show");
      }
    }
    app.querySelector("#cyAttachClear").onclick = () => {
      state.pendingImage = ""; state.focusReportId = 0; state.focusReportTitle = "";
      updateAttachUI();
    };
    app.querySelector("#cyClearChatBtn").onclick = () => {
      if (state.busy) return;
      state.history = []; state.pendingImage = ""; state.focusReportId = 0; state.focusReportTitle = "";
      updateAttachUI();
      streamInner.querySelectorAll(".cy-msg").forEach((n) => n.remove());
    };

    app.querySelector("#cyImgBtn").onclick = () => imgInput.click();
    imgInput.onchange = async () => {
      const f = imgInput.files && imgInput.files[0];
      imgInput.value = "";
      if (!f) return;
      try { state.pendingImage = await compressImageFile(f); updateAttachUI(); }
      catch (err) { alert(err.message || "图片处理失败"); }
    };
    inputEl.addEventListener("paste", async (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const it of items) {
        if (it.type && it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) { try { state.pendingImage = await compressImageFile(f); updateAttachUI(); } catch (_) {} }
        }
      }
    });

    function openVideoModal(md5Key) {
      const ref = state.refMap[md5Key.slice(0, 8).toLowerCase()];
      if (!ref) return;
      const vurl = safeUrl(ref.video_url);
      if (!vurl) return;
      modal.querySelector("#cyVmTitle").textContent = `${ref.name} [${ref.md5_8}]`;
      modal.querySelector("#cyVmOpen").href = vurl;
      const vid = modal.querySelector("#cyVmVideo");
      vid.src = vurl;
      if (typeof modal.showModal === "function") modal.showModal();
      else window.open(vurl, "_blank", "noopener");
    }
    modal.querySelector("#cyVmClose").onclick = () => {
      const vid = modal.querySelector("#cyVmVideo");
      vid.pause(); vid.removeAttribute("src"); vid.load();
      modal.close();
    };
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.querySelector("#cyVmClose").click(); });

    app.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-cmp]")) { switchView("compare"); return; }
      const qBtn = e.target.closest("[data-q]");
      if (qBtn) {
        switchView("chat");
        askQuestion(qBtn.getAttribute("data-q"), qBtn.getAttribute("data-plug-id") || "");
        return;
      }
      const refBtn = e.target.closest("[data-cy-md5]");
      if (refBtn) { openVideoModal(refBtn.getAttribute("data-cy-md5")); return; }
    });

    async function askQuestion(rawQ, pluginId) {
      const q = String(rawQ != null ? rawQ : inputEl.value).trim();
      if (!q || state.busy) return;
      state.busy = true; sendBtn.disabled = true; inputEl.value = "";
      const imgData = state.pendingImage;
      const focusRepId = state.focusReportId;
      const focusRepTitle = state.focusReportTitle;
      state.pendingImage = "";
      updateAttachUI();

      const msgWrap = document.createElement("div");
      msgWrap.className = "cy-msg";
      const qEl = document.createElement("div");
      qEl.className = "cy-q";
      const pref = [focusRepId ? `[报告 #${focusRepId}]` : "", pluginId ? `[插件:${pluginId}]` : ""].filter(Boolean).join(" ");
      qEl.textContent = (pref ? pref + " " : "") + q;
      if (imgData) { const im = document.createElement("img"); im.src = imgData; qEl.appendChild(im); }

      const aEl = document.createElement("div");
      aEl.className = "cy-a";
      aEl.innerHTML = `<div class="cy-a-head"><span class="cy-pulse"></span><span>DEEPSEEK HARNESS 正在调度工具 / 搜索引擎 / 插件进行多模态推理…</span></div>`;
      msgWrap.append(qEl, aEl);
      streamInner.appendChild(msgWrap);
      streamEl.scrollTop = streamEl.scrollHeight;

      try {
        const data = await postAgent({
          action: "chat",
          period: state.period || "portal",
          page: "cyber_harness",
          session_id: sessionId,
          question: q,
          focus_report_id: focusRepId || undefined,
          plugin_id: pluginId || undefined,
          image_data_url: imgData || undefined,
          history: state.history.slice(-5),
        });
        const refs = Array.isArray(data.references) ? data.references : [];
        refs.forEach((r) => { if (r && r.md5) state.refMap[r.md5.slice(0, 8).toLowerCase()] = r; });
        const steps = Array.isArray(data.steps) ? data.steps : [];
        const sec = ((data.latency_ms || 0) / 1000).toFixed(1);
        let inner = `<div class="cy-a-head"><b>✦ DeepSeek Harness</b><span>[${esc(data.period || state.period)}]</span><span>· ${esc(data.model_used || "")}</span><span>· ${sec}s</span>${focusRepTitle ? `<span>· 《${esc(focusRepTitle)}》</span>` : ""}</div>`;
        if (steps.length) {
          inner += `<details class="cy-steps"><summary>⚡ HARNESS TRACE · 已执行 ${steps.length} 步工具/搜索/插件查证</summary><ol class="cy-step-list">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></details>`;
        }
        inner += `<div class="cy-md">${renderMd(data.answer, state.refMap)}</div>`;
        if (refs.length) {
          inner += `<div class="cy-refs"><div class="cy-refs-title">🎬 引用周报素材（点击直接播放原视频）</div><div class="cy-refs-strip">`
            + refs.map((r) => {
              const cov = safeUrl(r.cover_url);
              const meta = [r.consume != null ? `消耗 ${fmtNum(r.consume)}万` : "", r.ctr != null ? `CTR ${fmtNum(r.ctr, 2)}%` : "", r.drama_label || ""].filter(Boolean).join(" · ");
              return `<button type="button" class="cy-rcard" data-cy-md5="${esc(r.md5_8)}">
                <div class="cy-rthumb">${cov ? `<img src="${esc(cov)}" alt="">` : ""}<span class="cy-rplay">▶</span></div>
                <div class="cy-rinfo">
                  <div class="cy-rname">${esc(r.name)}</div>
                  <div class="cy-rmeta">${esc(meta)}</div>
                  <div class="cy-rmeta">ID ${esc(r.md5_8)}</div>
                </div>
              </button>`;
            }).join("") + `</div></div>`;
        }
        aEl.innerHTML = inner;
        state.history.push({ question: q, answer: data.answer });
      } catch (err) {
        aEl.innerHTML = `<div class="cy-err">⚠️ ${esc(err && err.message ? err.message : String(err))}</div>`;
      } finally {
        state.busy = false; sendBtn.disabled = false;
        streamEl.scrollTop = streamEl.scrollHeight;
      }
    }

    sendBtn.onclick = () => askQuestion();
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askQuestion(); }
    });

    // Compare Lab
    function renderCompareQueue() {
      const items = state.compareItems;
      const readyCount = items.filter((x) => x.status === "ready").length;
      const extracting = items.some((x) => x.status === "extracting");
      runCmpBtn.disabled = state.compareBusy || extracting || readyCount < 2;
      if (!items.length) {
        vidList.innerHTML = "";
        cmpStatus.textContent = "请至少上传 2 条视频/素材（最多 10 条）";
        return;
      }
      cmpStatus.textContent = extracting
        ? "⏳ 本地抽帧解码中…"
        : (readyCount < 2 ? `已就绪 ${readyCount} 条，再上传 ${2 - readyCount} 条即可对比` : `✓ 已就绪 ${readyCount} 条素材，可启动多模态对比`);
      if (!cmpTitle.value.trim() && readyCount >= 2) {
        cmpTitle.value = `自有素材横向对比 (${readyCount}条) · ${new Date().toISOString().slice(0, 10)}`;
      }
      vidList.innerHTML = items.map((it, idx) => `
        <div class="cy-vitem">
          <div class="cy-vtop">
            <span class="cy-vnum">${idx + 1}</span>
            <span style="flex:1;min-width:0;font-weight:700;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.name)}</span>
            <span style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#7DD3FC">${it.status === "extracting" ? "抽帧中…" : it.status === "error" ? "失败" : (it.duration_sec ? it.duration_sec.toFixed(1) + "s · " : "") + it.frames.length + "帧"}</span>
            <button type="button" class="cy-btn cy-sm cy-danger" data-rm-vid="${esc(it.id)}">移除</button>
          </div>
          ${it.status === "error" ? `<div class="cy-err">${esc(it.error || "抽帧失败")}</div>` : ""}
          ${it.frames.length ? `<div class="cy-vframes">${it.frames.map((f) => `<img src="${f}" alt="">`).join("")}</div>` : ""}
          <div class="cy-vinputs">
            <input type="text" class="cy-fin" data-vfield="group_tag" data-vid="${esc(it.id)}" value="${esc(it.group_tag)}" placeholder="分组/版本（如：高消耗版 / 剧情A）">
            <input type="text" class="cy-fin" data-vfield="metrics_note" data-vid="${esc(it.id)}" value="${esc(it.metrics_note)}" placeholder="可选备注/数据（如：消耗5万, CTR 3.2%, 3s完播48%）">
          </div>
        </div>
      `).join("");
    }

    async function addCompareFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f && ((f.type || "").startsWith("video/") || (f.type || "").startsWith("image/") || /\.(mp4|mov|webm|m4v|jpg|jpeg|png|webp)$/i.test(f.name)));
      if (!files.length) return;
      const slots = Math.max(0, 10 - state.compareItems.length);
      for (const f of files.slice(0, slots)) {
        const isVideoFile = Boolean((f.type || "").startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(f.name));
        const rec = { id: "v_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6), name: f.name, file: isVideoFile ? f : null, isVideo: isVideoFile, duration_sec: 0, frames: [], group_tag: "", metrics_note: "", status: "extracting", error: "" };
        state.compareItems.push(rec);
        renderCompareQueue();
        try {
          const out = await extractVideoKeyframes(f);
          rec.duration_sec = out.duration_sec; rec.frames = out.frames; rec.status = "ready";
        } catch (err) {
          if (uploadCompareEndpoint && isVideoFile) {
            // 浏览器解码不了的编码（如 H.265/HEVC）可由上海服务器 ffmpeg 直接解码抽帧 + 转写台词
            rec.duration_sec = 0; rec.frames = []; rec.status = "ready";
          } else {
            rec.status = "error"; rec.error = err && err.message ? err.message : String(err);
          }
        }
        renderCompareQueue();
      }
    }

    vidDrop.onclick = () => vidInput.click();
    vidInput.onchange = () => { addCompareFiles(vidInput.files); vidInput.value = ""; };
    vidDrop.addEventListener("dragover", (e) => { e.preventDefault(); vidDrop.classList.add("dragover"); });
    vidDrop.addEventListener("dragleave", () => vidDrop.classList.remove("dragover"));
    vidDrop.addEventListener("drop", (e) => { e.preventDefault(); vidDrop.classList.remove("dragover"); addCompareFiles(e.dataTransfer && e.dataTransfer.files); });
    vidList.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-rm-vid]");
      if (rm) { state.compareItems = state.compareItems.filter((x) => x.id !== rm.getAttribute("data-rm-vid")); renderCompareQueue(); }
    });
    vidList.addEventListener("input", (e) => {
      const inp = e.target.closest("[data-vfield]");
      if (!inp) return;
      const it = state.compareItems.find((x) => x.id === inp.getAttribute("data-vid"));
      if (it) it[inp.getAttribute("data-vfield")] = inp.value;
    });
    app.querySelector("#cyClearCmpBtn").onclick = () => {
      if (state.compareBusy) return;
      state.compareItems = []; cmpResultBox.style.display = "none"; cmpResultBox.innerHTML = "";
      renderCompareQueue();
    };

    function renderReportView(container, rep, showBack) {
      const metas = Array.isArray(rep.videos_meta) ? rep.videos_meta : [];
      const thumbs = metas
        .filter((v) => v && v.thumb_data_url)
        .map((v) => `<div style="text-align:center;flex-shrink:0"><img src="${v.thumb_data_url}" alt="" style="width:54px;height:78px;object-fit:cover;border-radius:7px;border:1px solid rgba(56,189,248,.35)"><div style="font-size:10px;color:#94A3B8;margin-top:2px">素材${v.index}${v.transcript ? " 🎙️" : ""}</div></div>`).join("");
      const transcripts = metas.filter((v) => v && v.transcript && String(v.transcript).trim());
      const transcriptBlock = transcripts.length
        ? `<details class="cy-steps"><summary>🎙️ 展开逐字口播台词（已转写 ${transcripts.length}/${metas.length} 条视频音轨）</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">${transcripts.map((v) => `<div style="padding:8px 10px;border-radius:8px;background:rgba(15,23,42,.04);border:1px solid rgba(148,163,184,.25)"><div style="font-weight:700;font-size:12px;margin-bottom:4px">素材${v.index} · ${esc(v.name || "")}</div><pre style="margin:0;white-space:pre-wrap;font-size:12px;line-height:1.55;font-family:inherit;opacity:.92">${esc(v.transcript)}</pre></div>`).join("")}</div></details>`
        : "";
      container.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(56,189,248,.2);padding-bottom:10px">
          <div>
            <strong style="font-size:15px;color:#F8FAFC">✅ ${esc(rep.title)}</strong>
            <div style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#94A3B8;margin-top:2px">REPORT #${rep.id} · ${rep.n_videos} 条素材${transcripts.length ? " · 🎙️含音轨台词" : ""} · ${esc(rep.model_used || "")}${rep.latency_ms ? " · " + (rep.latency_ms / 1000).toFixed(1) + "s" : ""} · ${esc(fmtTs(rep.created_at))}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${showBack ? `<button type="button" class="cy-btn cy-sm" data-rback="1">← 返回列表</button>` : ""}
            <button type="button" class="cy-btn cy-sm cy-neon" data-rask="1">⚡ 送入 Harness 追问</button>
            <button type="button" class="cy-btn cy-sm" data-rcopy="1">📋 复制 MD</button>
            <button type="button" class="cy-btn cy-sm" data-rdl="1">⬇ 下载 .md</button>
            ${showBack ? `<button type="button" class="cy-btn cy-sm cy-danger" data-rdel="1">删除</button>` : `<button type="button" class="cy-btn cy-sm" data-rlib="1">📚 去报告库</button>`}
          </div>
        </div>
        ${thumbs ? `<div class="cy-rep-thumbs">${thumbs}</div>` : ""}
        ${transcriptBlock}
        <div class="cy-md">${renderMd(rep.report_md || "", state.refMap)}</div>
      `;
      container.querySelector("[data-rcopy]")?.addEventListener("click", (ev) => copyText(rep.report_md || "", ev.currentTarget));
      container.querySelector("[data-rdl]")?.addEventListener("click", () => downloadMd(`对比报告_${rep.id}_${(rep.title || "report").slice(0, 20)}.md`, rep.report_md || ""));
      container.querySelector("[data-rlib]")?.addEventListener("click", () => switchView("reports"));
      container.querySelector("[data-rask]")?.addEventListener("click", () => {
        state.focusReportId = Number(rep.id);
        state.focusReportTitle = String(rep.title || "");
        updateAttachUI();
        switchView("chat");
        inputEl.value = `基于刚才的对比报告《${rep.title}》，请吸取各条优点给我写一版可直接开拍的迭代分镜脚本。`;
        inputEl.focus();
      });
      container.querySelector("[data-rback]")?.addEventListener("click", () => { state.activeReport = null; renderReportsList(); });
      container.querySelector("[data-rdel]")?.addEventListener("click", async () => {
        if (!confirm("确认删除这份对比报告？")) return;
        try { await postAgent({ action: "delete_client_report", report_id: rep.id }); state.activeReport = null; loadMyReports(false); }
        catch (err) { alert(err.message || "删除失败"); }
      });
    }

    runCmpBtn.onclick = async () => {
      const ready = state.compareItems.filter((x) => x.status === "ready");
      if (ready.length < 2 || state.compareBusy) return;
      state.compareBusy = true; renderCompareQueue();
      const useServerAsr = Boolean(uploadCompareEndpoint && ready.some((x) => x.file));
      cmpStatus.textContent = useServerAsr
        ? `🎙️ 正在上传 ${ready.length} 条素材至上海服务器：ffmpeg 精准抽帧 + 音轨逐字台词转写 + DeepSeek 深度对比（约 30~90 秒）…`
        : `⏳ 正在将 ${ready.length} 条素材关键帧发往 DeepSeek 多模态引擎对比分析（约 20~60 秒）…`;
      cmpResultBox.style.display = "flex";
      cmpResultBox.innerHTML = `<div class="cy-a-head"><span class="cy-pulse"></span><span>${useServerAsr ? "正在执行「画面关键帧 + 完整语音台词」双模态对比分析，生成后自动入库…" : "正在执行内部同款「多素材横向对比分析 Skill」，生成后自动入库…"}</span></div>`;
      try {
        let res;
        if (useServerAsr) {
          const fd = new FormData();
          fd.append("account", account);
          fd.append("label", label);
          fd.append("agent_token", agentToken);
          fd.append("title", cmpTitle.value.trim() || `自有素材横向对比 (${ready.length}条)`);
          fd.append("dimensions", cmpDims.value.trim() || DEFAULT_DIMENSIONS);
          fd.append("period", state.compareIncludeBench ? state.comparePeriod : "");
          fd.append("include_benchmark", state.compareIncludeBench ? "true" : "false");
          fd.append("skill_id", "internal_compare_skill");
          const metaItems = [];
          ready.forEach((x, idx) => {
            if (x.file) {
              const fieldKey = `video_${idx}`;
              fd.append(fieldKey, x.file, x.name);
              metaItems.push({ index: idx, file_field: fieldKey, name: x.name, group_tag: x.group_tag, metrics_note: x.metrics_note, duration_sec: x.duration_sec, fallback_frames: x.frames });
            } else {
              metaItems.push({ index: idx, file_field: "", name: x.name, group_tag: x.group_tag, metrics_note: x.metrics_note, duration_sec: x.duration_sec, fallback_frames: x.frames });
            }
          });
          fd.append("meta_json", JSON.stringify(metaItems));
          const headers = {};
          if (!isInternal && agentToken) headers["X-Agent-Token"] = agentToken;
          const resp = await fetch(uploadCompareEndpoint, { method: "POST", headers, body: fd });
          const data = await resp.json().catch(() => ({ ok: false, error: "HTTP " + resp.status }));
          if (!resp.ok || !data.ok) throw new Error(data.error || ("服务器分析失败 (" + resp.status + ")"));
          res = data;
        } else {
          res = await postAgent({
            action: "compare_videos",
            title: cmpTitle.value.trim() || `自有素材横向对比 (${ready.length}条)`,
            dimensions: cmpDims.value.trim() || DEFAULT_DIMENSIONS,
            period: state.compareIncludeBench ? state.comparePeriod : "",
            include_benchmark: state.compareIncludeBench,
            skill_id: "internal_compare_skill",
            videos: ready.map((x) => ({ name: x.name, group_tag: x.group_tag, metrics_note: x.metrics_note, duration_sec: x.duration_sec, frames: x.frames })),
          });
        }
        cmpStatus.textContent = `✅ 报告 #${res.report.id} 已生成并存入专属数据库${res.asr_summary ? " · " + res.asr_summary : ""}`;
        renderReportView(cmpResultBox, res.report, false);
        loadMyReports(true);
      } catch (err) {
        cmpStatus.textContent = "❌ 生成失败";
        cmpResultBox.innerHTML = `<div class="cy-err">⚠️ ${esc(err && err.message ? err.message : String(err))}</div>`;
      } finally {
        state.compareBusy = false; renderCompareQueue();
      }
    };

    // Report Vault
    function renderReportsList() {
      if (state.activeReport) {
        renderReportView(reportsBody, state.activeReport, true);
        return;
      }
      const list = state.reportsList || [];
      repCntEl.textContent = String(list.length);
      if (!list.length) {
        reportsBody.innerHTML = `<div style="text-align:center;padding:30px 14px;color:#94A3B8">
          <div style="font-size:26px;margin-bottom:6px">📂</div>
          <div style="font-weight:700;color:#E2E8F0;margin-bottom:5px">专属对比报告库暂无记录</div>
          <div style="font-size:12.5px;margin-bottom:14px">上传 2~10 条自有广告视频，30 秒生成内部同款横向对比分析报告并自动归档。</div>
          <button type="button" class="cy-btn cy-neon" id="cyEmptyCmpBtn">⚖️ 立即上传视频对比</button>
        </div>`;
        reportsBody.querySelector("#cyEmptyCmpBtn")?.addEventListener("click", () => switchView("compare"));
        return;
      }
      reportsBody.innerHTML = list.map((r) => {
        const thumbs = (Array.isArray(r.videos_meta) ? r.videos_meta : []).filter((v) => v && v.thumb_data_url).slice(0, 6)
          .map((v) => `<img src="${v.thumb_data_url}" alt="">`).join("");
        return `<div class="cy-rep-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:14px;color:#F8FAFC">#${r.id} · ${esc(r.title)}</strong>
            <span class="cy-hud-chip">${r.n_videos} 条素材</span>
          </div>
          ${thumbs ? `<div class="cy-rep-thumbs">${thumbs}</div>` : ""}
          <div style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#94A3B8">${esc(fmtTs(r.created_at))}${r.period ? " · 参考期 " + esc(r.period) : ""} · ${esc(r.model_used || "")}</div>
          <div style="display:flex;gap:7px;flex-wrap:wrap">
            <button type="button" class="cy-btn cy-sm cy-neon" data-vrep="${r.id}">📄 查看完整报告</button>
            <button type="button" class="cy-btn cy-sm" data-arep="${r.id}" data-atitle="${esc(r.title)}">⚡ 送入 Harness 追问</button>
            <button type="button" class="cy-btn cy-sm cy-danger" data-drep="${r.id}">删除</button>
          </div>
        </div>`;
      }).join("");
    }

    async function loadMyReports(silent = false) {
      if (!silent) reportsBody.innerHTML = `<div style="color:#94A3B8;font-size:13px">正在读取专属报告库…</div>`;
      try {
        const res = await postAgent({ action: "list_client_reports" });
        state.reportsList = Array.isArray(res.reports) ? res.reports : [];
        repCntEl.textContent = String(state.reportsList.length);
        if (!silent) renderReportsList();
      } catch (err) {
        if (!silent) reportsBody.innerHTML = `<div class="cy-err">⚠️ 读取失败：${esc(err.message || err)}</div>`;
      }
    }

    app.querySelector("#cyRefreshRepBtn").onclick = () => { state.activeReport = null; loadMyReports(false); };
    app.querySelector("#cyNewCmpBtn").onclick = () => switchView("compare");
    reportsBody.addEventListener("click", async (e) => {
      const vb = e.target.closest("[data-vrep]");
      if (vb) {
        const rid = Number(vb.getAttribute("data-vrep"));
        reportsBody.innerHTML = `<div style="color:#94A3B8">正在加载报告 #${rid}…</div>`;
        try { const res = await postAgent({ action: "get_client_report", report_id: rid }); state.activeReport = res.report; renderReportsList(); }
        catch (err) { reportsBody.innerHTML = `<div class="cy-err">⚠️ ${esc(err.message || err)}</div>`; }
        return;
      }
      const ab = e.target.closest("[data-arep]");
      if (ab) {
        state.focusReportId = Number(ab.getAttribute("data-arep"));
        state.focusReportTitle = String(ab.getAttribute("data-atitle") || "");
        updateAttachUI(); switchView("chat");
        inputEl.value = `请针对我的对比报告《${state.focusReportTitle}》，总结最值得立刻落地拍摄的 2 个改版方向。`;
        inputEl.focus();
        return;
      }
      const db = e.target.closest("[data-drep]");
      if (db) {
        const rid = Number(db.getAttribute("data-drep"));
        if (!confirm("确认删除报告 #" + rid + "？")) return;
        try { await postAgent({ action: "delete_client_report", report_id: rid }); loadMyReports(false); }
        catch (err) { alert(err.message || "删除失败"); }
      }
    });

    // Honor initialView or hash deep links (#compare / #reports)
    const initV = String(opts.initialView || "").toLowerCase();
    const h = (location.hash || "").toLowerCase();
    if (initV === "compare" || h === "#compare") switchView("compare");
    else if (initV === "reports" || h === "#reports") switchView("reports");
    else switchView("chat");

    syncClientConfig();
    loadMyReports(true);
  };
})();
