package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record SalesPointDto(
        String date,
        long ordersCount,
        BigDecimal revenue
) {
}
