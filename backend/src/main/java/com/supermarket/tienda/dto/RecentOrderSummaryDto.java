package com.supermarket.tienda.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RecentOrderSummaryDto(
        Long id,
        String customerName,
        LocalDateTime date,
        String status,
        String paymentMethod,
        BigDecimal total,
        int itemsCount
) {
}
