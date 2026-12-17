package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record PaymentMethodSalesDto(
        String method,
        long ordersCount,
        BigDecimal revenue,
        double sharePercent
) {
}
