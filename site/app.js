(() => {
  const D = window.ATLAS_DATA;
  let lang = "zh";
  let mode = "buyer"; // buyer | seller | flows
  let layer = "orders"; // orders | boleto | cc_inst | avg_days
  let selectedState = null; // null = Brazil national overview
  let compareMode = false;
  let compareState = null;
  let activeSql = 0;

  const I18N = {
    zh: {
      brand_sub: "点击任意州，查看这里的买家/卖家偏好、支付与分期",
      mode_buyer: "买家视角", mode_seller: "卖家视角", mode_flows: "全国航线",
      layer_orders: "着色：订单量", layer_boleto: "着色：Boleto 占比", layer_inst: "着色：信用卡均分期", layer_days: "着色：平均送达天数",
      btn_compare: "对比另一州", btn_comparing: "请点第 2 个州…", btn_exit_cmp: "退出对比", nav_case: "深度案例 ↗",
      btn_overview: "全国总览", btn_sql: "查看 SQL", btn_close: "关闭",
      sql_modal_title: "SQLite 真实查询脚本（Olist 2016.09–2018.10）",
      br_overview: "巴西全国总览", br_sub: "Olist 真实已签收订单 · 27 州全景 · 2016.09–2018.10",
      kpi_orders: "已签收订单", kpi_gmv: "总 GMV (BRL)", kpi_sellers: "活跃卖家", kpi_repeat: "真实复购率",
      kpi_ticket: "平均客单价", kpi_days: "平均送达天数", kpi_inst: "信用卡均分期", kpi_late: "延迟率",
      kpi_sold: "发出订单", kpi_gmv_sold: "卖出 GMV",
      clock_title: "一笔订单的生命时钟", clock_sub: "下单 → 收货 → 分期还清",
      sec_cats_b: "这里的买家青睐什么商品", sec_cats_s: "这里的卖家主要卖什么",
      sec_pay_b: "买家怎么付钱", sec_pay_s: "这些卖家的订单怎么被支付",
      sec_inst: "信用卡分期分布", sec_inst_global: "分期 GMV 杠杆：1x vs 10x+",
      sec_origins: "买家从哪几个州买（点击跳转）", sec_dests: "卖家发往哪几个州（点击跳转）",
      sec_top_flows: "全国 Top 8 跨州流向（点击飞往目的地）",
      no_sellers: "该州在 Olist 样本中几乎没有本地卖家，属于纯消费净输入州。",
      small_sample: "小样本提醒 (<100 单)",
      persona_hub: "高速成熟中心", persona_boleto: "高现金票据型", persona_installment: "重度分期型", persona_remote: "偏远长途型", persona_balanced: "均衡发展型",
      pay_credit_card: "信用卡", pay_boleto: "Boleto 现金票据", pay_voucher: "代金券", pay_debit_card: "借记卡",
      leg_orders: "订单量（对数着色）", leg_boleto: "Boleto 现金票据占比", leg_inst: "信用卡平均分期数", leg_days: "平均送达天数",
    },
    en: {
      brand_sub: "Click any state to explore buyer/seller categories, payments & installments",
      mode_buyer: "Buyers", mode_seller: "Sellers", mode_flows: "Top Routes",
      layer_orders: "Color: Order Volume", layer_boleto: "Color: Boleto Cash %", layer_inst: "Color: Avg Installments", layer_days: "Color: Avg Delivery Days",
      btn_compare: "Compare States", btn_comparing: "Click 2nd state…", btn_exit_cmp: "Exit Compare", nav_case: "Case Study ↗",
      btn_overview: "All Brazil", btn_sql: "View SQL", btn_close: "Close",
      sql_modal_title: "Reproducible SQLite Queries (Olist 2016–2018)",
      br_overview: "Brazil Overview", br_sub: "Real delivered Olist orders · 27 states · 2016.09–2018.10",
      kpi_orders: "Delivered Orders", kpi_gmv: "Total GMV (BRL)", kpi_sellers: "Active Sellers", kpi_repeat: "True Repeat Rate",
      kpi_ticket: "Avg Ticket", kpi_days: "Avg Transit", kpi_inst: "Avg CC Inst.", kpi_late: "Late Rate",
      kpi_sold: "Orders Shipped", kpi_gmv_sold: "GMV Sold",
      clock_title: "Order Life Clock", clock_sub: "Buy → Deliver → Finish Paying",
      sec_cats_b: "What buyers love here", sec_cats_s: "What sellers ship here",
      sec_pay_b: "How buyers pay", sec_pay_s: "How their orders are paid",
      sec_inst: "Credit Card Installments", sec_inst_global: "Installment GMV Leverage",
      sec_origins: "Where buyers source from (click)", sec_dests: "Where sellers ship to (click)",
      sec_top_flows: "Top 8 Interstate Routes (click)",
      no_sellers: "Few or no local sellers in this state — primarily a net demand market.",
      small_sample: "Small sample (<100 orders)",
      persona_hub: "Fast Mature Hub", persona_boleto: "High Boleto Cash", persona_installment: "Heavy Installment", persona_remote: "Long-Haul Remote", persona_balanced: "Balanced Market",
      pay_credit_card: "Credit Card", pay_boleto: "Boleto Cash", pay_voucher: "Voucher", pay_debit_card: "Debit Card",
      leg_orders: "Order volume (log scale)", leg_boleto: "Boleto cash share", leg_inst: "Avg card installments", leg_days: "Avg delivery days",
    },
    es: {
      brand_sub: "Haz clic en un estado para ver productos favoritos, pagos y cuotas",
      mode_buyer: "Compradores", mode_seller: "Vendedores", mode_flows: "Rutas top",
      layer_orders: "Color: Pedidos", layer_boleto: "Color: % Boleto", layer_inst: "Color: Cuotas prom.", layer_days: "Color: Días envío",
      btn_compare: "Comparar", btn_comparing: "Elige 2.º estado…", btn_exit_cmp: "Salir", nav_case: "Caso RJ ↗",
      btn_overview: "Todo Brasil", btn_sql: "Ver SQL", btn_close: "Cerrar",
      sql_modal_title: "Consultas SQLite reales (Olist 2016–2018)",
      br_overview: "Resumen de Brasil", br_sub: "Pedidos reales entregados · 27 estados · 2016.09–2018.10",
      kpi_orders: "Pedidos", kpi_gmv: "GMV Total (BRL)", kpi_sellers: "Vendedores", kpi_repeat: "Recompra real",
      kpi_ticket: "Ticket prom.", kpi_days: "Días prom.", kpi_inst: "Cuotas prom.", kpi_late: "Retraso",
      kpi_sold: "Pedidos enviados", kpi_gmv_sold: "GMV vendido",
      clock_title: "Reloj de un pedido", clock_sub: "Compra → Entrega → Última cuota",
      sec_cats_b: "Productos favoritos (compradores)", sec_cats_s: "Productos que venden",
      sec_pay_b: "Cómo pagan aquí", sec_pay_s: "Cómo pagan sus pedidos",
      sec_inst: "Cuotas con tarjeta", sec_inst_global: "Peso de las cuotas en GMV",
      sec_origins: "De qué estados compran (clic)", sec_dests: "A qué estados envían (clic)",
      sec_top_flows: "Top 8 rutas entre estados (clic)",
      no_sellers: "Casi sin vendedores locales: estado principalmente comprador.",
      small_sample: "Muestra pequeña (<100)",
      persona_hub: "Centro rápido", persona_boleto: "Alto uso de Boleto", persona_installment: "Muchas cuotas", persona_remote: "Envío largo", persona_balanced: "Equilibrado",
      pay_credit_card: "Tarjeta crédito", pay_boleto: "Boleto efectivo", pay_voucher: "Cupón", pay_debit_card: "Tarjeta débito",
      leg_orders: "Volumen (escala log)", leg_boleto: "% Boleto efectivo", leg_inst: "Cuotas promedio", leg_days: "Días promedio",
    }
  };

  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.zh[k] || k;
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const sName = (st) => lang === "zh" ? `${st.code} ${st.name_zh}` : `${st.code} · ${st.name}`;

  const PAY_COLOR = { credit_card: "#818cf8", boleto: "#f59e0b", voucher: "#2dd4bf", debit_card: "#60a5fa" };
  const PERSONA_PILL = {
    hub: "pill-teal", boleto: "pill-amber", installment: "pill-indigo", remote: "pill-rose", balanced: "pill-teal"
  };

  // Color scale interpolation
  function lerpColor(c1, c2, f) {
    f = Math.max(0, Math.min(1, f));
    const p = (c) => [parseInt(c.slice(1,3),16), parseInt(c.slice(3,5),16), parseInt(c.slice(5,7),16)];
    const a = p(c1), b = p(c2);
    return `rgb(${Math.round(a[0]+(b[0]-a[0])*f)},${Math.round(a[1]+(b[1]-a[1])*f)},${Math.round(a[2]+(b[2]-a[2])*f)})`;
  }

  function stateMetric(st) {
    if (layer === "orders") return mode === "seller" ? Math.max(0, st.seller.orders_sold) : st.buyer.orders;
    if (layer === "boleto") return st.buyer.pay.boleto || 0;
    if (layer === "cc_inst") return st.buyer.cc_inst || 0;
    return st.buyer.avg_days;
  }

  function layerPalette() {
    if (layer === "orders") return ["#182744", "#2dd4bf", (v, min, max) => (Math.log(v + 1) - Math.log(min + 1)) / (Math.log(max + 1) - Math.log(min + 1) || 1)];
    if (layer === "boleto") return ["#1a2742", "#f59e0b", (v, min, max) => (v - min) / (max - min || 1)];
    if (layer === "cc_inst") return ["#1a2545", "#818cf8", (v, min, max) => (v - min) / (max - min || 1)];
    return ["#173938", "#f87171", (v, min, max) => (v - min) / (max - min || 1)];
  }

  function renderMap() {
    const sts = Object.values(D.states);
    const vals = sts.map(stateMetric);
    const minV = Math.min(...vals), maxV = Math.max(...vals);
    const [cLow, cHigh, norm] = layerPalette();

    const gStates = document.getElementById("layer-states");
    const gLabels = document.getElementById("layer-labels");
    gStates.innerHTML = "";
    gLabels.innerHTML = "";

    sts.forEach(st => {
      const f = norm(stateMetric(st), minV, maxV);
      const fill = lerpColor(cLow, cHigh, f);
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", st.d);
      path.setAttribute("fill", fill);
      path.setAttribute("class", "state-poly" + (selectedState === st.code ? " selected" : "") + (compareState === st.code ? " compared" : ""));
      path.addEventListener("mousemove", (e) => showTooltip(e, st));
      path.addEventListener("mouseleave", hideTooltip);
      path.addEventListener("click", () => onStateClick(st.code));
      gStates.appendChild(path);

      const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
      txt.setAttribute("x", st.lx);
      txt.setAttribute("y", st.ly);
      txt.setAttribute("class", "state-label");
      txt.textContent = st.code;
      gLabels.appendChild(txt);
    });

    // Legend
    const unit = layer === "boleto" ? "%" : layer === "cc_inst" ? "x" : layer === "avg_days" ? "d" : "";
    document.getElementById("legend-title").textContent = t(`leg_${layer}`);
    document.getElementById("legend-bar").style.background = `linear-gradient(90deg, ${cLow}, ${cHigh})`;
    document.getElementById("legend-min").textContent = (layer === "orders" ? fmt(minV) : minV.toFixed(1)) + unit;
    document.getElementById("legend-max").textContent = (layer === "orders" ? fmt(maxV) : maxV.toFixed(1)) + unit;

    renderArcs();
  }

  function curvePath(x1, y1, x2, y2) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const lift = Math.min(95, dist * 0.24);
    const nx = -dy / dist, ny = dx / dist;
    const cx = mx + nx * lift * (ny > 0 ? -1 : 1);
    const cy = my + ny * lift * (ny > 0 ? -1 : 1);
    return `M${x1},${y1} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2},${y2}`;
  }

  function renderArcs() {
    const gArcs = document.getElementById("layer-arcs");
    const gDots = document.getElementById("layer-dots");
    gArcs.innerHTML = "";
    gDots.innerHTML = "";

    let flows = [];
    if (selectedState && mode !== "flows") {
      const st = D.states[selectedState];
      if (mode === "buyer") {
        flows = st.buyer.top_origins.filter(f => f.st !== selectedState).map(f => ({ origin: f.st, dest: selectedState, orders: f.orders }));
      } else {
        flows = st.seller.top_dests.filter(f => f.st !== selectedState).map(f => ({ origin: selectedState, dest: f.st, orders: f.orders }));
      }
    } else {
      flows = D.top_flows.slice(0, 18);
    }

    const maxO = Math.max(1, ...flows.map(f => f.orders));
    const touched = new Set();
    flows.forEach(f => {
      const a = D.states[f.origin], b = D.states[f.dest];
      if (!a || !b) return;
      touched.add(f.origin); touched.add(f.dest);
      const sw = 1.1 + (f.orders / maxO) * 3.4;
      const d = curvePath(a.cx, a.cy, b.cx, b.cy);
      const base = document.createElementNS("http://www.w3.org/2000/svg", "path");
      base.setAttribute("d", d);
      base.setAttribute("stroke", "url(#arc-teal)");
      base.setAttribute("stroke-width", sw.toFixed(2));
      base.setAttribute("class", "arc-path");
      base.setAttribute("opacity", (0.28 + (f.orders / maxO) * 0.55).toFixed(2));
      gArcs.appendChild(base);

      const anim = document.createElementNS("http://www.w3.org/2000/svg", "path");
      anim.setAttribute("d", d);
      anim.setAttribute("stroke", "#e0f2fe");
      anim.setAttribute("stroke-width", Math.max(0.9, sw * 0.42).toFixed(2));
      anim.setAttribute("class", "arc-path arc-anim");
      gArcs.appendChild(anim);
    });

    touched.forEach(code => {
      const st = D.states[code];
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", st.cx);
      c.setAttribute("cy", st.cy);
      c.setAttribute("r", code === selectedState ? 5.5 : 3.2);
      c.setAttribute("fill", code === selectedState ? "#2dd4bf" : "#f59e0b");
      c.setAttribute("class", "hub-dot");
      gDots.appendChild(c);
    });
  }

  function showTooltip(e, st) {
    const tt = document.getElementById("tooltip");
    const rect = document.getElementById("map-stage").getBoundingClientRect();
    tt.style.display = "block";
    tt.style.left = Math.min(rect.width - 210, e.clientX - rect.left + 14) + "px";
    tt.style.top = Math.max(10, e.clientY - rect.top - 10) + "px";
    tt.innerHTML = `
      <strong>${sName(st)}</strong>
      <div class="row"><span>${t("kpi_orders")}</span><span>${fmt(st.buyer.orders)}</span></div>
      <div class="row"><span>${t("kpi_sellers")}</span><span>${fmt(st.seller.sellers)}</span></div>
      <div class="row"><span>${t("kpi_days")}</span><span>${st.buyer.avg_days.toFixed(1)} d</span></div>
      <div class="row"><span>Boleto / CC Inst.</span><span>${(st.buyer.pay.boleto||0).toFixed(1)}% / ${st.buyer.cc_inst.toFixed(2)}×</span></div>`;
  }
  function hideTooltip() { document.getElementById("tooltip").style.display = "none"; }

  function onStateClick(code) {
    if (compareMode && selectedState && code !== selectedState) {
      compareState = code;
      compareMode = false;
      updateCompareBtn();
    } else {
      selectedState = code;
      compareState = null;
      if (mode === "flows") mode = "buyer";
      syncModeBtns();
    }
    renderMap();
    renderInspector();
  }

  function renderInspector() {
    const el = document.getElementById("inspector");
    if (!selectedState) {
      renderOverviewInspector(el);
      return;
    }
    const st = D.states[selectedState];
    if (compareState) {
      renderCompareInspector(el, st, D.states[compareState]);
      return;
    }

    const isBuyer = mode !== "seller";
    const info = isBuyer ? st.buyer : st.seller;
    const personaLbl = t(`persona_${st.persona}`);

    let bodyHtml = `
      <div class="insp-head">
        <div>
          <h2 class="insp-title">${sName(st)}</h2>
          <div class="insp-sub">${st.region} · ${isBuyer ? t("mode_buyer") : t("mode_seller")}</div>
          <div class="badges">
            <span class="pill ${PERSONA_PILL[st.persona]}">${personaLbl}</span>
            ${st.small_sample ? `<span class="pill pill-rose">${t("small_sample")}</span>` : ""}
          </div>
        </div>
      </div>`;

    if (isBuyer) {
      const payEndDay = Math.round(st.buyer.cc_inst * 30);
      const maxAxis = Math.max(120, payEndDay + 10);
      const transitW = Math.min(100, (st.buyer.avg_days / maxAxis) * 100);
      const payW = Math.min(100, (payEndDay / maxAxis) * 100);
      bodyHtml += `
        <div class="kpi-4">
          <div class="kpi-box"><div class="lbl">${t("kpi_orders")}</div><div class="val">${fmt(st.buyer.orders)}</div><div class="sub">${fmt(st.buyer.unique_buyers)} buyers</div></div>
          <div class="kpi-box"><div class="lbl">${t("kpi_ticket")}</div><div class="val" style="color:var(--teal)">R$ ${st.buyer.avg_ticket.toFixed(0)}</div><div class="sub">Freight ${st.buyer.freight_pct.toFixed(1)}%</div></div>
          <div class="kpi-box"><div class="lbl">${t("kpi_days")}</div><div class="val" style="color:${st.buyer.avg_days>=18?"var(--rose)":"var(--ink)"}">${st.buyer.avg_days.toFixed(1)}d</div><div class="sub">${t("kpi_late")} ${st.buyer.late_pct.toFixed(1)}%</div></div>
          <div class="kpi-box"><div class="lbl">${t("kpi_inst")}</div><div class="val" style="color:var(--indigo)">${st.buyer.cc_inst.toFixed(2)}×</div><div class="sub">Score ${st.buyer.avg_score.toFixed(2)}★</div></div>
        </div>

        <div class="section-box">
          <h3>${t("clock_title")} <small>${t("clock_sub")}</small></h3>
          <div class="clock-track">
            <div class="clock-pay" style="width:${payW}%"></div>
            <div class="clock-transit" style="width:${Math.max(4, transitW)}%"></div>
          </div>
          <div class="clock-legend">
            <span>D0</span>
            <span style="color:var(--teal)">D${Math.round(st.buyer.avg_days)}</span>
            <span style="color:var(--amber)">~D${payEndDay} (${st.buyer.cc_inst.toFixed(1)}×)</span>
          </div>
          <p class="clock-note">${
            lang === "zh"
              ? `该州包裹平均 <strong>${st.buyer.avg_days.toFixed(1)} 天</strong>送到，但信用卡平均分期 <strong>${st.buyer.cc_inst.toFixed(2)} 期（约 ${payEndDay} 天）</strong>才还完。`
              : lang === "es"
                ? `El pedido llega en <strong>${st.buyer.avg_days.toFixed(1)} días</strong>, pero se paga en <strong>${st.buyer.cc_inst.toFixed(2)} cuotas (~${payEndDay} días)</strong>.`
                : `Orders arrive in <strong>${st.buyer.avg_days.toFixed(1)} days</strong>, while card installments run ~<strong>${payEndDay} days (${st.buyer.cc_inst.toFixed(2)}×)</strong>.`
          }</p>
        </div>

        <div class="section-box">
          <h3>${t("sec_cats_b")} <small>Top 5</small></h3>
          ${renderCatBars(st.buyer.top_cats, "var(--teal)")}
        </div>

        <div class="section-box">
          <h3>${t("sec_pay_b")} <small>Boleto ${(st.buyer.pay.boleto||0).toFixed(1)}%</small></h3>
          ${renderPayBars(st.buyer.pay)}
          <div style="font-size:11px;color:var(--muted);margin-top:10px;">${t("sec_inst")}</div>
          ${renderInstCols(st.buyer.inst_hist)}
        </div>

        <div class="section-box">
          <h3>${t("sec_origins")}</h3>
          <div class="flow-list">${renderFlowChips(st.buyer.top_origins)}</div>
        </div>`;
    } else {
      // SELLER VIEW
      if (!st.seller.sellers) {
        bodyHtml += `<div class="section-box"><p class="note-line" style="margin:0;color:var(--amber)">${t("no_sellers")}</p></div>`;
      } else {
        bodyHtml += `
          <div class="kpi-4">
            <div class="kpi-box"><div class="lbl">${t("kpi_sellers")}</div><div class="val" style="color:var(--amber)">${fmt(st.seller.sellers)}</div><div class="sub">active</div></div>
            <div class="kpi-box"><div class="lbl">${t("kpi_sold")}</div><div class="val">${fmt(st.seller.orders_sold)}</div><div class="sub">delivered</div></div>
            <div class="kpi-box"><div class="lbl">${t("kpi_gmv_sold")}</div><div class="val" style="color:var(--teal)">R$ ${(st.seller.gmv_sold/1e3).toFixed(0)}k</div><div class="sub">ex-freight</div></div>
            <div class="kpi-box"><div class="lbl">${t("kpi_late")}</div><div class="val" style="color:${st.seller.late_pct>=10?"var(--rose)":"var(--ink)"}">${st.seller.late_pct.toFixed(1)}%</div><div class="sub">${st.seller.avg_days.toFixed(1)}d avg</div></div>
          </div>
          <div class="section-box">
            <h3>${t("sec_cats_s")} <small>Top 5</small></h3>
            ${renderCatBars(st.seller.top_cats, "var(--amber)")}
          </div>
          <div class="section-box">
            <h3>${t("sec_pay_s")} <small>${t("kpi_inst")} ${st.seller.cc_inst.toFixed(2)}×</small></h3>
            ${renderPayBars(st.seller.pay)}
          </div>
          <div class="section-box">
            <h3>${t("sec_dests")}</h3>
            <div class="flow-list">${renderFlowChips(st.seller.top_dests)}</div>
          </div>`;
      }
    }

    el.innerHTML = bodyHtml;
    bindFlowChips();
  }

  function renderOverviewInspector(el) {
    const g = D.global;
    const payObj = {};
    g.payments.forEach(p => payObj[p.type] = p.share);
    el.innerHTML = `
      <div class="insp-head">
        <div>
          <h2 class="insp-title">${t("br_overview")}</h2>
          <div class="insp-sub">${t("br_sub")}</div>
        </div>
      </div>
      <div class="kpi-4">
        <div class="kpi-box"><div class="lbl">${t("kpi_orders")}</div><div class="val">${fmt(g.delivered_orders)}</div><div class="sub">${fmt(g.unique_buyers)} buyers</div></div>
        <div class="kpi-box"><div class="lbl">${t("kpi_gmv")}</div><div class="val" style="color:var(--teal)">R$ ${(g.delivered_gmv/1e6).toFixed(1)}M</div><div class="sub">ex-freight</div></div>
        <div class="kpi-box"><div class="lbl">${t("kpi_sellers")}</div><div class="val" style="color:var(--amber)">${fmt(g.active_sellers)}</div><div class="sub">27 states</div></div>
        <div class="kpi-box"><div class="lbl">${t("kpi_repeat")}</div><div class="val" style="color:var(--indigo)">${g.repeat_pct.toFixed(1)}%</div><div class="sub">${fmt(g.repeat_buyers)} repeat</div></div>
      </div>
      <div class="section-box">
        <h3>${t("sec_pay_b")} <small>credit_card avg 3.51×</small></h3>
        ${renderPayBars(payObj)}
      </div>
      <div class="section-box">
        <h3>${t("sec_inst_global")} <small>1x = R$2.44M vs 10x+ = R$2.33M</small></h3>
        <div class="inst-cols">
          ${["1x","2-3x","4-6x","7-9x","10x+"].map(k => g.installments.find(b => b.inst_bin === k)).filter(Boolean).map(b => {
            const h = Math.max(8, (b.gmv_share_pct / 26) * 100);
            return `<div class="inst-col"><span class="pct">${b.gmv_share_pct}%</span><div class="stick" style="height:${h}%;background:${b.inst_bin==='10x+'?'var(--amber)':'var(--indigo)'}"></div><span class="lbl">${b.inst_bin}</span></div>`;
          }).join("")}
        </div>
        <p class="note-line">${lang === "zh" ? "仅 5,669 笔 10x+ 重度分期（占卡单 7.4%），就贡献了 18.6% 信用卡 GMV。" : lang === "es" ? "Solo 5,669 pagos de 10x+ generan 18.6% del GMV de tarjeta." : "Just 5,669 10x+ payments (7.4% of card rows) drive 18.6% of card GMV."}</p>
      </div>
      <div class="section-box">
        <h3>${t("sec_top_flows")}</h3>
        <div class="flow-list">
          ${D.top_flows.slice(0, 8).map(f => `
            <button class="flow-chip" data-jump="${f.dest}">
              <span class="code">${f.origin}→${f.dest}</span>
              <span>${D.states[f.origin].name_zh} → ${lang==="zh"?D.states[f.dest].name_zh:D.states[f.dest].name}</span>
              <span class="meta">${fmt(f.orders)} · ${f.avg_days}d</span>
            </button>`).join("")}
        </div>
      </div>`;
    bindFlowChips();
  }

  function renderCompareInspector(el, a, b) {
    const rows = [
      [t("kpi_orders"), fmt(a.buyer.orders), fmt(b.buyer.orders)],
      [t("kpi_sellers"), fmt(a.seller.sellers), fmt(b.seller.sellers)],
      [t("kpi_ticket"), `R$ ${a.buyer.avg_ticket.toFixed(0)}`, `R$ ${b.buyer.avg_ticket.toFixed(0)}`],
      [t("kpi_days"), `${a.buyer.avg_days.toFixed(1)} d`, `${b.buyer.avg_days.toFixed(1)} d`],
      [t("kpi_late"), `${a.buyer.late_pct.toFixed(1)}%`, `${b.buyer.late_pct.toFixed(1)}%`],
      ["Freight %", `${a.buyer.freight_pct.toFixed(1)}%`, `${b.buyer.freight_pct.toFixed(1)}%`],
      ["Credit Card %", `${(a.buyer.pay.credit_card||0).toFixed(1)}%`, `${(b.buyer.pay.credit_card||0).toFixed(1)}%`],
      ["Boleto %", `${(a.buyer.pay.boleto||0).toFixed(1)}%`, `${(b.buyer.pay.boleto||0).toFixed(1)}%`],
      [t("kpi_inst"), `${a.buyer.cc_inst.toFixed(2)}×`, `${b.buyer.cc_inst.toFixed(2)}×`],
      ["Score", `${a.buyer.avg_score.toFixed(2)}★`, `${b.buyer.avg_score.toFixed(2)}★`],
      ["Top #1 (Buy)", a.buyer.top_cats[0]?.[lang] || "—", b.buyer.top_cats[0]?.[lang] || "—"],
    ];
    el.innerHTML = `
      <div class="insp-head">
        <div>
          <h2 class="insp-title">${a.code} vs ${b.code}</h2>
          <div class="insp-sub">${sName(a)} · ${sName(b)}</div>
        </div>
        <button class="ghost-btn" id="exit-cmp">${t("btn_exit_cmp")}</button>
      </div>
      <div class="section-box">
        <table class="cmp-table">
          <thead><tr><th>Metric</th><th style="color:var(--teal)">${a.code}</th><th style="color:var(--amber)">${b.code}</th></tr></thead>
          <tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody>
        </table>
      </div>
      <div class="section-box">
        <h3>${a.code} · ${t("sec_cats_b")}</h3>${renderCatBars(a.buyer.top_cats.slice(0,3), "var(--teal)")}
      </div>
      <div class="section-box">
        <h3>${b.code} · ${t("sec_cats_b")}</h3>${renderCatBars(b.buyer.top_cats.slice(0,3), "var(--amber)")}
      </div>`;
    document.getElementById("exit-cmp").onclick = () => { compareState = null; renderMap(); renderInspector(); };
  }

  function renderCatBars(cats, color) {
    if (!cats || !cats.length) return `<p class="note-line">—</p>`;
    const maxS = Math.max(1, ...cats.map(c => c.share));
    return cats.map(c => `
      <div class="bar-row">
        <div class="bar-meta"><span class="name">${c[lang]}<span class="pt">${c.pt}</span></span><span class="num">${c.share.toFixed(1)}% (${fmt(c.items)})</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${(c.share/maxS)*100}%;background:${color}"></div></div>
      </div>`).join("");
  }

  function renderPayBars(payObj) {
    const order = ["credit_card", "boleto", "voucher", "debit_card"].filter(k => payObj[k]);
    return order.map(k => `
      <div class="bar-row">
        <div class="bar-meta"><span>${t(`pay_${k}`)}</span><span class="num">${payObj[k].toFixed(1)}%</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${payObj[k]}%;background:${PAY_COLOR[k]}"></div></div>
      </div>`).join("");
  }

  function renderInstCols(hist) {
    const maxP = Math.max(1, ...hist.map(h => h.pct));
    return `<div class="inst-cols">${hist.map(h => `
      <div class="inst-col">
        <span class="pct">${h.pct.toFixed(0)}%</span>
        <div class="stick" style="height:${Math.max(5, (h.pct/maxP)*100)}%;background:${h.bin==='10x+'?'var(--amber)':'var(--indigo)'}"></div>
        <span class="lbl">${h.bin}</span>
      </div>`).join("")}</div>`;
  }

  function renderFlowChips(list) {
    if (!list || !list.length) return `<p class="note-line">—</p>`;
    return list.map(f => {
      const st = D.states[f.st];
      return `<button class="flow-chip" data-jump="${f.st}">
        <span class="code">${f.st}</span>
        <span>${st ? (lang === "zh" ? st.name_zh : st.name) : f.st}</span>
        <span class="meta">${f.share.toFixed(1)}% · ${f.avg_days.toFixed(1)}d</span>
      </button>`;
    }).join("");
  }

  function bindFlowChips() {
    document.querySelectorAll("[data-jump]").forEach(btn => {
      btn.onclick = () => { selectedState = btn.dataset.jump; compareState = null; renderMap(); renderInspector(); };
    });
  }

  function syncModeBtns() {
    document.querySelectorAll("[data-mode]").forEach(b => {
      b.classList.remove("active", "teal", "amber");
      if (b.dataset.mode === mode) b.classList.add("active", mode === "seller" ? "amber" : "teal");
    });
  }

  function updateCompareBtn() {
    const btn = document.getElementById("compare-btn");
    btn.classList.toggle("active", compareMode);
    btn.textContent = compareMode ? t("btn_comparing") : t("btn_compare");
  }

  function renderSqlModal() {
    document.getElementById("sql-nav").innerHTML = D.sql_lab.map((q, i) => `
      <button class="${i === activeSql ? "active" : ""}" data-sql="${i}">${q[`title_${lang}`]}<br><span style="opacity:.7">${q.ms} ms · ${q.row_count} rows</span></button>
    `).join("");
    const q = D.sql_lab[activeSql];
    document.getElementById("sql-pane").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong>${q.file}</strong>
        <span class="pill pill-teal num">${q.ms} ms · ${q.row_count} rows</span>
      </div>
      <pre class="code">${q.sql.replace(/&/g,"&amp;").replace(/</g,"&lt;")}</pre>
      <div class="sql-prev-wrap"><table class="sql-prev">
        <thead><tr>${q.columns.map(c => `<th>${c}</th>`).join("")}</tr></thead>
        <tbody>${q.preview.map(r => `<tr>${r.map(v => `<td>${v === null ? "—" : v}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>`;
    document.querySelectorAll("[data-sql]").forEach(btn => {
      btn.onclick = () => { activeSql = Number(btn.dataset.sql); renderSqlModal(); };
    });
  }

  function applyI18n() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    document.getElementById("brand-sub").textContent = t("brand_sub");
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    updateCompareBtn();
    renderMap();
    renderInspector();
    if (document.getElementById("sql-modal").classList.contains("open")) renderSqlModal();
  }

  // Bind controls
  document.querySelectorAll("[data-mode]").forEach(btn => btn.onclick = () => {
    mode = btn.dataset.mode;
    syncModeBtns();
    renderMap();
    renderInspector();
  });
  document.getElementById("layer-select").onchange = (e) => { layer = e.target.value; renderMap(); };
  document.getElementById("compare-btn").onclick = () => {
    if (!selectedState) selectedState = "SP";
    compareMode = !compareMode;
    updateCompareBtn();
    renderMap();
  };
  document.getElementById("reset-btn").onclick = () => { selectedState = null; compareState = null; compareMode = false; updateCompareBtn(); renderMap(); renderInspector(); };
  document.querySelectorAll(".lang-btn").forEach(btn => btn.onclick = () => {
    lang = btn.dataset.lang;
    document.querySelectorAll(".lang-btn").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
    applyI18n();
  });
  document.getElementById("sql-open-btn").onclick = () => { document.getElementById("sql-modal").classList.add("open"); renderSqlModal(); };
  document.getElementById("sql-close-btn").onclick = () => document.getElementById("sql-modal").classList.remove("open");
  document.getElementById("sql-modal").onclick = (e) => { if (e.target.id === "sql-modal") e.target.classList.remove("open"); };

  applyI18n();
})();
