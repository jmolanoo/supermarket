package com.supermarket.tienda.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record AdminOrderDto(
        Long id,
        String customerName,
        LocalDateTime date,
        String status,
        String address,
        String paymentMethod,
        String paymentReference,
        String paymentStatus,
        String gatewayTransactionId,
        BigDecimal total,
        List<AdminOrderDetailDto> details
) {
}
