-- 01_state_buyer_profile.sql
-- Per-state buyer overview: delivered orders, GMV, avg ticket, transit days, late %, freight %, avg score.
WITH ov AS (
    SELECT order_id, SUM(price) AS gmv, SUM(freight_value) AS freight
    FROM items
    GROUP BY order_id
),
rd AS (
    SELECT order_id, AVG(review_score) AS score
    FROM reviews
    GROUP BY order_id
)
SELECT
    c.customer_state AS state,
    COUNT(*) AS orders,
    COUNT(DISTINCT c.customer_unique_id) AS unique_buyers,
    ROUND(SUM(ov.gmv), 0) AS gmv_brl,
    ROUND(AVG(ov.gmv + ov.freight), 1) AS avg_ticket_brl,
    ROUND(AVG(julianday(o.order_delivered_customer_date) - julianday(o.order_purchase_timestamp)), 1) AS avg_days,
    ROUND(100.0 * AVG(CASE WHEN o.order_delivered_customer_date > o.order_estimated_delivery_date THEN 1.0 ELSE 0.0 END), 1) AS late_pct,
    ROUND(100.0 * SUM(ov.freight) / SUM(ov.gmv + ov.freight), 1) AS freight_pct,
    ROUND(AVG(rd.score), 2) AS avg_score
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
JOIN ov ON o.order_id = ov.order_id
LEFT JOIN rd ON o.order_id = rd.order_id
WHERE o.order_status = 'delivered'
  AND o.order_delivered_customer_date IS NOT NULL
GROUP BY c.customer_state
ORDER BY orders DESC;
