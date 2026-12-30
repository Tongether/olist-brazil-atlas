-- 07_case_rj_2018.sql
-- Forensic case study: Rio de Janeiro (RJ) review-score collapse in Feb–Mar 2018
-- Splits end-to-end fulfillment into payment approval, seller handover, and carrier transit,
-- comparing RJ vs SP benchmark and on-time vs late >3d review decomposition.

WITH rd AS (
    SELECT order_id, AVG(review_score) AS sc
    FROM reviews
    GROUP BY order_id
)
SELECT
    substr(o.order_purchase_timestamp, 1, 7) AS ym,
    c.customer_state AS st,
    COUNT(*) AS orders,
    ROUND(AVG(rd.sc), 2) AS avg_score,
    ROUND(100.0 * SUM(CASE WHEN rd.sc <= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS bad_pct,
    ROUND(100.0 * AVG(CASE WHEN o.order_delivered_customer_date > o.order_estimated_delivery_date THEN 1.0 ELSE 0.0 END), 1) AS late_pct,
    ROUND(AVG(julianday(o.order_approved_at) - julianday(o.order_purchase_timestamp)), 2) AS approval_days,
    ROUND(AVG(julianday(o.order_delivered_carrier_date) - julianday(o.order_approved_at)), 2) AS handover_days,
    ROUND(AVG(julianday(o.order_delivered_customer_date) - julianday(o.order_delivered_carrier_date)), 1) AS transit_days
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
JOIN rd ON o.order_id = rd.order_id
WHERE o.order_status = 'delivered'
  AND o.order_delivered_customer_date IS NOT NULL
  AND o.order_delivered_carrier_date IS NOT NULL
  AND o.order_approved_at IS NOT NULL
  AND c.customer_state IN ('RJ', 'SP')
  AND substr(o.order_purchase_timestamp, 1, 7) BETWEEN '2017-09' AND '2018-06'
GROUP BY ym, st
ORDER BY ym, st;
