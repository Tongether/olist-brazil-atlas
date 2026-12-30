-- 05_state_seller_profile.sql
-- Per-state seller supply overview: active sellers, orders shipped, GMV sold, late %.
SELECT
    s.seller_state AS state,
    COUNT(DISTINCT s.seller_id) AS sellers,
    COUNT(DISTINCT i.order_id) AS orders_sold,
    ROUND(SUM(i.price), 0) AS gmv_sold_brl,
    ROUND(AVG(julianday(o.order_delivered_customer_date) - julianday(o.order_purchase_timestamp)), 1) AS avg_days,
    ROUND(100.0 * AVG(CASE WHEN o.order_delivered_customer_date > o.order_estimated_delivery_date THEN 1.0 ELSE 0.0 END), 1) AS late_pct
FROM items i
JOIN orders o ON i.order_id = o.order_id
JOIN sellers s ON i.seller_id = s.seller_id
WHERE o.order_status = 'delivered'
  AND o.order_delivered_customer_date IS NOT NULL
GROUP BY s.seller_state
ORDER BY orders_sold DESC;
