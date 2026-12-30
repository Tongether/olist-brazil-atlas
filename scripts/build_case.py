import json
import re
import sqlite3
import time
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "data" / "olist.db"
SQL_PATH = ROOT / "sql" / "07_case_rj_2018.sql"
OUT = ROOT / "site" / "case_data.js"

con = sqlite3.connect(DB)

sql_text = SQL_PATH.read_text(encoding="utf-8")
t0 = time.perf_counter()
monthly_df = pd.read_sql_query(sql_text, con)
sql_ms = round((time.perf_counter() - t0) * 1000, 1)

# On-time vs Late attribution for RJ across Jan (Base), Feb-Mar (Crisis), Apr (Recovery)
attr_df = pd.read_sql_query("""
WITH rd AS (SELECT order_id, AVG(review_score) sc FROM reviews GROUP BY order_id)
SELECT
  CASE WHEN substr(o.order_purchase_timestamp,1,7)='2018-01' THEN 'base'
       WHEN substr(o.order_purchase_timestamp,1,7) IN ('2018-02','2018-03') THEN 'crisis'
       ELSE 'recovery' END grp,
  CASE WHEN julianday(o.order_delivered_customer_date) <= julianday(o.order_estimated_delivery_date) THEN 'ontime'
       WHEN julianday(o.order_delivered_customer_date) - julianday(o.order_estimated_delivery_date) <= 3 THEN 'late_1_3'
       ELSE 'late_gt3' END delay_grp,
  COUNT(*) n,
  SUM(CASE WHEN rd.sc<=2 THEN 1 ELSE 0 END) bad_n,
  ROUND(100.0*SUM(CASE WHEN rd.sc<=2 THEN 1 ELSE 0 END)/COUNT(*),1) bad_pct
FROM orders o JOIN customers c ON o.customer_id=c.customer_id JOIN rd ON o.order_id=rd.order_id
WHERE o.order_status='delivered' AND c.customer_state='RJ'
  AND substr(o.order_purchase_timestamp,1,7) IN ('2018-01','2018-02','2018-03','2018-04')
  AND o.order_delivered_customer_date IS NOT NULL
GROUP BY grp, delay_grp
""", con)

# Origin breakdown for RJ during crisis (Feb-Mar 2018)
ori_df = pd.read_sql_query("""
WITH rd AS (SELECT order_id, AVG(review_score) sc FROM reviews GROUP BY order_id)
SELECT s.seller_state origin,
  COUNT(DISTINCT i.order_id) orders,
  ROUND(AVG(julianday(o.order_delivered_customer_date)-julianday(o.order_delivered_carrier_date)),1) transit_d,
  ROUND(100.0*AVG(CASE WHEN o.order_delivered_customer_date>o.order_estimated_delivery_date THEN 1.0 ELSE 0.0 END),1) late_pct,
  ROUND(100.0*SUM(CASE WHEN rd.sc<=2 THEN 1 ELSE 0 END)/COUNT(*),1) bad_pct
FROM items i JOIN orders o ON i.order_id=o.order_id
JOIN sellers s ON i.seller_id=s.seller_id
JOIN customers c ON o.customer_id=c.customer_id
JOIN rd ON o.order_id=rd.order_id
WHERE o.order_status='delivered' AND c.customer_state='RJ'
  AND substr(o.order_purchase_timestamp,1,7) IN ('2018-02','2018-03')
  AND o.order_delivered_customer_date IS NOT NULL AND o.order_delivered_carrier_date IS NOT NULL
GROUP BY origin ORDER BY orders DESC LIMIT 6
""", con)

# Payment amplification during crisis
pay_df = pd.read_sql_query("""
WITH rd AS (SELECT order_id, AVG(review_score) sc FROM reviews GROUP BY order_id)
SELECT p.payment_type,
  COUNT(*) n,
  ROUND(AVG(p.payment_value),1) avg_val,
  ROUND(AVG(CASE WHEN p.payment_type='credit_card' THEN p.payment_installments END),2) avg_inst,
  ROUND(100.0*SUM(CASE WHEN rd.sc<=2 THEN 1 ELSE 0 END)/COUNT(*),1) bad_pct
FROM payments p JOIN orders o ON p.order_id=o.order_id JOIN customers c ON o.customer_id=c.customer_id JOIN rd ON o.order_id=rd.order_id
WHERE o.order_status='delivered' AND c.customer_state='RJ'
  AND substr(o.order_purchase_timestamp,1,7) IN ('2018-02','2018-03')
  AND p.payment_type <> 'not_defined'
GROUP BY p.payment_type ORDER BY n DESC
""", con)

