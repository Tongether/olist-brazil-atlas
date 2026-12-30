import json
import math
import sqlite3
import time
import urllib.request
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = Path(r"E:\重要的\简历\cv\olist")
SQL_DIR = ROOT / "sql"
SITE_DIR = ROOT / "site"
SITE_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = ROOT / "data" / "olist.db"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

GEOJSON_URL = "https://raw.githubusercontent.com/codeforamerica/click_that_hood/master/public/data/brazil-states.geojson"

CSV_TABLES = {
    "customers": "olist_customers_dataset.csv",
    "orders": "olist_orders_dataset.csv",
    "items": "olist_order_items_dataset.csv",
    "payments": "olist_order_payments_dataset.csv",
    "reviews": "olist_order_reviews_dataset.csv",
    "products": "olist_products_dataset.csv",
    "sellers": "olist_sellers_dataset.csv",
    "cat_map": "product_category_name_translation.csv",
}

CAT_TR = {
    "bed_bath_table": ("Ropa de cama y baño", "床品卫浴"),
    "health_beauty": ("Salud y belleza", "美妆个护"),
    "sports_leisure": ("Deportes y ocio", "运动户外"),
    "computers_accessories": ("Accesorios de cómputo", "电脑配件"),
    "furniture_decor": ("Muebles y decoración", "家居装饰"),
    "housewares": ("Artículos del hogar", "日用家居"),
    "watches_gifts": ("Relojes y regalos", "腕表礼品"),
    "telephony": ("Telefonía", "手机通讯"),
    "auto": ("Automotriz", "汽配用品"),
    "toys": ("Juguetes", "玩具"),
    "cool_stuff": ("Artículos novedosos", "创意好物"),
    "garden_tools": ("Jardín y herramientas", "园艺工具"),
    "perfumery": ("Perfumería", "香水彩妆"),
    "baby": ("Bebés", "母婴"),
    "electronics": ("Electrónica", "消费电子"),
    "stationery": ("Papelería", "文具办公"),
    "fashion_bags_accessories": ("Bolsos y accesorios", "箱包配饰"),
    "pet_shop": ("Mascotas", "宠物用品"),
    "office_furniture": ("Muebles de oficina", "办公家具"),
    "luggage_accessories": ("Equipaje", "旅行箱包"),
    "home_appliances": ("Electrodomésticos", "小家电"),
    "home_construction": ("Construcción hogar", "家装建材"),
    "small_appliances": ("Pequeños electrodom.", "厨房小电"),
    "musical_instruments": ("Instrumentos musicales", "乐器"),
    "consoles_games": ("Videojuegos", "游戏主机"),
    "books_general_interest": ("Libros", "图书"),
    "construction_tools_construction": ("Herramientas", "建材工具"),
    "air_conditioning": ("Aire acondicionado", "空调制冷"),
    "agro_industry_and_commerce": ("Agroindustria", "农工商业"),
    "food_drink": ("Alimentos y bebidas", "食品饮料"),
    "food": ("Alimentos", "食品"),
    "drinks": ("Bebidas", "饮品"),
    "furniture_living_room": ("Sala y comedor", "客厅家具"),
    "fixed_telephony": ("Telefonía fija", "固话设备"),
    "unknown": ("Sin categoría", "未分类"),
}

REGIONS = {
    "AC": "Norte", "AM": "Norte", "AP": "Norte", "PA": "Norte", "RO": "Norte", "RR": "Norte", "TO": "Norte",
    "AL": "Nordeste", "BA": "Nordeste", "CE": "Nordeste", "MA": "Nordeste", "PB": "Nordeste",
    "PE": "Nordeste", "PI": "Nordeste", "RN": "Nordeste", "SE": "Nordeste",
    "DF": "Centro-Oeste", "GO": "Centro-Oeste", "MT": "Centro-Oeste", "MS": "Centro-Oeste",
    "ES": "Sudeste", "MG": "Sudeste", "RJ": "Sudeste", "SP": "Sudeste",
    "PR": "Sul", "RS": "Sul", "SC": "Sul",
}

STATE_ZH = {
    "SP": "圣保罗", "RJ": "里约热内卢", "MG": "米纳斯吉拉斯", "RS": "南里奥格兰德",
    "PR": "巴拉那", "SC": "圣卡塔琳娜", "BA": "巴伊亚", "DF": "联邦区(巴西利亚)",
    "ES": "圣埃斯皮里图", "GO": "戈亚斯", "PE": "伯南布哥", "CE": "塞阿拉",
    "PA": "帕拉", "MT": "马托格罗索", "MA": "马拉尼昂", "MS": "南马托格罗索",
    "PB": "帕拉伊巴", "PI": "皮奥伊", "RN": "北里奥格兰德", "AL": "阿拉戈斯",
    "SE": "塞尔希培", "TO": "托坎廷斯", "RO": "朗多尼亚", "AM": "亚马孙",
    "AC": "阿克里", "AP": "阿马帕", "RR": "罗赖马",
}

