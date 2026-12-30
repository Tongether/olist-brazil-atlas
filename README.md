# Brasil E-Commerce Atlas · Olist Interactive Map

- **Live Map**: [tongether.github.io/olist-brazil-atlas](https://tongether.github.io/olist-brazil-atlas/)
- **Forensic Case Study (RJ Feb–Mar 2018)**: [tongether.github.io/olist-brazil-atlas/case.html](https://tongether.github.io/olist-brazil-atlas/case.html)

An interactive, map-first web app exploring **what buyers and sellers prefer, how they pay, and how long orders take across all 27 Brazilian states** — built on 99,441 real orders from Kaggle's [Brazilian E-Commerce (Olist)](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) dataset (2016–2018).

> Zero backend, zero external CDNs, works offline over `file://` and deploys straight to GitHub Pages.

## Features

- **Real 27-State Interactive Map** (simplified from public GeoJSON into crisp inline SVG paths) with 4 color layers: Order Volume (log), Boleto Cash Share, Avg Credit Card Installments, and Avg Delivery Days.
- **Buyer ↔ Seller Perspective Switch** with animated interstate flow arcs: click any state to see its Top 5 categories (PT / 中文 / ES / EN), payment mix, credit-card installment distribution (`1x`–`10x+`), and Top 5 origin/destination states (clickable to jump).
- **Order Life Clock** ("buy → deliver → finish paying"): visualizes delivery transit time vs average credit-card installment horizon per state.
- **Side-by-Side State Comparison**: compare any two states (e.g., `SP` vs `RO` or `MA`).
- **Trilingual UI (`中文 / ES / EN`)** and a discreet **SQLite SQL Viewer** modal displaying the 6 real queries, execution timings, and output previews.
- **Dedicated Forensic Case Study (`site/case.html`)**: investigates Rio de Janeiro's Feb–Mar 2018 review collapse (`10.4% → 36.2%` bad reviews → `14.5%` recovery in April), decomposing on-time vs >3d late reviews (`71.6%` of crisis bad reviews), 3-stage transit splitting (`approval / handover / carrier transit`), `SP→RJ` vs `RJ→RJ` controls, 455 real text complaints, and Boleto amplification (`40.3%`).

## Reproduce Locally

1. Place the Olist CSV files in `data/` (or update `DATA_DIR` in `scripts/build_atlas.py`).
2. Run:
   ```bash
   python scripts/build_atlas.py
   ```
3. Open `site/index.html` in any browser.
