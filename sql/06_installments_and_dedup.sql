-- 06_installments_and_dedup.sql
-- Brazil credit-card installment leverage (1x vs 10x+) showing why parcelamento drives GMV.
SELECT
    CASE
        WHEN payment_installments = 1 THEN '1x'
        WHEN payment_installments <= 3 THEN '2-3x'
        WHEN payment_installments <= 6 THEN '4-6x'
        WHEN payment_installments <= 9 THEN '7-9x'
        ELSE '10x+'
    END AS inst_bin,
    COUNT(*) AS payments,
    ROUND(AVG(payment_value), 1) AS avg_brl,
    ROUND(SUM(payment_value), 0) AS total_brl,
    ROUND(100.0 * SUM(payment_value) / (SELECT SUM(payment_value) FROM payments WHERE payment_type = 'credit_card'), 1) AS gmv_share_pct
FROM payments
WHERE payment_type = 'credit_card'
GROUP BY inst_bin
ORDER BY MIN(payment_installments);
