package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record CategorySalesDto(
        String categoryName,
        long unitsSold,
        BigDecimal revenue,
        double sharePercent
) {
}
