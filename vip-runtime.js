/* STMC VIP Shared Runtime (Tracker + Lightweight Weekly QA Drawer) */
(function(){
  "use strict";
  const ctx = window.__STMC_VIP_CTX__ || {};
  const acct = String(ctx.account || "unknown");
  const label = String(ctx.label || acct);
  const period = String(ctx.period || "portal");
  const page = String(ctx.page || "index");
  const an = ctx.analytics || {};
  // 动态保留当前站点的子目录前缀（如 /stmc-vip-report），确保百度统计「子目录模式」100% 命中不丢 PV
  const basePrefix = (function(){
    const m = location.pathname.match(/^(\/[^/]+)(?:\/(?:\d{8}\/|index\.html|$)|$)/);
    if (m && !/^\/\d{8}$/.test(m[1])) return m[1];
    return "";
  })();
  const vpath = basePrefix + "/" + period + "/" + page + "?acct=" + encodeURIComponent(acct);

  // 1) 百度统计（国内/微信直连最稳：先入队配置，再按官方方式插 hm.js，100% 兼容子目录站点）
  if (an.baidu_hm_id) {
    window._hmt = window._hmt || [];
    if (!window.__stmcHmLoaded) {
      window.__stmcHmLoaded = true;
      window._hmt.push(["_setAutoPageview", false]);
      window._hmt.push(["_trackPageview", vpath]);
      const hm = document.createElement("script");
      hm.async = true;
      hm.src = "https://hm.baidu.com/hm.js?" + encodeURIComponent(an.baidu_hm_id);
      const first = document.getElementsByTagName("script")[0];
      if (first && first.parentNode) first.parentNode.insertBefore(hm, first);
      else (document.head || document.documentElement).appendChild(hm);
    } else {
      window._hmt.push(["_trackPageview", vpath]);
    }
  }

  // 2) 51.la 灵雀 V6（国内直连备选）
  if (an.la51_id) {
    const s = document.createElement("script");
    s.async = true;
    s.charset = "UTF-8";
    s.src = "https://sdk.51.la/js-sdk-pro.min.js";
    s.onload = function(){
      try {
        if (window.LA && window.LA.init) {
          window.LA.init({ id: an.la51_id, ck: an.la51_id, autoTrack: true });
          if (window.LA.track) window.LA.track("vip_view", { account: acct, label: label, period: period, page: page });
        }
      } catch (_) {}
    };
    document.head.appendChild(s);
  }

  // 3) GA4（海外/有代理兼容）
  if (an.ga4_id) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(an.ga4_id);
    document.head.appendChild(s);
    window.gtag("js", new Date());
    window.gtag("config", an.ga4_id, {
      page_path: vpath,
      page_title: "VIP周报 " + period + " · " + page + " · " + acct
    });
  }

  function sendBeaconEvent(evName, detail, val) {
    if (an.baidu_hm_id && window._hmt) {
      window._hmt.push(["_trackEvent", evName, period, acct + (detail ? "|" + detail : ""), Number(val || 1)]);
    }
    if (an.la51_id && window.LA && window.LA.track) {
      try { window.LA.track(evName, { account: acct, period: period, page: page, detail: detail || "", val: Number(val || 1) }); } catch (_) {}
    }
    if (an.ga4_id && window.gtag) {
      try { window.gtag("event", evName, { vip_account: acct, report_period: period, page_name: page, detail: detail || "", value: Number(val || 1) }); } catch (_) {}
    }
    if (an.beacon_url) {
      try {
        const body = JSON.stringify({
          event: evName, account: acct, label: label, period: period, page: page,
          detail: detail || "", value: Number(val || 1), ts: Date.now(), path: location.pathname
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon(an.beacon_url, new Blob([body], { type: "text/plain;charset=UTF-8" }));
        } else {
          fetch(an.beacon_url, { method: "POST", mode: "no-cors", body: body, keepalive: true }).catch(function(){});
        }
      } catch (_) {}
    }
    if (ctx.agentEndpoint && ctx.agentToken) {
      try {
        let sid = "";
        try {
          sid = sessionStorage.getItem("stmc_vip_ev_sid") || "";
          if (!sid) { sid = "ev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7); sessionStorage.setItem("stmc_vip_ev_sid", sid); }
        } catch (_) {}
        fetch(ctx.agentEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Agent-Token": ctx.agentToken },
          body: JSON.stringify({
            action: "track",
            account: acct,
            label: label,
            agent_token: ctx.agentToken,
            period: period,
            page: page,
            event: evName,
            detail: detail || "",
            value: Number(val || 1),
            session_id: sid
          }),
          keepalive: true
        }).catch(function(){});
      } catch (_) {}
    }
  }

  // 会话级「有效打开次数」去重上报（同一客户同一次浏览会话看同一期只记 1 次 vip_open，与总 PV 互补）
  const openKey = "stmc_vip_opened:" + period + ":" + acct;
  try {
    if (!sessionStorage.getItem(openKey)) {
      sessionStorage.setItem(openKey, String(Date.now()));
      sendBeaconEvent("vip_open", page, 1);
    }
  } catch (_) {
    sendBeaconEvent("vip_open", page, 1);
  }
  sendBeaconEvent("vip_pv", page, 1);

  // 原视频素材链接点击埋点
  document.addEventListener("click", function(e){
    const a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (a.classList.contains("video-link") || /gdtimg\.com|\.mp4(?:[?#]|$)/i.test(href)) {
      const card = a.closest("[data-md5], .card, .kf-card");
      const md5Tag = card ? card.querySelector("[data-md5]") : null;
      const md5 = (md5Tag && md5Tag.getAttribute("data-md5")) ? md5Tag.getAttribute("data-md5").slice(0, 8) : "video";
      sendBeaconEvent("vip_video_click", md5, 1);
    }
  }, true);

  // 切片播放埋点
  let clipTracked = false;
  document.addEventListener("play", function(e){
    if (!clipTracked && e.target && e.target.tagName === "VIDEO") {
      clipTracked = true;
      sendBeaconEvent("vip_clip_play", page, 1);
    }
  }, true);

  // 停留时长埋点
  const startAt = Date.now();
  let leftSent = false;
  function reportStay() {
    if (leftSent) return;
    const sec = Math.max(1, Math.min(7200, Math.round((Date.now() - startAt) / 1000)));
    if (sec >= 3) {
      leftSent = true;
      sendBeaconEvent("vip_stay_sec", page, sec);
    }
  }
  window.addEventListener("pagehide", reportStay);
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState === "hidden") reportStay();
  });

  // 右下/左下轻提示身份胶囊 + 退出按钮
  function mountBadge() {
    if (!document.body || document.getElementById("stmc-vip-pill")) return;
    const pill = document.createElement("div");
    pill.id = "stmc-vip-pill";
    pill.style.cssText = "position:fixed;bottom:10px;left:12px;z-index:9999;display:flex;align-items:center;gap:8px;padding:5px 11px;border-radius:999px;background:rgba(28,26,23,.86);color:#f5f0e8;font:12px/1.4 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.18);backdrop-filter:blur(6px)";
    const text = document.createElement("span");
    text.textContent = "🔐 " + label + (label !== acct ? " (" + acct + ")" : "");
    const portalBtn = document.createElement("a");
    portalBtn.href = "../index.html";
    portalBtn.textContent = "全部期数";
    portalBtn.style.cssText = "color:#fbbf24;text-decoration:none;border-left:1px solid rgba(255,255,255,.22);padding-left:8px";
    const outBtn = document.createElement("button");
    outBtn.type = "button";
    outBtn.textContent = "退出";
    outBtn.style.cssText = "background:none;border:0;border-left:1px solid rgba(255,255,255,.22);padding:0 0 0 8px;color:#d6d0c4;cursor:pointer;font:inherit";
    outBtn.onclick = function(){
      try { sessionStorage.removeItem("stmc_vip_session_v1"); localStorage.removeItem("stmc_vip_session_v1"); } catch (_) {}
      location.reload();
    };
    pill.appendChild(text);
    if (period !== "portal") pill.appendChild(portalBtn);
    pill.appendChild(outBtn);
    document.body.appendChild(pill);
  }
  if (document.body) {
    mountBadge();
  } else {
    document.addEventListener("DOMContentLoaded", mountBadge);
  }
  setTimeout(mountBadge, 80);
})();
;
/**
 * STMC VIP Client Floating AI Assistant Drawer
 * - Weekly report pages (period !== "portal"): clean single-pane Q&A drawer (no clutter) + sleek spark icon.
 * - VIP Portal page (period === "portal"): clean light 3-tab drawer (Q&A / Batch Video Compare with period selector buttons / My Report Vault).
 * - Fully CSS-isolated from host pages (fixes button.primary / input width collisions).
 */