# Review text keyword mining
rev_df = pd.read_sql_query("""
SELECT r.review_score, r.review_comment_message msg
FROM orders o JOIN customers c ON o.customer_id=c.customer_id JOIN reviews r ON o.order_id=r.order_id
WHERE o.order_status='delivered' AND c.customer_state='RJ'
  AND substr(o.order_purchase_timestamp,1,7) IN ('2018-02','2018-03')
  AND r.review_score <= 2 AND r.review_comment_message IS NOT NULL
""", con)
tot_txt = len(rev_df)
kws_spec = [
    ("delay", r"atras|prazo|demor|tarde|correio|entrega|nao entreg|não entreg|nunca cheg", "物流延误 / 超期", "Delivery Delay", "Retraso / plazo"),
    ("not_received", r"não receb|nao receb|ainda não|ainda nao|nao cheg|não cheg", "评价时尚未收到货", "Not Received Yet", "Aún no recibido"),
    ("correios", r"correio", "直接点名 Correios 邮政", "Named Correios", "Mencionan Correios"),
    ("damaged", r"defeit|quebr|danific|errad|diferent|falt|incomplet", "破损 / 错发 / 质量差", "Damaged / Wrong", "Dañado / distinto"),
    ("support", r"contato|respond|retorno|atendimento|suporte|mensagem", "联系不上客服/卖家", "No Support Reply", "Sin respuesta"),
    ("refund", r"estorn|reembols|cancel|dinheiro|devolv", "要求退款 / 取消", "Refund / Cancel", "Reembolso / cancelación"),
]
kw_rows = []
for key, pat, zh, en, es in kws_spec:
    hits = int(rev_df["msg"].str.lower().str.contains(pat, regex=True).sum())
    kw_rows.append({"key": key, "zh": zh, "en": en, "es": es, "hits": hits, "pct": round(100.0 * hits / tot_txt, 1)})

# Verify exact crisis totals
c_sub = attr_df[attr_df["grp"] == "crisis"]
crisis_orders = int(c_sub["n"].sum())
crisis_bad = int(c_sub["bad_n"].sum())
gt3_row = c_sub[c_sub["delay_grp"] == "late_gt3"].iloc[0]

# Verified real Portuguese quotes from RJ Feb-Mar 2018 bad reviews
quotes = [
    {
        "score": 1,
        "pt": "Meu produto ainda não foi entregue e os correios notificaram que não chegou lá ainda",
        "zh": "我的商品还没送到，Correios 邮政系统通知说包裹甚至还没到达网点。",
        "en": "My product hasn't been delivered yet and Correios notified that it hasn't even arrived there.",
        "es": "Mi producto aún no ha sido entregado y Correios notificó que ni siquiera llegó allí."
    },
    {
        "score": 1,
        "pt": "Já se passaram cinco dias do último dia do prazo e até hoje não recebi vnada",
        "zh": "已经过了最后承诺送达日五天了，直到今天什么都没收到。",
        "en": "Five days have already passed since the last promised date and I still haven't received anything.",
        "es": "Ya pasaron cinco días desde el último día del plazo y hasta hoy no recibí nada."
    },
    {
        "score": 1,
        "pt": "Fui informado que o produto chegaria até o dia 18/03/2018, mas até agora não recebi.",
        "zh": "平台通知说 2018/03/18 前会送到，但直到现在仍未收到。",
        "en": "I was told the product would arrive by 18/03/2018, but so far I haven't received it.",
        "es": "Me informaron que llegaría hasta el 18/03/2018, pero hasta ahora no lo recibí."
    },
    {
        "score": 1,
        "pt": "O vendedor não entregou o produto. Pedi à lannister que fizesse as devidas cobranças.",
        "zh": "卖家没有把货送到，我已要求平台去追责处理。",
        "en": "The seller didn't deliver the product. I asked the platform to follow up.",
        "es": "El vendedor no entregó el producto. Pedí a la plataforma que hiciera el seguimiento."
    },
]

payload = {
    "sql_ms": sql_ms,
    "sql_text": sql_text.strip(),
    "monthly": monthly_df.to_dict(orient="records"),
    "attribution": attr_df.to_dict(orient="records"),
    "crisis_summary": {
        "orders": crisis_orders,
        "bad_orders": crisis_bad,
        "gt3_orders": int(gt3_row["n"]),
        "gt3_bad": int(gt3_row["bad_n"]),
        "gt3_share_of_orders": round(100.0 * int(gt3_row["n"]) / crisis_orders, 1),
        "gt3_share_of_bad": round(100.0 * int(gt3_row["bad_n"]) / crisis_bad, 1),
        "text_bad_count": tot_txt,
    },
    "origins": ori_df.to_dict(orient="records"),
    "payments": pay_df.where(pd.notna(pay_df), None).to_dict(orient="records"),
    "keywords": kw_rows,
    "quotes": quotes,
}

OUT.write_text("window.CASE_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(f"Wrote {OUT} ({OUT.stat().st_size:,} bytes) | SQL {sql_ms} ms")
print("Crisis summary:", payload["crisis_summary"])
con.close()