# Douglas-Peucker simplification for crisp lightweight SVG polygons
def perp_dist(pt, a, b):
    if a == b:
        return math.hypot(pt[0] - a[0], pt[1] - a[1])
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0.0, min(1.0, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return math.hypot(pt[0] - (a[0] + t * dx), pt[1] - (a[1] + t * dy))

def dp(pts, eps):
    if len(pts) <= 3:
        return pts
    dmax, idx = 0.0, 0
    for i in range(1, len(pts) - 1):
        d = perp_dist(pts[i], pts[0], pts[-1])
        if d > dmax:
            dmax, idx = d, i
    if dmax > eps:
        left = dp(pts[:idx + 1], eps)
        right = dp(pts[idx:], eps)
        return left[:-1] + right
    return [pts[0], pts[-1]]

def proj(lon, lat, W=760, H=740, pad=26):
    # Clean equirectangular projection tuned for Brazil (-74..-34 lon, -34..+5.5 lat)
    min_lon, max_lon = -74.2, -34.4
    min_lat, max_lat = -34.0, 5.6
    # Cos correction near Brazil's median latitude (~-14 deg)
    cos_lat = math.cos(math.radians(-14.0))
    span_x = (max_lon - min_lon) * cos_lat
    span_y = max_lat - min_lat
    scale = min((W - 2 * pad) / span_x, (H - 2 * pad) / span_y)
    ox = (W - span_x * scale) / 2
    oy = (H - span_y * scale) / 2
    x = ox + (lon - min_lon) * cos_lat * scale
    y = oy + (max_lat - lat) * scale
    return round(x, 1), round(y, 1)

def fetch_and_build_map():
    req = urllib.request.Request(GEOJSON_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        gj = json.loads(resp.read().decode("utf-8"))
    shapes = {}
    for feat in gj["features"]:
        code = feat["properties"]["sigla"]
        name = feat["properties"]["name"]
        geom = feat["geometry"]
        polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
        d_parts = []
        best_ring, best_area = None, -1.0
        for poly in polys:
            ring = poly[0]
            simp = dp([(p[0], p[1]) for p in ring], eps=0.09)
            if len(simp) < 3:
                continue
            pts = [proj(lon, lat) for lon, lat in simp]
            # Signed area for centroid of largest polygon
            area = 0.0
            cx = cy = 0.0
            for i in range(len(pts)):
                x0, y0 = pts[i]
                x1, y1 = pts[(i + 1) % len(pts)]
                cross = x0 * y1 - x1 * y0
                area += cross
                cx += (x0 + x1) * cross
                cy += (y0 + y1) * cross
            area *= 0.5
            if abs(area) > best_area:
                best_area = abs(area)
                if abs(area) > 1e-6:
                    best_ring = (round(cx / (6 * area), 1), round(cy / (6 * area), 1))
                else:
                    best_ring = (round(sum(p[0] for p in pts) / len(pts), 1), round(sum(p[1] for p in pts) / len(pts), 1))
            seg = "M" + "L".join(f"{x},{y}" for x, y in pts) + "Z"
            d_parts.append(seg)
        # Small label nudges for dense coastal tiny states
        nudges = {"DF": (20, -4), "ES": (14, 4), "RJ": (16, 12), "SE": (14, 4), "AL": (18, 2), "PE": (20, -2), "PB": (22, -6), "RN": (20, -8)}
        lx, ly = best_ring
        dx, dy = nudges.get(code, (0, 0))
        shapes[code] = {
            "code": code,
            "name": name,
            "name_zh": STATE_ZH.get(code, name),
            "region": REGIONS.get(code, ""),
            "d": " ".join(d_parts),
            "cx": best_ring[0],
            "cy": best_ring[1],
            "lx": round(lx + dx, 1),
            "ly": round(ly + dy, 1),
        }
    return shapes

def main():
    print("1) Fetching & projecting Brazil 27-state GeoJSON...")
    shapes = fetch_and_build_map()
    print(f"   Built {len(shapes)} state SVG paths.")

    print("2) Loading Olist CSVs into SQLite...")
    if DB_PATH.exists():
        DB_PATH.unlink()
    con = sqlite3.connect(DB_PATH)
    for tbl, fn in CSV_TABLES.items():
        pd.read_csv(DATA_DIR / fn).to_sql(tbl, con, index=False, if_exists="replace")
    con.executescript("""
        CREATE INDEX idx_orders_id ON orders(order_id);
        CREATE INDEX idx_orders_cust ON orders(customer_id);
        CREATE INDEX idx_cust_id ON customers(customer_id);
        CREATE INDEX idx_items_order ON items(order_id);
        CREATE INDEX idx_items_seller ON items(seller_id);
        CREATE INDEX idx_pay_order ON payments(order_id);
        CREATE INDEX idx_rev_order ON reviews(order_id);
    """)

    print("3) Running 6 SQL modules with timing...")
    sql_files = [
        ("01_state_buyer_profile.sql", "各州买家履约与消费画像", "Per-State Buyer Profile", "Perfil de compradores"),
        ("02_state_payments.sql", "各州支付方式与分期均数", "Per-State Payment Mix", "Pagos por estado"),
        ("03_state_top_categories.sql", "各州买家 Top 5 品类偏好", "Top 5 Buyer Categories", "Top 5 categorías"),
        ("04_state_flows.sql", "州际卖家→买家真实流向", "Interstate Order Flows", "Flujos entre estados"),
        ("05_state_seller_profile.sql", "各州卖家供给与发货表现", "Per-State Seller Supply", "Oferta de vendedores"),
        ("06_installments_and_dedup.sql", "巴西分期金额杠杆 (1x vs 10x+)", "Installment GMV Leverage", "Apalancamiento de cuotas"),
    ]
    sql_lab = []
    dfs = {}
    for fn, zh, en, es in sql_files:
        q = (SQL_DIR / fn).read_text(encoding="utf-8")
        t0 = time.perf_counter()
        df = pd.read_sql_query(q, con)
        ms = round((time.perf_counter() - t0) * 1000, 1)
        dfs[fn] = df
        sql_lab.append({
            "file": fn, "title_zh": zh, "title_en": en, "title_es": es,
            "ms": ms, "row_count": len(df), "sql": q.strip(),
            "columns": list(df.columns), "preview": df.head(10).values.tolist(),
        })
        print(f"   {fn}: {len(df)} rows in {ms} ms")

    buyer_df = dfs["01_state_buyer_profile.sql"]
    pay_df = dfs["02_state_payments.sql"]
    bcat_df = dfs["03_state_top_categories.sql"]
    flow_df = dfs["04_state_flows.sql"]
    seller_df = dfs["05_state_seller_profile.sql"]
    inst_global_df = dfs["06_installments_and_dedup.sql"]

    # Seller top 5 categories per state
    scat_df = pd.read_sql_query("""
        WITH cat_agg AS (
            SELECT
                s.seller_state AS state,
                COALESCE(cm.product_category_name_english, p.product_category_name, 'unknown') AS en,
                COALESCE(p.product_category_name, 'unknown') AS pt,
                COUNT(*) AS items_sold,
                ROUND(SUM(i.price), 0) AS gmv_brl
            FROM items i
            JOIN orders o ON i.order_id = o.order_id
            JOIN sellers s ON i.seller_id = s.seller_id
            JOIN products p ON i.product_id = p.product_id
            LEFT JOIN cat_map cm ON p.product_category_name = cm.product_category_name
            WHERE o.order_status = 'delivered'
            GROUP BY s.seller_state, en, pt
        ),
        ranked AS (
            SELECT *,
                   ROUND(100.0 * items_sold / SUM(items_sold) OVER (PARTITION BY state), 1) AS share_pct,
                   ROW_NUMBER() OVER (PARTITION BY state ORDER BY items_sold DESC) AS rn
            FROM cat_agg
        )
        SELECT state, pt, en, items_sold, gmv_brl, share_pct, rn
        FROM ranked WHERE rn <= 5 ORDER BY state, rn
    """, con)

    # Buyer credit-card installment histogram per state
    inst_state_df = pd.read_sql_query("""
        SELECT
            c.customer_state AS state,
            CASE
                WHEN p.payment_installments = 1 THEN '1x'
                WHEN p.payment_installments <= 3 THEN '2-3x'
                WHEN p.payment_installments <= 6 THEN '4-6x'
                WHEN p.payment_installments <= 9 THEN '7-9x'
                ELSE '10x+'
            END AS bin,
            COUNT(*) AS cnt,
            ROUND(SUM(p.payment_value), 0) AS val
        FROM payments p
        JOIN orders o ON p.order_id = o.order_id
        JOIN customers c ON o.customer_id = c.customer_id
        WHERE o.order_status = 'delivered' AND p.payment_type = 'credit_card'
        GROUP BY c.customer_state, bin
    """, con)

    # Seller payment mix per state (how buyers pay sellers located in this state)
    spay_df = pd.read_sql_query("""
        WITH ord_seller AS (
            SELECT DISTINCT i.order_id, s.seller_state AS state
            FROM items i
            JOIN orders o ON i.order_id = o.order_id
            JOIN sellers s ON i.seller_id = s.seller_id
            WHERE o.order_status = 'delivered'
        )
        SELECT
            os.state,
            p.payment_type,
            COUNT(*) AS pay_rows,
            ROUND(AVG(CASE WHEN p.payment_type = 'credit_card' THEN p.payment_installments END), 2) AS avg_cc_inst
        FROM ord_seller os
        JOIN payments p ON os.order_id = p.order_id
        WHERE p.payment_type <> 'not_defined'
        GROUP BY os.state, p.payment_type
    """, con)

    def map_cat(row):
        es, zh = CAT_TR.get(row["en"], (row["en"].replace("_", " ").title(), row["en"]))
        return {"pt": row["pt"], "en": row["en"].replace("_", " ").title(), "es": es, "zh": zh, "items": int(row["items_sold"]), "gmv": float(row["gmv_brl"]), "share": float(row["share_pct"])}

    # Assemble rich per-state dictionary
    states_data = {}
    for _, b in buyer_df.iterrows():
        st = b["state"]
        # Buyer payments
        p_sub = pay_df[pay_df["state"] == st]
        p_tot = float(p_sub["pay_rows"].sum()) or 1.0
        b_pay = {}
        cc_inst = 0.0
        for _, pr in p_sub.iterrows():
            b_pay[pr["payment_type"]] = round(100.0 * pr["pay_rows"] / p_tot, 1)
            if pr["payment_type"] == "credit_card" and pd.notna(pr["avg_cc_inst"]):
                cc_inst = float(pr["avg_cc_inst"])

        # Buyer installment histogram
        ih_sub = inst_state_df[inst_state_df["state"] == st]
        ih_tot = int(ih_sub["cnt"].sum()) or 1
        ih_map = {r["bin"]: int(r["cnt"]) for _, r in ih_sub.iterrows()}
        b_inst_hist = [{"bin": k, "cnt": ih_map.get(k, 0), "pct": round(100.0 * ih_map.get(k, 0) / ih_tot, 1)} for k in ["1x", "2-3x", "4-6x", "7-9x", "10x+"]]

        # Seller profile
        s_sub = seller_df[seller_df["state"] == st]
        if len(s_sub):
            sr = s_sub.iloc[0]
            s_info = {
                "sellers": int(sr["sellers"]),
                "orders_sold": int(sr["orders_sold"]),
                "gmv_sold": float(sr["gmv_sold_brl"]),
                "avg_days": float(sr["avg_days"]),
                "late_pct": float(sr["late_pct"]),
            }
        else:
            s_info = {"sellers": 0, "orders_sold": 0, "gmv_sold": 0.0, "avg_days": 0.0, "late_pct": 0.0}

        # Seller payments
        sp_sub = spay_df[spay_df["state"] == st]
        sp_tot = float(sp_sub["pay_rows"].sum()) or 1.0
        s_pay = {}
        s_cc_inst = 0.0
        for _, spr in sp_sub.iterrows():
            s_pay[spr["payment_type"]] = round(100.0 * spr["pay_rows"] / sp_tot, 1)
            if spr["payment_type"] == "credit_card" and pd.notna(spr["avg_cc_inst"]):
                s_cc_inst = float(spr["avg_cc_inst"])

        # Flows (top 5 inbound sources for buyer; top 5 outbound destinations for seller)
        in_f = flow_df[flow_df["dest"] == st].head(5)
        in_tot = float(flow_df[flow_df["dest"] == st]["orders"].sum()) or 1.0
        inbound = [{"st": r["origin"], "orders": int(r["orders"]), "share": round(100.0 * r["orders"] / in_tot, 1), "avg_days": float(r["avg_days"]), "late_pct": float(r["late_pct"])} for _, r in in_f.iterrows()]

        out_f = flow_df[flow_df["origin"] == st].head(5)
        out_tot = float(flow_df[flow_df["origin"] == st]["orders"].sum()) or 1.0
        outbound = [{"st": r["dest"], "orders": int(r["orders"]), "share": round(100.0 * r["orders"] / out_tot, 1), "avg_days": float(r["avg_days"]), "late_pct": float(r["late_pct"])} for _, r in out_f.iterrows()]

        bol_pct = b_pay.get("boleto", 0.0)
        orders = int(b["orders"])
        avg_days = float(b["avg_days"])

        # Objective transparent persona tags (no hallucination!)
        if s_info["sellers"] >= 100 and avg_days <= 13:
            persona = "hub"
        elif bol_pct >= 24:
            persona = "boleto"
        elif cc_inst >= 4.1:
            persona = "installment"
        elif avg_days >= 18:
            persona = "remote"
        else:
            persona = "balanced"

        states_data[st] = {
            **shapes[st],
            "small_sample": orders < 100,
            "persona": persona,
            "buyer": {
                "orders": orders,
                "unique_buyers": int(b["unique_buyers"]),
                "gmv": float(b["gmv_brl"]),
                "avg_ticket": float(b["avg_ticket_brl"]),
                "avg_days": avg_days,
                "late_pct": float(b["late_pct"]),
                "freight_pct": float(b["freight_pct"]),
                "avg_score": float(b["avg_score"]),
                "pay": b_pay,
                "cc_inst": cc_inst,
                "inst_hist": b_inst_hist,
                "top_cats": [map_cat(r) for _, r in bcat_df[bcat_df["state"] == st].iterrows()],
                "top_origins": inbound,
            },
            "seller": {
                **s_info,
                "pay": s_pay,
                "cc_inst": s_cc_inst,
                "top_cats": [map_cat(r) for _, r in scat_df[scat_df["state"] == st].iterrows()],
                "top_dests": outbound,
            },
        }

    # Global top 25 interstate flows (origin != dest) for "overview arcs" mode
    top_flows = [
        {"origin": r["origin"], "dest": r["dest"], "orders": int(r["orders"]), "avg_days": float(r["avg_days"]), "late_pct": float(r["late_pct"])}
        for _, r in flow_df[flow_df["origin"] != flow_df["dest"]].head(28).iterrows()
    ]

    # Global Brazil totals
    global_pay_df = pd.read_sql_query("""
        SELECT p.payment_type, COUNT(*) AS rows, ROUND(SUM(p.payment_value), 0) AS val,
               ROUND(AVG(CASE WHEN p.payment_type='credit_card' THEN p.payment_installments END), 2) AS avg_inst
        FROM payments p JOIN orders o ON p.order_id=o.order_id
        WHERE o.order_status='delivered' AND p.payment_type<>'not_defined'
        GROUP BY p.payment_type ORDER BY rows DESC
    """, con)
    gp_tot = float(global_pay_df["rows"].sum())
    global_pay = [{"type": r["payment_type"], "share": round(100.0 * r["rows"] / gp_tot, 1), "val": float(r["val"]), "avg_inst": (None if pd.isna(r["avg_inst"]) else float(r["avg_inst"]))} for _, r in global_pay_df.iterrows()]

    # Global repeat check
    rep = pd.read_sql_query("""
        WITH pu AS (
            SELECT c.customer_unique_id, COUNT(DISTINCT o.order_id) AS n
            FROM orders o JOIN customers c ON o.customer_id=c.customer_id
            WHERE o.order_status='delivered' GROUP BY c.customer_unique_id
        )
        SELECT COUNT(*) AS uniq, SUM(CASE WHEN n>=2 THEN 1 ELSE 0 END) AS rep FROM pu
    """, con).iloc[0]

    payload = {
        "generated_at": "2026-12-29",
        "period": "2016.09–2018.10",
        "global": {
            "delivered_orders": int(buyer_df["orders"].sum()),
            "unique_buyers": int(rep["uniq"]),
            "repeat_buyers": int(rep["rep"]),
            "repeat_pct": round(100.0 * int(rep["rep"]) / int(rep["uniq"]), 1),
            "delivered_gmv": float(buyer_df["gmv_brl"].sum()),
            "active_sellers": int(seller_df["sellers"].sum()),
            "payments": global_pay,
            "installments": inst_global_df.to_dict(orient="records"),
        },
        "top_flows": top_flows,
        "states": states_data,
        "sql_lab": sql_lab,
    }

    out = SITE_DIR / "atlas_data.js"
    out.write_text("window.ATLAS_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"4) Wrote {out} ({out.stat().st_size:,} bytes)")
    print("   Global:", {k: v for k, v in payload["global"].items() if k not in ("payments", "installments")})
    con.close()

if __name__ == "__main__":
    main()
