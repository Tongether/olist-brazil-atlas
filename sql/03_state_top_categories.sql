-- 03_state_top_categories.sql
-- Top 5 buyer categories per state (delivered order items).
WITH cat_agg AS (
    SELECT
        c.customer_state AS state,
        COALESCE(cm.product_category_name_english, p.product_category_name, 'unknown') AS en,
        COALESCE(p.product_category_name, 'unknown') AS pt,
        COUNT(*) AS items_sold,
        ROUND(SUM(i.price), 0) AS gmv_brl
    FROM items i
    JOIN orders o ON i.order_id = o.order_id
    JOIN customers c ON o.customer_id = c.customer_id
    JOIN products p ON i.product_id = p.product_id
    LEFT JOIN cat_map cm ON p.product_category_name = cm.product_category_name
    WHERE o.order_status = 'delivered'
    GROUP BY c.customer_state, en, pt
),
ranked AS (
    SELECT *,
           ROUND(100.0 * items_sold / SUM(items_sold) OVER (PARTITION BY state), 1) AS share_pct,
           ROW_NUMBER() OVER (PARTITION BY state ORDER BY items_sold DESC) AS rn
    FROM cat_agg
)
SELECT state, pt, en, items_sold, gmv_brl, share_pct, rn
FROM ranked
WHERE rn <= 5
ORDER BY state, rn;
