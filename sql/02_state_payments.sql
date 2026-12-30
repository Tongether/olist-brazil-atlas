-- 02_state_payments.sql
-- Payment method mix & credit-card installment average per buyer state (excluding 3 not_defined rows).
SELECT
    c.customer_state AS state,
    p.payment_type,
    COUNT(*) AS pay_rows,
    ROUND(SUM(p.payment_value), 0) AS value_brl,
    ROUND(AVG(CASE WHEN p.payment_type = 'credit_card' THEN p.payment_installments END), 2) AS avg_cc_inst
FROM payments p
JOIN orders o ON p.order_id = o.order_id
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.order_status = 'delivered'
  AND p.payment_type <> 'not_defined'
GROUP BY c.customer_state, p.payment_type
ORDER BY c.customer_state, pay_rows DESC;
