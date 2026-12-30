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
 * STMC VIP Weekly Report Lightweight Floating AI Q&A Drawer
 * - Clean single-pane Q&A experience for weekly report pages (no clutter).
 * - Sleek minimal 4-point AI spark icon (replaces boxy robot SVG).
 * - CSS-isolated from host pages so input box & send button never collide.
 * - Live-syncs enabled plugins & search engine from Supabase `client_config`.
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
  // Portal renders the full-screen Cyberpunk DeepSeek Harness console instead of a floating drawer
  if (period === "portal" || !endpoint || !agentToken) return;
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

  let sessionId = "";
  try {
    sessionId = sessionStorage.getItem("stmc_vip_qa_sid") || "";
    if (!sessionId) {
      sessionId = "qa_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem("stmc_vip_qa_sid", sessionId);
    }
  } catch { sessionId = "qa_" + Date.now().toString(36); }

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
  .cqa-drawer{position:fixed;top:0;right:0;bottom:0;width:min(660px,95vw);background:#FFFFFF;z-index:10021;
    box-shadow:0 18px 50px rgba(15,23,42,.22);transform:translateX(100%);transition:transform .24s cubic-bezier(.4,0,.2,1),width .2s;
    display:flex;flex-direction:column;color:#0F172A;font:13.5px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;text-align:left}
  .cqa-drawer,.cqa-drawer *{box-sizing:border-box}
  .cqa-drawer.open{transform:translateX(0)}
  .cqa-drawer.wide{width:min(940px,96vw)}

  .cqa-head{padding:13px 16px;border-bottom:1px solid #E2E8F0;display:flex;align-items:center;gap:7px;background:#FFFFFF;flex-shrink:0}
  .cqa-head-title{font-size:15px;font-weight:800;display:flex;align-items:center;gap:7px;margin-right:auto;min-width:0}
  .cqa-badge{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:#EFF6FF;color:#2563EB;border:1px solid #BFDBFE;white-space:nowrap}
  .cqa-btn{width:auto!important;flex:0 0 auto!important;margin:0!important;cursor:pointer;border:1px solid #CBD5E1;background:#FFFFFF;color:#334155;
    padding:5px 11px;border-radius:7px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:5px;
    transition:.14s;font-family:inherit;line-height:1.3;white-space:nowrap;text-decoration:none}
  .cqa-btn:hover:not(:disabled){border-color:#2563EB;color:#2563EB;background:#EFF6FF}
  .cqa-btn:disabled{opacity:.48;cursor:not-allowed}
  .cqa-btn.cqa-primary{background:#2563EB!important;border-color:#2563EB!important;color:#fff!important}
  .cqa-btn.cqa-primary:hover:not(:disabled){background:#1D4ED8!important;border-color:#1D4ED8!important;color:#fff!important}

  .cqa-body{flex:1;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:14px;background:#F8FAFC}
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
    busy: false,
    history: [],
    refMap: {},
    pendingImage: "",
    focusMd5: "",
    plugins: [],
  };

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

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("图片读取失败"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("图片解析失败"));
        img.onload = () => {
          const maxDim = 1024;
          let w = img.width, h = img.height;
          if (Math.max(w, h) > maxDim) {
            const r = maxDim / Math.max(w, h);
            w = Math.round(w * r);
            h = Math.round(h * r);
          }
          const cv = document.createElement("canvas");
          cv.width = w; cv.height = h;
          cv.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL("image/jpeg", 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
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
    fab.innerHTML = `${sparkSvg}<span class="cqa-fab-dot"></span><span class="cqa-fab-tip">AI 素材问答助手 · DeepSeek</span>`;

    const mask = document.createElement("div");
    mask.className = "cqa-mask";

    const drawer = document.createElement("aside");
    drawer.className = "cqa-drawer";
    const weekLabel = /^\d{8}$/.test(period) ? period + " 期" : "全期";
    drawer.innerHTML = `
      <div class="cqa-head">
        <div class="cqa-head-title">
          <span class="cqa-spark-mini">${sparkSvg}</span>
          <span>AI 素材问答助手</span>
          <span class="cqa-badge">${esc(weekLabel)}</span>
        </div>
        <a class="cqa-btn" href="../index.html#compare" title="前往 DeepSeek Harness 控制台进行批量视频对比">⚖️ 视频对比 ↗</a>
        <button type="button" class="cqa-btn" id="cqaWideBtn">加宽</button>
        <button type="button" class="cqa-btn" id="cqaClearBtn">清空</button>
        <button type="button" class="cqa-btn" id="cqaCloseBtn">关闭</button>
      </div>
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
          <button type="button" class="cqa-btn" id="cqaAttachClear" style="padding:2px 8px">移除</button>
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

    async function syncPlugins() {
      try {
        const resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Agent-Token": agentToken },
          body: JSON.stringify({ action: "client_config", account, label, agent_token: agentToken }),
        });
        const data = await resp.json().catch(() => null);
        if (!data || !data.ok) return;
        const list = (data.plugins || []).filter((p) => p.id !== "internal_compare_skill");
        state.plugins = list;
        const se = data.search_engine && data.search_engine.enabled ? " · 🌐 联网搜索" : "";
        footTag.textContent = `DeepSeek Harness · ${list.length} 插件${se}`;
        plugChips.innerHTML = list.map((p) => {
          const prompt = p.prompt_example || `请使用「${p.name}」分析本期周报`;
          return `<button type="button" class="cqa-chip cqa-plug" data-plug-id="${esc(p.id)}" data-q="${esc(prompt)}" title="${esc(p.description)}">🧩 ${esc(p.trigger_chip || p.name)}</button>`;
        }).join("");
      } catch (_) {}
    }

    function updateAttachUI() {
      if (state.pendingImage || state.focusMd5) {
        attachBar.classList.add("show");
        attachThumb.style.display = state.pendingImage ? "block" : "none";
        if (state.pendingImage) attachThumb.src = state.pendingImage;
        const parts = [];
        if (state.focusMd5) parts.push("已锁定素材 [" + state.focusMd5.slice(0, 8) + "]");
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
      if (opts && opts.focusMd5) {
        state.focusMd5 = opts.focusMd5;
        updateAttachUI();
      }
      if (opts && opts.prefill) {
        inputEl.value = opts.prefill;
      }
      setTimeout(() => inputEl.focus(), 120);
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
      state.history = [];
      state.pendingImage = "";
      state.focusMd5 = "";
      updateAttachUI();
      bodyEl.querySelectorAll(".cqa-msg").forEach((n) => n.remove());
    };
    drawer.querySelector("#cqaAttachClear").onclick = () => {
      state.pendingImage = "";
      state.focusMd5 = "";
      updateAttachUI();
    };
    drawer.querySelector("#cqaImgBtn").onclick = () => imgInput.click();
    imgInput.onchange = async () => {
      const f = imgInput.files && imgInput.files[0];
      imgInput.value = "";
      if (!f) return;
      try {
        state.pendingImage = await compressImageFile(f);
        updateAttachUI();
      } catch (err) { alert(err.message || "图片处理失败"); }
    };
    inputEl.addEventListener("paste", async (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const it of items) {
        if (it.type && it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) {
            try { state.pendingImage = await compressImageFile(f); updateAttachUI(); } catch (_) {}
          }
        }
      }
    });

    drawer.addEventListener("click", (e) => {
      const chip = e.target.closest(".cqa-chip[data-q]");
      if (chip) { askQuestion(chip.getAttribute("data-q"), chip.getAttribute("data-plug-id") || ""); return; }
      const refBtn = e.target.closest("[data-cqa-md5]");
      if (refBtn) { openVideoModal(refBtn.getAttribute("data-cqa-md5")); return; }
    });

    async function askQuestion(rawQ, pluginId) {
      const q = String(rawQ != null ? rawQ : inputEl.value).trim();
      if (!q || state.busy) return;
      state.busy = true;
      sendBtn.disabled = true;
      inputEl.value = "";
      const imgData = state.pendingImage;
      const focus = state.focusMd5;
      state.pendingImage = "";
      state.focusMd5 = "";
      updateAttachUI();

      const msgWrap = document.createElement("div");
      msgWrap.className = "cqa-msg";
      const qEl = document.createElement("div");
      qEl.className = "cqa-q";
      qEl.textContent = (focus ? `[针对素材 ${focus.slice(0, 8)}] ` : "") + q;
      if (imgData) {
        const im = document.createElement("img");
        im.src = imgData;
        qEl.appendChild(im);
      }
      const aEl = document.createElement("div");
      aEl.className = "cqa-a";
      aEl.innerHTML = `<div class="cqa-a-head"><span class="cqa-pulse"></span><span>Agent 正在检索本期素材与方法论并深度推理…</span></div>`;
      msgWrap.append(qEl, aEl);
      bodyEl.appendChild(msgWrap);
      bodyEl.scrollTop = bodyEl.scrollHeight;

      try {
        const resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Agent-Token": agentToken },
          body: JSON.stringify({
            action: "chat",
            account,
            label,
            agent_token: agentToken,
            period,
            page,
            session_id: sessionId,
            question: q,
            focus_md5: focus,
            plugin_id: pluginId || undefined,
            image_data_url: imgData || undefined,
            history: state.history.slice(-5),
          }),
        });
        const data = await resp.json().catch(() => ({ ok: false, error: "HTTP " + resp.status }));
        if (!resp.ok || !data.ok) throw new Error(data.error || ("请求失败 (" + resp.status + ")"));

        const refs = Array.isArray(data.references) ? data.references : [];
        refs.forEach((r) => {
          if (r && r.md5) state.refMap[r.md5.slice(0, 8).toLowerCase()] = r;
        });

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
              const meta = [
                r.consume != null ? `消耗 ${fmtNum(r.consume)}万` : "",
                r.ctr != null ? `CTR ${fmtNum(r.ctr, 2)}%` : "",
                r.drama_label || "",
              ].filter(Boolean).join(" · ");
              return `<button type="button" class="cqa-rcard" data-cqa-md5="${esc(r.md5_8)}">
                <div class="cqa-rthumb">${cov ? `<img src="${esc(cov)}" alt="">` : ""}<span class="cqa-rplay">▶</span></div>
                <div class="cqa-rinfo">
                  <div class="cqa-rname">${esc(r.name)}</div>
                  <div class="cqa-rmeta">${esc(meta)}</div>
                  <div class="cqa-rmeta">🆔 ${esc(r.md5_8)}</div>
                </div>
              </button>`;
            }).join("")
            + `</div></div>`;
        }
        aEl.innerHTML = inner;
        state.history.push({ question: q, answer: data.answer });
      } catch (err) {
        aEl.innerHTML = `<div class="cqa-err">⚠️ ${esc(err && err.message ? err.message : String(err))}</div>`;
      } finally {
        state.busy = false;
        sendBtn.disabled = false;
        bodyEl.scrollTop = bodyEl.scrollHeight;
      }
    }

    sendBtn.onclick = () => askQuestion();
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        askQuestion();
      }
    });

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
          ev.preventDefault();
          ev.stopPropagation();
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