(function () {
  "use strict";
  if (window.__STMC_VIP_QA_MOUNTED__) return;

  const ctx = window.__STMC_VIP_CTX__ || {};
  const endpoint = String(ctx.agentEndpoint || "").trim();
  const agentToken = String(ctx.agentToken || "").trim();
  const account = String(ctx.account || "unknown");
  const label = String(ctx.label || account);
  const period = String(ctx.period || "");
  const page = String(ctx.page || "index");
  const isPortal = period === "portal";
  const portalWeeks = Array.isArray(ctx.weeks) ? ctx.weeks : [];
  // Portal now uses the full-screen wide Agent Workbench (vip-agent-studio.js) instead of a side drawer
  if (isPortal || !endpoint || !agentToken) return;
  window.__STMC_VIP_QA_MOUNTED__ = true;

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

  let sessionId = "";
  try {
    sessionId = sessionStorage.getItem("stmc_vip_qa_sid") || "";
    if (!sessionId) {
      sessionId = "qa_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem("stmc_vip_qa_sid", sessionId);
    }
  } catch { sessionId = "qa_" + Date.now().toString(36); }

  const DEFAULT_DIMENSIONS =
`1. 前3秒视觉钩子与吸睛力度（开篇情绪 / 冲突 / 痛点抓手）
2. 剧情结构、卖点铺排与中段留存节奏
3. 核心卖点表达、产品露出与信任背书
4. 画面质感、人物表现力与花字字幕排版
5. 转化路径、行动号召与可复刻优化建议`;

  const CSS = `
  .cqa-fab{position:fixed;right:24px;bottom:24px;z-index:10010;width:54px!important;height:54px!important;padding:0!important;margin:0!important;border-radius:50%!important;
    display:grid!important;place-items:center!important;border:1.5px solid rgba(56,189,248,.65)!important;
    background:linear-gradient(140deg,#0F172A 0%,#1E3A8A 58%,#0891B2 100%)!important;color:#E0F2FE!important;
    box-shadow:0 10px 26px rgba(15,23,42,.34),0 0 0 3px rgba(56,189,248,.14);cursor:pointer;
    transition:transform .18s cubic-bezier(.34,1.56,.64,1),box-shadow .18s}
  .cqa-fab:hover{transform:translateY(-3px) scale(1.06);box-shadow:0 14px 32px rgba(8,145,178,.42),0 0 0 4px rgba(56,189,248,.22)}
  .cqa-fab svg{width:24px;height:24px;display:block;filter:drop-shadow(0 0 6px rgba(56,189,248,.55))}
  .cqa-fab-dot{position:absolute;top:2px;right:2px;width:10px;height:10px;border-radius:50%;background:#22D3EE;
    border:2px solid #0F172A;box-shadow:0 0 8px rgba(34,211,238,.8)}
  .cqa-fab-tip{position:absolute;right:64px;top:50%;transform:translateY(-50%) translateX(4px);
    background:#0F172A;color:#F8FAFC;font:700 12px/1.2 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
    padding:6px 10px;border-radius:8px;white-space:nowrap;pointer-events:none;opacity:0;border:1px solid rgba(56,189,248,.35);
    box-shadow:0 6px 18px rgba(15,23,42,.26);transition:opacity .16s,transform .16s}
  .cqa-fab:hover .cqa-fab-tip{opacity:1;transform:translateY(-50%) translateX(0)}
  .cqa-spark-mini{width:24px;height:24px;border-radius:7px;background:linear-gradient(140deg,#0F172A,#1E3A8A 62%,#0891B2);
    color:#7DD3FC;display:inline-grid;place-items:center;flex-shrink:0}
  .cqa-spark-mini svg{width:14px;height:14px;display:block}

  .cqa-mask{position:fixed;inset:0;background:rgba(15,23,42,.38);backdrop-filter:blur(2px);z-index:10020;display:none}
  .cqa-mask.open{display:block}
  .cqa-drawer{position:fixed;top:0;right:0;bottom:0;width:min(680px,95vw);background:#FFFFFF;z-index:10021;
    box-shadow:0 18px 50px rgba(15,23,42,.22);transform:translateX(100%);transition:transform .24s cubic-bezier(.4,0,.2,1),width .2s;
    display:flex;flex-direction:column;color:#0F172A;font:13.5px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;text-align:left}
  .cqa-drawer,.cqa-drawer *{box-sizing:border-box}
  .cqa-drawer.open{transform:translateX(0)}
  .cqa-drawer.wide{width:min(960px,96vw)}

  .cqa-head{padding:12px 16px;border-bottom:1px solid #E2E8F0;display:flex;align-items:center;gap:7px;background:#FFFFFF;flex-shrink:0}
  .cqa-head-title{font-size:15px;font-weight:800;display:flex;align-items:center;gap:7px;margin-right:auto;min-width:0}
  .cqa-badge{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:#EFF6FF;color:#2563EB;border:1px solid #BFDBFE;white-space:nowrap}
  .cqa-btn{width:auto!important;flex:0 0 auto!important;margin:0!important;cursor:pointer;border:1px solid #CBD5E1;background:#FFFFFF;color:#334155;
    padding:5px 11px;border-radius:7px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:5px;
    transition:.14s;font-family:inherit;line-height:1.3;white-space:nowrap;text-decoration:none}
  .cqa-btn:hover:not(:disabled){border-color:#2563EB;color:#2563EB;background:#EFF6FF}
  .cqa-btn:disabled{opacity:.48;cursor:not-allowed}
  .cqa-btn.cqa-primary{background:#2563EB!important;border-color:#2563EB!important;color:#fff!important}
  .cqa-btn.cqa-primary:hover:not(:disabled){background:#1D4ED8!important;border-color:#1D4ED8!important;color:#fff!important}
  .cqa-btn.cqa-danger{color:#B91C1C;border-color:#FECACA;background:#FEF2F2}
  .cqa-btn.cqa-danger:hover:not(:disabled){background:#FEE2E2;border-color:#EF4444;color:#991B1B}
  .cqa-btn.cqa-sm{padding:3px 8px;font-size:11.5px}

  .cqa-tabs{display:flex;gap:4px;padding:8px 16px 0;background:#F8FAFC;border-bottom:1px solid #E2E8F0;flex-shrink:0}
  .cqa-tab{width:auto!important;margin:0!important;flex:0 0 auto!important;cursor:pointer;border:1px solid transparent;border-bottom:0;
    background:transparent;color:#475569;padding:7px 13px;border-radius:9px 9px 0 0;font-size:12.5px;font-weight:700;
    display:inline-flex;align-items:center;gap:6px;font-family:inherit;position:relative;top:1px;transition:.14s}
  .cqa-tab:hover{color:#1D4ED8;background:rgba(37,99,235,.06)}
  .cqa-tab.active{background:#FFFFFF;color:#1D4ED8;border-color:#E2E8F0}
  .cqa-tab-cnt{font-size:10.5px;padding:0 6px;border-radius:999px;background:#EFF6FF;color:#2563EB;border:1px solid #BFDBFE}

  .cqa-pane{flex:1;min-height:0;display:none;flex-direction:column}
  .cqa-pane.active{display:flex}

  .cqa-body{flex:1;overflow-y:auto;padding:15px 17px;display:flex;flex-direction:column;gap:13px;background:#F8FAFC}
  .cqa-welcome{background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;padding:14px 16px}
  .cqa-welcome h4{margin:0 0 6px;font-size:14px;color:#0F172A}
  .cqa-welcome p{margin:0 0 10px;font-size:12.5px;color:#475569}
  .cqa-chips{display:flex;flex-wrap:wrap;gap:7px}
  .cqa-chip{width:auto!important;margin:0!important;cursor:pointer;border:1px solid #CBD5E1;background:#F8FAFC;color:#1E293B;padding:5px 10px;border-radius:999px;
    font-size:12px;transition:.14s;font-family:inherit;display:inline-flex;align-items:center;gap:4px}
  .cqa-chip:hover{border-color:#2563EB;color:#1D4ED8;background:#EFF6FF}
  .cqa-chip.cqa-plug{background:#F5F3FF;border-color:#DDD6FE;color:#4C1D95}
  .cqa-chip.cqa-plug:hover{background:#4F46E5;border-color:#4F46E5;color:#fff}

  .cqa-msg{display:flex;flex-direction:column;gap:8px}
  .cqa-q{align-self:flex-end;max-width:86%;background:linear-gradient(135deg,#2563EB,#4F46E5);color:#fff;
    padding:9px 13px;border-radius:12px 12px 3px 12px;font-size:13.2px;white-space:pre-wrap;word-break:break-word}
  .cqa-q img{display:block;max-width:220px;max-height:160px;border-radius:8px;margin-top:6px;border:1px solid rgba(255,255,255,.35)}
  .cqa-a{background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px 12px 12px 3px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
  .cqa-a-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11.5px;color:#64748B}
  .cqa-pulse{width:9px;height:9px;border-radius:50%;background:#2563EB;animation:cqaPulse 1.2s infinite;flex-shrink:0}
  @keyframes cqaPulse{0%,100%{transform:scale(.85);opacity:.5}50%{transform:scale(1.15);opacity:1}}

  .cqa-steps{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:7px 10px;font-size:11.5px;color:#475569}
  .cqa-steps summary{cursor:pointer;font-weight:700;color:#334155;outline:none}
  .cqa-step-list{margin:6px 0 0;padding-left:16px;display:flex;flex-direction:column;gap:3px;font-family:ui-monospace,Menlo,monospace;font-size:11px}

  .cqa-md{color:#1E293B;line-height:1.72;font-size:13.2px;word-break:break-word}
  .cqa-md h1,.cqa-md h2{font-size:15px;font-weight:800;color:#1D4ED8;margin:12px 0 6px;padding-bottom:4px;border-bottom:1px solid #EFF6FF}
  .cqa-md h3,.cqa-md h4{font-size:13.8px;font-weight:800;color:#0F172A;margin:10px 0 4px}
  .cqa-md p{margin:5px 0}
  .cqa-md hr{border:0;border-top:1px solid #E2E8F0;margin:12px 0}
  .cqa-md ul,.cqa-md ol{margin:5px 0;padding-left:20px}
  .cqa-md li{margin:3px 0}
  .cqa-md blockquote{margin:8px 0;padding:7px 11px;border-left:3px solid #2563EB;background:#EFF6FF;border-radius:0 7px 7px 0;color:#1E3A8A}
  .cqa-md code{background:#F1F5F9;color:#0F172A;padding:1px 5px;border-radius:4px;font-family:ui-monospace,Menlo,monospace;font-size:11.8px}
  .cqa-md a{color:#2563EB;text-decoration:underline}
  .cqa-md .cqa-tbl-wrap{overflow-x:auto;margin:8px 0;border:1px solid #E2E8F0;border-radius:8px}
  .cqa-md table{width:100%;border-collapse:collapse;font-size:12px}
  .cqa-md th,.cqa-md td{padding:6px 9px;border-bottom:1px solid #E2E8F0;text-align:left;vertical-align:top}
  .cqa-md th{background:#F8FAFC;font-weight:800;color:#0F172A;white-space:nowrap}
  .cqa-md tr:last-child td{border-bottom:0}
  .cqa-ref-inline{width:auto!important;margin:0 1px!important;display:inline-flex;align-items:center;gap:3px;padding:0 6px;border-radius:5px;background:#EFF6FF;
    border:1px solid #93C5FD;color:#1D4ED8;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;font-weight:700;cursor:pointer;vertical-align:baseline}
  .cqa-ref-inline:hover{background:#2563EB;color:#fff;border-color:#2563EB}

  .cqa-refs{border-top:1px solid #E2E8F0;padding-top:9px;display:flex;flex-direction:column;gap:6px}
  .cqa-refs-title{font-size:11.5px;font-weight:800;color:#475569}
  .cqa-refs-strip{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
  .cqa-rcard{width:218px!important;margin:0!important;flex:0 0 218px!important;display:flex;gap:8px;padding:7px;border-radius:9px;border:1px solid #E2E8F0;background:#F8FAFC;
    cursor:pointer;transition:.14s;text-align:left;font-family:inherit}
  .cqa-rcard:hover{border-color:#2563EB;background:#EFF6FF}
  .cqa-rthumb{position:relative;flex:0 0 42px;width:42px;height:62px;border-radius:7px;overflow:hidden;background:#1E293B;border:1px solid #CBD5E1}
  .cqa-rthumb img{width:100%;height:100%;object-fit:cover;display:block}
  .cqa-rplay{position:absolute;right:3px;bottom:3px;width:18px;height:18px;border-radius:50%;background:rgba(15,23,42,.78);
    color:#fff;display:grid;place-items:center;font-size:8px;padding-left:1.5px}
  .cqa-rcard:hover .cqa-rplay{background:#2563EB}
  .cqa-rinfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .cqa-rname{font-size:11.5px;font-weight:700;color:#0F172A;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.3}
  .cqa-rmeta{font-size:10.5px;color:#475569;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

  .cqa-err{background:#FEF2F2;border:1px solid #FECACA;color:#B91C1C;border-radius:8px;padding:8px 11px;font-size:12.2px}

  .cqa-foot{padding:11px 16px;border-top:1px solid #E2E8F0;background:#FFFFFF;display:flex;flex-direction:column;gap:7px;flex-shrink:0}
  .cqa-attach-bar{display:none;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;background:#EFF6FF;border:1px solid #BFDBFE;font-size:12px;color:#1E3A8A}
  .cqa-attach-bar.show{display:flex}
  .cqa-attach-bar img{width:34px;height:34px;object-fit:cover;border-radius:5px;border:1px solid #93C5FD}
  .cqa-input-row{display:flex!important;gap:8px;align-items:flex-end;width:100%}
  .cqa-input{flex:1 1 auto!important;width:auto!important;min-width:0!important;margin:0!important;min-height:42px;max-height:130px;resize:none;
    border:1.5px solid #CBD5E1;border-radius:10px;padding:9px 12px;background:#FFFFFF;
    font:13.2px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#0F172A;outline:none}
  .cqa-input:focus{border-color:#2563EB;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
  .cqa-foot-hint{font-size:11px;color:#64748B;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center}

  /* Portal Compare & Reports (Clean Light Theme) */
  .cqa-card{background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;padding:13px 15px;display:flex;flex-direction:column;gap:10px}
  .cqa-drop{border:2px dashed #93C5FD;border-radius:11px;padding:18px 14px;text-align:center;background:#F8FAFF;cursor:pointer;transition:.15s}
  .cqa-drop:hover,.cqa-drop.dragover{border-color:#2563EB;background:#EFF6FF}
  .cqa-drop b{display:block;font-size:13.5px;color:#1D4ED8;margin-bottom:3px}
  .cqa-drop span{font-size:11.8px;color:#64748B}
  .cqa-vlist{display:flex;flex-direction:column;gap:8px}
  .cqa-vitem{border:1px solid #E2E8F0;border-radius:10px;padding:9px 11px;background:#F8FAFC;display:flex;flex-direction:column;gap:7px}
  .cqa-vitem-top{display:flex;align-items:center;gap:8px}
  .cqa-vnum{width:22px;height:22px;border-radius:6px;background:#2563EB;color:#fff;font-size:11.5px;font-weight:800;display:grid;place-items:center;flex-shrink:0}
  .cqa-vname{font-size:12.5px;font-weight:700;color:#0F172A;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cqa-vframes{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
  .cqa-vframes img{width:100%;height:68px;object-fit:cover;border-radius:6px;border:1px solid #CBD5E1;background:#0F172A}
  .cqa-vinputs{display:grid;grid-template-columns:1fr 1.6fr;gap:7px}
  .cqa-field-in{width:100%!important;margin:0!important;padding:6px 9px!important;font-size:12px!important;border:1px solid #CBD5E1!important;border-radius:7px!important;background:#fff!important;color:#0F172A!important;outline:none}
  .cqa-field-in:focus{border-color:#2563EB!important;box-shadow:0 0 0 2px rgba(37,99,235,.12)!important}
  .cqa-field-ta{width:100%!important;margin:0!important;padding:8px 10px!important;font-size:12.3px!important;line-height:1.55!important;border:1px solid #CBD5E1!important;border-radius:8px!important;background:#fff!important;color:#0F172A!important;outline:none;resize:vertical;font-family:inherit}
  .cqa-field-ta:focus{border-color:#2563EB!important;box-shadow:0 0 0 2px rgba(37,99,235,.12)!important}
  .cqa-lbl{display:block;font-size:11.8px;font-weight:700;color:#334155;margin:0 0 5px!important}
  .cqa-wk-picker{display:flex;flex-wrap:wrap;gap:6px}
  .cqa-wk-btn{width:auto!important;margin:0!important;cursor:pointer;padding:5px 10px;border-radius:8px;border:1px solid #CBD5E1;background:#F8FAFC;color:#334155;
    font-family:ui-monospace,Menlo,monospace;font-size:11.8px;font-weight:700;transition:.14s}
  .cqa-wk-btn:hover{border-color:#2563EB;color:#1D4ED8;background:#EFF6FF}
  .cqa-wk-btn.active{background:#2563EB!important;border-color:#2563EB!important;color:#FFFFFF!important}
  .cqa-wk-btn.none-opt.active{background:#475569!important;border-color:#475569!important;color:#FFFFFF!important}
  .cqa-rep-card{background:#FFFFFF;border:1px solid #E2E8F0;border-radius:11px;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
  .cqa-rep-thumbs{display:flex;gap:6px;overflow-x:auto}
  .cqa-rep-thumbs img{width:46px;height:66px;object-fit:cover;border-radius:6px;border:1px solid #CBD5E1;flex-shrink:0}
  .cqa-rep-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:#64748B}
  .cqa-rep-actions{display:flex;flex-wrap:wrap;gap:6px}

  .cqa-card-ask{width:auto!important;margin:0 0 0 6px!important;display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:6px;
    border:1px solid #93C5FD;background:#EFF6FF;color:#1D4ED8;font-size:11px;font-weight:700;cursor:pointer;vertical-align:middle}
  .cqa-card-ask:hover{background:#2563EB;color:#fff;border-color:#2563EB}

  dialog.cqa-vmodal{max-width:min(94vw,660px);width:100%;border:0;border-radius:14px;padding:0;overflow:hidden;box-shadow:0 20px 55px rgba(15,23,42,.35)}
  dialog.cqa-vmodal::backdrop{background:rgba(15,23,42,.68)}
  .cqa-vm-head{padding:11px 15px;border-bottom:1px solid #E2E8F0;display:flex;align-items:center;gap:8px;background:#fff}
  .cqa-vm-head b{flex:1;font-size:13.2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cqa-vm-body{background:#0B1120;display:flex;justify-content:center}
  .cqa-vm-body video{width:100%;max-height:72vh;object-fit:contain;background:#000}
  `;

  const state = {
    open: false,
    wide: false,
    tab: "chat",
    chatPeriod: portalWeeks[0] || (/^\d{8}$/.test(period) ? period : "portal"),
    busy: false,
    history: [],
    refMap: {},
    pendingImage: "",
    focusMd5: "",
    focusReportId: 0,
    focusReportTitle: "",
    plugins: [],
    comparePeriod: portalWeeks[0] || (/^\d{8}$/.test(period) ? period : ""),
    compareIncludeBench: portalWeeks.length > 0 || /^\d{8}$/.test(period),
    compareItems: [],
    compareBusy: false,
    reportsList: [],
    reportsLoaded: false,
    activeReport: null,
  };

  async function postAgent(payload) {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Agent-Token": agentToken },
      body: JSON.stringify(Object.assign({ account, label, agent_token: agentToken }, payload)),
    });
    const data = await resp.json().catch(() => ({ ok: false, error: "HTTP " + resp.status }));
    if (!resp.ok || !data.ok) throw new Error(data.error || ("请求失败 (" + resp.status + ")"));
    return data;
  }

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
          return `<button type="button" class="cqa-ref-inline" data-cqa-md5="${esc(key)}" title="点击播放该素材原视频">▶ ${esc(key)}</button>`;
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
      html += '<div class="cqa-tbl-wrap"><table>';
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
      const timer = setTimeout(() => fail("视频解码超时（建议 MP4 H.264）"), 25000);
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
          const times = dur <= 1.8
            ? [0.15, dur * 0.5, Math.max(0.15, dur - 0.15)]
            : [Math.min(0.8, dur * 0.08), Math.min(2.6, dur * 0.22), dur * 0.44, dur * 0.68, Math.max(dur * 0.86, dur - 0.6)];
          const uniq = [];
          for (const t of times) {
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
        btn.textContent = "✅ 已复制";
        setTimeout(() => { btn.textContent = old; }, 1600);
      }, () => {});
    }
  }

  function mount() {
    if (!document.body || document.getElementById("cqaFab")) return;
    const st = document.createElement("style");
    st.id = "cqaStyle";
    st.textContent = CSS;
    document.head.appendChild(st);

    const sparkSvg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L14.55 9.45L22 12L14.55 14.55L12 22L9.45 14.55L2 12L9.45 9.45L12 2Z"/><circle cx="18.6" cy="5.4" r="1.45" opacity=".82"/></svg>';

    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "cqaFab";
    fab.className = "cqa-fab";
    fab.setAttribute("aria-label", "打开 AI 素材问答助手");
    fab.innerHTML = `${sparkSvg}<span class="cqa-fab-dot"></span><span class="cqa-fab-tip">${isPortal ? "AI 素材助手 · 问答 & 视频对比" : "AI 素材问答助手 · DeepSeek"}</span>`;

    const mask = document.createElement("div");
    mask.className = "cqa-mask";

    const drawer = document.createElement("aside");
    drawer.className = "cqa-drawer";
    const weekLabel = /^\d{8}$/.test(period) ? period + " 期" : "全期总览";

    const tabsHtml = isPortal ? `
      <div class="cqa-tabs" id="cqaTabs">
        <button type="button" class="cqa-tab active" data-tab="chat">💬 问答助手</button>
        <button type="button" class="cqa-tab" data-tab="compare">⚖️ 批量视频对比</button>
        <button type="button" class="cqa-tab" data-tab="reports">📚 我的报告库 <span class="cqa-tab-cnt" id="cqaRepCnt">0</span></button>
      </div>
    ` : "";

    const compareAndReportsHtml = isPortal ? `
      <div class="cqa-pane" id="cqaPaneCompare">
        <div class="cqa-body">
          <div class="cqa-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <strong style="font-size:14px">⚖️ 批量上传自有视频做横向对比分析</strong>
              <span class="cqa-badge">内置内部同款对比 Skill · 自动存库</span>
            </div>
            <div style="font-size:12px;color:#475569">
              一次选择 <b>2~10 条</b> 自有视频（MP4 / MOV / WebM）或分镜图，浏览器本地自动抽帧（每条 4 帧），由 DeepSeek 多模态引擎生成规范对比报告并自动存入你的专属数据库。
            </div>
            <input type="file" id="cqaVidInput" accept="video/*,image/*" multiple style="display:none">
            <div class="cqa-drop" id="cqaVidDrop">
              <b>📁 点击选择或拖拽 2~10 条自有视频 / 图片到这里</b>
              <span>支持多选批量上传 · 浏览器本地秒级抽帧</span>
            </div>
            <div class="cqa-vlist" id="cqaVidList"></div>
          </div>

          <div class="cqa-card">
            <div>
              <label class="cqa-lbl" for="cqaCmpTitle">报告标题</label>
              <input type="text" id="cqaCmpTitle" class="cqa-field-in" placeholder="例如：12月面霜3条测试素材横向对比">
            </div>
            <div>
              <label class="cqa-lbl" for="cqaCmpDims">对比分析维度（可自由修改，每项会输出独立对比章节）</label>
              <textarea id="cqaCmpDims" class="cqa-field-ta" rows="5">${esc(DEFAULT_DIMENSIONS)}</textarea>
            </div>
            <div>
              <label class="cqa-lbl">📅 选择对标的周报期数（点击按钮切换，改版建议中对标该期大盘 Top 5）</label>
              <div class="cqa-wk-picker" id="cqaBenchWeeksBar"></div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button type="button" class="cqa-btn cqa-primary" id="cqaRunCmpBtn" style="padding:8px 16px;font-size:13px" disabled>🚀 开始生成对比分析报告</button>
              <button type="button" class="cqa-btn" id="cqaClearCmpBtn">清空已选视频</button>
              <span id="cqaCmpStatus" style="font-size:12px;color:#475569">请至少上传 2 条视频/素材</span>
            </div>
          </div>

          <div id="cqaCmpResultBox" style="display:none" class="cqa-card"></div>
        </div>
      </div>

      <div class="cqa-pane" id="cqaPaneReports">
        <div class="cqa-body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div>
              <strong style="font-size:14px">📚 我的自有素材对比报告库</strong>
              <div style="font-size:11.8px;color:#64748B">仅当前账号（${esc(label)}）可见，严格按账号隔离存储</div>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="cqa-btn cqa-sm cqa-primary" id="cqaNewCmpFromLibBtn">＋ 新建视频对比</button>
              <button type="button" class="cqa-btn cqa-sm" id="cqaRefreshRepBtn">🔄 刷新</button>
            </div>
          </div>
          <div id="cqaReportsContent"></div>
        </div>
      </div>
    ` : "";

    drawer.innerHTML = `
      <div class="cqa-head">
        <div class="cqa-head-title">
          <span class="cqa-spark-mini">${sparkSvg}</span>
          <span>${isPortal ? "AI Agent 工作台" : "AI 素材问答助手"}</span>
          ${isPortal && portalWeeks.length
            ? `<select id="cqaPeriodSel" style="width:auto!important;margin:0!important;padding:3px 8px;border-radius:999px;border:1px solid #BFDBFE;background:#EFF6FF;color:#1D4ED8;font-size:11.5px;font-weight:700;outline:none;cursor:pointer">${portalWeeks.map((w) => `<option value="${esc(w)}">${esc(w)} 期</option>`).join("")}</select>`
            : `<span class="cqa-badge">${esc(weekLabel)}</span>`}
        </div>
        ${!isPortal ? '<a class="cqa-btn" href="../index.html#compare" title="前往 Agent 模式批量上传视频做对比">⚖️ 视频对比 ↗</a>' : ""}
        <button type="button" class="cqa-btn" id="cqaWideBtn">加宽</button>
        <button type="button" class="cqa-btn" id="cqaClearBtn">清空</button>
        <button type="button" class="cqa-btn" id="cqaCloseBtn">关闭</button>
      </div>
      ${tabsHtml}
      <div class="cqa-pane active" id="cqaPaneChat">
        <div class="cqa-body" id="cqaBody">
          <div class="cqa-welcome" id="cqaWelcome">
            <h4>你好，${esc(label)} 👋</h4>
            <p>我已接入本期周报全量素材明细、剧情标 v4.0、脚本框架与月度方法论，支持<b>检索排行、画面多模态拆解（看关键帧 / 传图诊断）</b>与改编脚本生成。点击回答里的 <code>▶ MD5</code> 可直接播放原视频。</p>
            <div class="cqa-chips" id="cqaChips">
              <button type="button" class="cqa-chip" data-q="本周消耗 Top 5 素材有什么共同点？请列出 MD5 和核心开篇钩子">本周 Top 5 共同点</button>
              <button type="button" class="cqa-chip" data-q="总结一下本期剧情类素材里，最容易起量的前 3 个细分套路并举例">剧情类爆款套路</button>
              <button type="button" class="cqa-chip" data-q="对比本周品牌与非品牌跑量素材的差异，并给出 2 条可执行改编方向">品牌 vs 非品牌差异</button>
              <button type="button" class="cqa-chip" data-q="帮我挑一条本周高增长的贴片面膜或面霜素材，拆解它的前3秒画面与脚本结构">拆解一条高增长素材</button>
            </div>
            <div class="cqa-chips" id="cqaPlugChips" style="margin-top:7px"></div>
          </div>
        </div>
        <div class="cqa-foot">
          <div class="cqa-attach-bar" id="cqaAttachBar">
            <img id="cqaAttachThumb" alt="">
            <span id="cqaAttachText" style="flex:1"></span>
            <button type="button" class="cqa-btn cqa-sm" id="cqaAttachClear">移除</button>
          </div>
          <div class="cqa-input-row">
            <input type="file" id="cqaImgInput" accept="image/*" style="display:none">
            <button type="button" class="cqa-btn" id="cqaImgBtn" title="上传自家素材截图进行多模态诊断（也支持直接粘贴截图）" style="height:42px;padding:0 11px">🖼️</button>
            <textarea id="cqaInput" class="cqa-input" rows="1" placeholder="输入问题（可问品类排行、画面拆解、脚本改编，或粘贴/上传素材截图诊断）..."></textarea>
            <button type="button" class="cqa-btn cqa-primary" id="cqaSendBtn" style="height:42px;padding:0 16px">发送</button>
          </div>
          <div class="cqa-foot-hint">
            <span>Enter 发送 · Shift+Enter 换行 · 支持 Ctrl+V 粘贴截图</span>
            <span id="cqaFootTag">DeepSeek 多模态 Harness</span>
          </div>
        </div>
      </div>
      ${compareAndReportsHtml}
    `;

    const modal = document.createElement("dialog");
    modal.className = "cqa-vmodal";
    modal.innerHTML = `
      <div class="cqa-vm-head">
        <b id="cqaVmTitle">素材原视频</b>
        <a id="cqaVmOpen" class="cqa-btn" href="#" target="_blank" rel="noopener">新窗口打开 ↗</a>
        <button type="button" class="cqa-btn" id="cqaVmClose">关闭</button>
      </div>
      <div class="cqa-vm-body"><video id="cqaVmVideo" controls playsinline preload="metadata"></video></div>
    `;

    document.body.append(fab, mask, drawer, modal);

    const bodyEl = drawer.querySelector("#cqaBody");
    const inputEl = drawer.querySelector("#cqaInput");
    const sendBtn = drawer.querySelector("#cqaSendBtn");
    const attachBar = drawer.querySelector("#cqaAttachBar");
    const attachThumb = drawer.querySelector("#cqaAttachThumb");
    const attachText = drawer.querySelector("#cqaAttachText");
    const imgInput = drawer.querySelector("#cqaImgInput");
    const plugChips = drawer.querySelector("#cqaPlugChips");
    const footTag = drawer.querySelector("#cqaFootTag");
    const periodSel = drawer.querySelector("#cqaPeriodSel");
    if (periodSel) {
      periodSel.onchange = () => { state.chatPeriod = periodSel.value || "portal"; };
    }

    function switchTab(tabName) {
      if (!isPortal) return;
      state.tab = tabName;
      drawer.querySelectorAll(".cqa-tab").forEach((b) => b.classList.toggle("active", b.getAttribute("data-tab") === tabName));
      drawer.querySelector("#cqaPaneChat")?.classList.toggle("active", tabName === "chat");
      drawer.querySelector("#cqaPaneCompare")?.classList.toggle("active", tabName === "compare");
      drawer.querySelector("#cqaPaneReports")?.classList.toggle("active", tabName === "reports");
      drawer.querySelector("#cqaClearBtn").style.display = tabName === "chat" ? "" : "none";
      if (tabName === "reports") loadMyReports(false);
      if (tabName === "chat") setTimeout(() => inputEl.focus(), 80);
    }

    drawer.querySelector("#cqaTabs")?.addEventListener("click", (e) => {
      const b = e.target.closest(".cqa-tab[data-tab]");
      if (b) switchTab(b.getAttribute("data-tab"));
    });

    async function syncPlugins() {
      try {
        const data = await postAgent({ action: "client_config" });
        const list = (data.plugins || []).filter((p) => isPortal || p.id !== "internal_compare_skill");
        state.plugins = list;
        const se = data.search_engine && data.search_engine.enabled ? " · 🌐 联网搜索" : "";
        footTag.textContent = `DeepSeek Harness · ${list.length} 插件${se}`;
        plugChips.innerHTML = list.map((p) => {
          if (isPortal && p.id === "internal_compare_skill") {
            return `<button type="button" class="cqa-chip cqa-plug" data-open-compare="1" title="${esc(p.description)}">⚖️ ${esc(p.trigger_chip || p.name)}</button>`;
          }
          const prompt = p.prompt_example || `请使用「${p.name}」分析本期周报`;
          return `<button type="button" class="cqa-chip cqa-plug" data-plug-id="${esc(p.id)}" data-q="${esc(prompt)}" title="${esc(p.description)}">🧩 ${esc(p.trigger_chip || p.name)}</button>`;
        }).join("");
      } catch (_) {}
    }

    function updateAttachUI() {
      if (state.pendingImage || state.focusMd5 || state.focusReportId) {
        attachBar.classList.add("show");
        attachThumb.style.display = state.pendingImage ? "block" : "none";
        if (state.pendingImage) attachThumb.src = state.pendingImage;
        const parts = [];
        if (state.focusMd5) parts.push("已锁定素材 [" + state.focusMd5.slice(0, 8) + "]");
        if (state.focusReportId) parts.push(`已锁定对比报告 #${state.focusReportId}《${state.focusReportTitle}》`);
        if (state.pendingImage) parts.push("已附带截图（多模态视觉分析）");
        attachText.textContent = parts.join(" · ");
      } else {
        attachBar.classList.remove("show");
      }
    }

    function openDrawer(opts) {
      state.open = true;
      mask.classList.add("open");
      drawer.classList.add("open");
      syncPlugins();
      if (isPortal && !state.reportsLoaded) loadMyReports(true);
      if (isPortal && opts && opts.tab) switchTab(opts.tab);
      if (opts && opts.focusMd5) { state.focusMd5 = opts.focusMd5; updateAttachUI(); }
      if (opts && opts.prefill) inputEl.value = opts.prefill;
      if (state.tab === "chat") setTimeout(() => inputEl.focus(), 120);
    }
    function closeDrawer() {
      state.open = false;
      mask.classList.remove("open");
      drawer.classList.remove("open");
    }

    function openVideoModal(md5Key) {
      const ref = state.refMap[md5Key.slice(0, 8).toLowerCase()];
      if (!ref) return;
      const vurl = safeUrl(ref.video_url);
      if (!vurl) return;
      modal.querySelector("#cqaVmTitle").textContent = `${ref.name} [${ref.md5_8}]`;
      modal.querySelector("#cqaVmOpen").href = vurl;
      const vid = modal.querySelector("#cqaVmVideo");
      vid.src = vurl;
      if (typeof modal.showModal === "function") modal.showModal();
      else window.open(vurl, "_blank", "noopener");
    }
    modal.querySelector("#cqaVmClose").onclick = () => {
      const vid = modal.querySelector("#cqaVmVideo");
      vid.pause(); vid.removeAttribute("src"); vid.load();
      modal.close();
    };
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.querySelector("#cqaVmClose").click(); });

    fab.onclick = () => openDrawer();
    mask.onclick = closeDrawer;
    drawer.querySelector("#cqaCloseBtn").onclick = closeDrawer;
    drawer.querySelector("#cqaWideBtn").onclick = () => {
      state.wide = !state.wide;
      drawer.classList.toggle("wide", state.wide);
      drawer.querySelector("#cqaWideBtn").textContent = state.wide ? "窄屏" : "加宽";
    };
    drawer.querySelector("#cqaClearBtn").onclick = () => {
      if (state.busy) return;
      state.history = []; state.pendingImage = ""; state.focusMd5 = ""; state.focusReportId = 0; state.focusReportTitle = "";
      updateAttachUI();
      bodyEl.querySelectorAll(".cqa-msg").forEach((n) => n.remove());
    };
    drawer.querySelector("#cqaAttachClear").onclick = () => {
      state.pendingImage = ""; state.focusMd5 = ""; state.focusReportId = 0; state.focusReportTitle = "";
      updateAttachUI();
    };
    drawer.querySelector("#cqaImgBtn").onclick = () => imgInput.click();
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

    drawer.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-compare]")) { switchTab("compare"); return; }
      const chip = e.target.closest(".cqa-chip[data-q]");
      if (chip) { askQuestion(chip.getAttribute("data-q"), chip.getAttribute("data-plug-id") || ""); return; }
      const refBtn = e.target.closest("[data-cqa-md5]");
      if (refBtn) { openVideoModal(refBtn.getAttribute("data-cqa-md5")); return; }
    });

    async function askQuestion(rawQ, pluginId) {
      const q = String(rawQ != null ? rawQ : inputEl.value).trim();
      if (!q || state.busy) return;
      state.busy = true; sendBtn.disabled = true; inputEl.value = "";
      const imgData = state.pendingImage;
      const focus = state.focusMd5;
      const focusRepId = state.focusReportId;
      state.pendingImage = ""; state.focusMd5 = "";
      updateAttachUI();

      const msgWrap = document.createElement("div");
      msgWrap.className = "cqa-msg";
      const qEl = document.createElement("div");
      qEl.className = "cqa-q";
      qEl.textContent = (focus ? `[针对素材 ${focus.slice(0, 8)}] ` : "") + (focusRepId ? `[对比报告 #${focusRepId}] ` : "") + q;
      if (imgData) { const im = document.createElement("img"); im.src = imgData; qEl.appendChild(im); }
      const aEl = document.createElement("div");
      aEl.className = "cqa-a";
      aEl.innerHTML = `<div class="cqa-a-head"><span class="cqa-pulse"></span><span>Agent 正在检索本期素材与方法论并深度推理…</span></div>`;
      msgWrap.append(qEl, aEl);
      bodyEl.appendChild(msgWrap);
      bodyEl.scrollTop = bodyEl.scrollHeight;

      try {
        const data = await postAgent({
          action: "chat",
          period: isPortal ? state.chatPeriod : period,
          page: isPortal ? "agent_mode" : page,
          session_id: sessionId,
          question: q,
          focus_md5: focus,
          focus_report_id: focusRepId || undefined,
          plugin_id: pluginId || undefined,
          image_data_url: imgData || undefined,
          history: state.history.slice(-5),
        });
        const refs = Array.isArray(data.references) ? data.references : [];
        refs.forEach((r) => { if (r && r.md5) state.refMap[r.md5.slice(0, 8).toLowerCase()] = r; });
        const steps = Array.isArray(data.steps) ? data.steps : [];
        const sec = ((data.latency_ms || 0) / 1000).toFixed(1);
        let inner = `<div class="cqa-a-head"><b>DeepSeek 助手</b><span>· ${esc(data.model_used || "")}</span><span>· ${sec}s</span></div>`;
        if (steps.length) {
          inner += `<details class="cqa-steps"><summary>🔎 已执行 ${steps.length} 步工具查证（展开查看）</summary><ol class="cqa-step-list">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></details>`;
        }
        inner += `<div class="cqa-md">${renderMd(data.answer, state.refMap)}</div>`;
        if (refs.length) {
          inner += `<div class="cqa-refs"><div class="cqa-refs-title">🎬 引用素材（点击卡片直接播放原视频）</div><div class="cqa-refs-strip">`
            + refs.map((r) => {
              const cov = safeUrl(r.cover_url);
              const meta = [r.consume != null ? `消耗 ${fmtNum(r.consume)}万` : "", r.ctr != null ? `CTR ${fmtNum(r.ctr, 2)}%` : "", r.drama_label || ""].filter(Boolean).join(" · ");
              return `<button type="button" class="cqa-rcard" data-cqa-md5="${esc(r.md5_8)}">
                <div class="cqa-rthumb">${cov ? `<img src="${esc(cov)}" alt="">` : ""}<span class="cqa-rplay">▶</span></div>
                <div class="cqa-rinfo">
                  <div class="cqa-rname">${esc(r.name)}</div>
                  <div class="cqa-rmeta">${esc(meta)}</div>
                  <div class="cqa-rmeta">🆔 ${esc(r.md5_8)}</div>
                </div>
              </button>`;
            }).join("") + `</div></div>`;
        }
        aEl.innerHTML = inner;
        state.history.push({ question: q, answer: data.answer });
      } catch (err) {
        aEl.innerHTML = `<div class="cqa-err">⚠️ ${esc(err && err.message ? err.message : String(err))}</div>`;
      } finally {
        state.busy = false; sendBtn.disabled = false;
        bodyEl.scrollTop = bodyEl.scrollHeight;
      }
    }

    sendBtn.onclick = () => askQuestion();
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askQuestion(); }
    });

    // Portal-only Batch Video Compare + Report Vault
    let loadMyReports = async () => {};
    if (isPortal) {
      const vidInput = drawer.querySelector("#cqaVidInput");
      const vidDrop = drawer.querySelector("#cqaVidDrop");
      const vidList = drawer.querySelector("#cqaVidList");
      const cmpTitle = drawer.querySelector("#cqaCmpTitle");
      const cmpDims = drawer.querySelector("#cqaCmpDims");
      const benchBar = drawer.querySelector("#cqaBenchWeeksBar");
      const runCmpBtn = drawer.querySelector("#cqaRunCmpBtn");
      const cmpStatus = drawer.querySelector("#cqaCmpStatus");
      const cmpResultBox = drawer.querySelector("#cqaCmpResultBox");
      const repCntEl = drawer.querySelector("#cqaRepCnt");
      const reportsContent = drawer.querySelector("#cqaReportsContent");

      function renderBenchWeeks() {
        const btns = portalWeeks.map((w) => {
          const active = state.compareIncludeBench && state.comparePeriod === w;
          return `<button type="button" class="cqa-wk-btn${active ? " active" : ""}" data-bwk="${esc(w)}">${active ? "✓ " : ""}${esc(w)} 期</button>`;
        });
        btns.push(`<button type="button" class="cqa-wk-btn none-opt${!state.compareIncludeBench ? " active" : ""}" data-bwk="__none__">🚫 不对标周报</button>`);
        benchBar.innerHTML = btns.join("");
      }
      renderBenchWeeks();
      benchBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-bwk]");
        if (!b) return;
        const v = b.getAttribute("data-bwk");
        if (v === "__none__") state.compareIncludeBench = false;
        else { state.compareIncludeBench = true; state.comparePeriod = v; }
        renderBenchWeeks();
      });

      function renderCompareQueue() {
        const items = state.compareItems;
        const ready = items.filter((x) => x.status === "ready").length;
        const extracting = items.some((x) => x.status === "extracting");
        runCmpBtn.disabled = state.compareBusy || extracting || ready < 2;
        if (!items.length) {
          vidList.innerHTML = "";
          cmpStatus.textContent = "请至少上传 2 条视频/素材（最多 10 条）";
          return;
        }
        cmpStatus.textContent = extracting
          ? "正在本地抽帧解码中…"
          : (ready < 2 ? `已就绪 ${ready} 条，再上传 ${2 - ready} 条即可对比` : `已就绪 ${ready} 条素材，点击开始生成报告`);
        if (!cmpTitle.value.trim() && ready >= 2) {
          cmpTitle.value = `自有素材横向对比 (${ready}条) · ${new Date().toISOString().slice(0, 10)}`;
        }
        vidList.innerHTML = items.map((it, idx) => `
          <div class="cqa-vitem">
            <div class="cqa-vitem-top">
              <span class="cqa-vnum">${idx + 1}</span>
              <span class="cqa-vname" title="${esc(it.name)}">${esc(it.name)}</span>
              <span style="font-size:11px;color:#64748B;white-space:nowrap">${it.status === "extracting" ? "⏳ 抽帧中…" : it.status === "error" ? "❌ 失败" : (it.duration_sec ? it.duration_sec.toFixed(1) + "s · " : "") + it.frames.length + "帧"}</span>
              <button type="button" class="cqa-btn cqa-sm cqa-danger" data-rm-vid="${esc(it.id)}">移除</button>
            </div>
            ${it.status === "error" ? `<div class="cqa-err">${esc(it.error || "抽帧失败")}</div>` : ""}
            ${it.frames.length ? `<div class="cqa-vframes">${it.frames.map((f) => `<img src="${f}" alt="">`).join("")}</div>` : ""}
            <div class="cqa-vinputs">
              <input type="text" class="cqa-field-in" data-vfield="group_tag" data-vid="${esc(it.id)}" value="${esc(it.group_tag)}" placeholder="分组/版本（如：高消耗版 / 剧情A）">
              <input type="text" class="cqa-field-in" data-vfield="metrics_note" data-vid="${esc(it.id)}" value="${esc(it.metrics_note)}" placeholder="可选备注/数据（如：消耗5万, CTR 3.2%）">
            </div>
          </div>
        `).join("");
      }

      async function addCompareFiles(fileList) {
        const files = Array.from(fileList || []).filter((f) => f && ((f.type || "").startsWith("video/") || (f.type || "").startsWith("image/") || /\.(mp4|mov|webm|m4v|jpg|jpeg|png|webp)$/i.test(f.name)));
        if (!files.length) return;
        const slots = Math.max(0, 10 - state.compareItems.length);
        for (const f of files.slice(0, slots)) {
          const rec = { id: "v_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6), name: f.name, duration_sec: 0, frames: [], group_tag: "", metrics_note: "", status: "extracting", error: "" };
          state.compareItems.push(rec);
          renderCompareQueue();
          try { const out = await extractVideoKeyframes(f); rec.duration_sec = out.duration_sec; rec.frames = out.frames; rec.status = "ready"; }
          catch (err) { rec.status = "error"; rec.error = err && err.message ? err.message : String(err); }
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
      drawer.querySelector("#cqaClearCmpBtn").onclick = () => {
        if (state.compareBusy) return;
        state.compareItems = []; cmpResultBox.style.display = "none"; cmpResultBox.innerHTML = "";
        renderCompareQueue();
      };

      function renderReportInto(container, rep, showBack) {
        const thumbs = (Array.isArray(rep.videos_meta) ? rep.videos_meta : []).filter((v) => v && v.thumb_data_url)
          .map((v) => `<div style="text-align:center;flex-shrink:0"><img src="${v.thumb_data_url}" alt="" style="width:52px;height:74px;object-fit:cover;border-radius:6px;border:1px solid #CBD5E1"><div style="font-size:10px;color:#475569">素材${v.index}</div></div>`).join("");
        container.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:1px solid #E2E8F0;padding-bottom:8px">
            <div>
              <strong style="font-size:14.5px;color:#0F172A">✅ ${esc(rep.title)}</strong>
              <div class="cqa-rep-meta"><span>报告 #${rep.id}</span><span>· ${rep.n_videos} 条素材</span>${rep.period ? `<span>· 对标 ${esc(rep.period)} 期</span>` : ""}<span>· ${esc(fmtTs(rep.created_at))}</span></div>
            </div>
            <div class="cqa-rep-actions">
              ${showBack ? `<button type="button" class="cqa-btn cqa-sm" data-rbk="1">← 返回列表</button>` : ""}
              <button type="button" class="cqa-btn cqa-sm cqa-primary" data-rask="1">✦ 追问这份报告</button>
              <button type="button" class="cqa-btn cqa-sm" data-rcp="1">📋 复制 MD</button>
              <button type="button" class="cqa-btn cqa-sm" data-rdl="1">⬇ 下载 .md</button>
              ${showBack ? `<button type="button" class="cqa-btn cqa-sm cqa-danger" data-rdel="1">删除</button>` : `<button type="button" class="cqa-btn cqa-sm" data-rlib="1">📚 去报告库</button>`}
            </div>
          </div>
          ${thumbs ? `<div class="cqa-rep-thumbs">${thumbs}</div>` : ""}
          <div class="cqa-md">${renderMd(rep.report_md || "", state.refMap)}</div>
        `;
        container.querySelector("[data-rcp]")?.addEventListener("click", (ev) => copyText(rep.report_md || "", ev.currentTarget));
        container.querySelector("[data-rdl]")?.addEventListener("click", () => downloadMd(`对比报告_${rep.id}.md`, rep.report_md || ""));
        container.querySelector("[data-rlib]")?.addEventListener("click", () => switchTab("reports"));
        container.querySelector("[data-rask]")?.addEventListener("click", () => {
          state.focusReportId = Number(rep.id); state.focusReportTitle = String(rep.title || "");
          updateAttachUI(); switchTab("chat");
          inputEl.value = `基于刚才的对比报告《${rep.title}》，请给我写一版可直接开拍的迭代分镜脚本。`;
          inputEl.focus();
        });
        container.querySelector("[data-rbk]")?.addEventListener("click", () => { state.activeReport = null; renderReportsList(); });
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
        cmpStatus.textContent = `⏳ 正在将 ${ready.length} 条素材关键帧发往 DeepSeek 多模态引擎对比分析…`;
        cmpResultBox.style.display = "block";
        cmpResultBox.innerHTML = `<div class="cqa-a-head"><span class="cqa-pulse"></span><span>正在运行「内部同款·多素材对比分析 Skill」，生成后自动入库…</span></div>`;
        try {
          const res = await postAgent({
            action: "compare_videos",
            title: cmpTitle.value.trim() || `自有素材横向对比 (${ready.length}条)`,
            dimensions: cmpDims.value.trim() || DEFAULT_DIMENSIONS,
            period: state.compareIncludeBench ? state.comparePeriod : "",
            include_benchmark: state.compareIncludeBench,
            skill_id: "internal_compare_skill",
            videos: ready.map((x) => ({ name: x.name, group_tag: x.group_tag, metrics_note: x.metrics_note, duration_sec: x.duration_sec, frames: x.frames })),
          });
          cmpStatus.textContent = `✅ 报告 #${res.report.id} 已生成并存入专属数据库！`;
          renderReportInto(cmpResultBox, res.report, false);
          loadMyReports(true);
        } catch (err) {
          cmpStatus.textContent = "❌ 生成失败";
          cmpResultBox.innerHTML = `<div class="cqa-err">⚠️ ${esc(err && err.message ? err.message : String(err))}</div>`;
        } finally {
          state.compareBusy = false; renderCompareQueue();
        }
      };

      function renderReportsList() {
        if (state.activeReport) {
          reportsContent.innerHTML = `<div class="cqa-card" id="cqaRepDet"></div>`;
          renderReportInto(reportsContent.querySelector("#cqaRepDet"), state.activeReport, true);
          return;
        }
        const list = state.reportsList || [];
        repCntEl.textContent = String(list.length);
        if (!list.length) {
          reportsContent.innerHTML = `<div class="cqa-card" style="text-align:center;padding:24px 14px;color:#64748B">
            <div style="font-weight:700;color:#334155;margin-bottom:5px">专属报告库还是空的</div>
            <div style="font-size:12px;margin-bottom:10px">上传 2~10 条自家视频，30 秒生成内部同款横向对比报告并自动归档。</div>
            <button type="button" class="cqa-btn cqa-primary" id="cqaEmptyCmp">⚖️ 立即上传视频对比</button>
          </div>`;
          reportsContent.querySelector("#cqaEmptyCmp")?.addEventListener("click", () => switchTab("compare"));
          return;
        }
        reportsContent.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">` + list.map((r) => {
          const thumbs = (Array.isArray(r.videos_meta) ? r.videos_meta : []).filter((v) => v && v.thumb_data_url).slice(0, 6)
            .map((v) => `<img src="${v.thumb_data_url}" alt="">`).join("");
          return `<div class="cqa-rep-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <strong style="font-size:13.8px;color:#0F172A">#${r.id} · ${esc(r.title)}</strong>
              <span class="cqa-badge">${r.n_videos} 条素材</span>
            </div>
            ${thumbs ? `<div class="cqa-rep-thumbs">${thumbs}</div>` : ""}
            <div class="cqa-rep-meta"><span>${esc(fmtTs(r.created_at))}</span>${r.period ? `<span>· 对标 ${esc(r.period)} 期</span>` : ""}</div>
            <div class="cqa-rep-actions">
              <button type="button" class="cqa-btn cqa-sm cqa-primary" data-vrep="${r.id}">📄 查看完整报告</button>
              <button type="button" class="cqa-btn cqa-sm" data-arep="${r.id}" data-atitle="${esc(r.title)}">✦ 追问这份报告</button>
              <button type="button" class="cqa-btn cqa-sm cqa-danger" data-drep="${r.id}">删除</button>
            </div>
          </div>`;
        }).join("") + `</div>`;
      }

      loadMyReports = async function (silent = false) {
        if (!silent) reportsContent.innerHTML = `<div class="cqa-card" style="color:#64748B">正在读取专属报告库…</div>`;
        try {
          const res = await postAgent({ action: "list_client_reports" });
          state.reportsList = Array.isArray(res.reports) ? res.reports : [];
          state.reportsLoaded = true;
          repCntEl.textContent = String(state.reportsList.length);
          if (!silent) renderReportsList();
        } catch (err) {
          if (!silent) reportsContent.innerHTML = `<div class="cqa-err">⚠️ ${esc(err.message || err)}</div>`;
        }
      };

      drawer.querySelector("#cqaRefreshRepBtn").onclick = () => { state.activeReport = null; loadMyReports(false); };
      drawer.querySelector("#cqaNewCmpFromLibBtn").onclick = () => switchTab("compare");
      reportsContent.addEventListener("click", async (e) => {
        const vb = e.target.closest("[data-vrep]");
        if (vb) {
          const rid = Number(vb.getAttribute("data-vrep"));
          reportsContent.innerHTML = `<div class="cqa-card" style="color:#64748B">正在加载报告 #${rid}…</div>`;
          try { const res = await postAgent({ action: "get_client_report", report_id: rid }); state.activeReport = res.report; renderReportsList(); }
          catch (err) { reportsContent.innerHTML = `<div class="cqa-err">⚠️ ${esc(err.message || err)}</div>`; }
          return;
        }
        const ab = e.target.closest("[data-arep]");
        if (ab) {
          state.focusReportId = Number(ab.getAttribute("data-arep")); state.focusReportTitle = String(ab.getAttribute("data-atitle") || "");
          updateAttachUI(); switchTab("chat");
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

      window.STMCVipQA = {
        open: (opts) => openDrawer(opts),
        openAgent: () => {
          state.wide = true;
          drawer.classList.add("wide");
          drawer.querySelector("#cqaWideBtn").textContent = "窄屏";
          openDrawer({ tab: "chat" });
        },
        openCompare: () => {
          state.wide = true;
          drawer.classList.add("wide");
          drawer.querySelector("#cqaWideBtn").textContent = "窄屏";
          openDrawer({ tab: "compare" });
        },
        openReports: () => {
          state.wide = true;
          drawer.classList.add("wide");
          drawer.querySelector("#cqaWideBtn").textContent = "窄屏";
          openDrawer({ tab: "reports" });
        },
      };

      const h = (location.hash || "").toLowerCase();
      if (h === "#agent") setTimeout(() => window.STMCVipQA.openAgent(), 120);
      else if (h === "#compare") setTimeout(() => window.STMCVipQA.openCompare(), 120);
      else if (h === "#reports") setTimeout(() => window.STMCVipQA.openReports(), 120);
    }

    function injectCardButtons() {
      document.querySelectorAll(".md5-tag[data-md5]").forEach((tag) => {
        if (tag.dataset.cqaBound) return;
        tag.dataset.cqaBound = "1";
        const md5 = tag.getAttribute("data-md5") || "";
        if (!md5) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cqa-card-ask";
        btn.textContent = "✦ 问 AI";
        btn.title = "针对这条素材向 AI 助手提问（含画面与脚本拆解）";
        btn.onclick = (ev) => {
          ev.preventDefault(); ev.stopPropagation();
          openDrawer({ focusMd5: md5, prefill: "请拆解这条素材的前3秒画面、脚本钩子和起量原因，并给我一版可复刻改编建议。" });
        };
        tag.insertAdjacentElement("afterend", btn);
      });
    }
    injectCardButtons();
    const obs = new MutationObserver(() => injectCardButtons());
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener("DOMContentLoaded", mount);
  }
  setTimeout(mount, 80);
  setTimeout(mount, 400);
})();
