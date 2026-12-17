package com.supermarket.tienda.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminUserDto(
        Long id,
        String name,
        String email,
        String role,
        long totalOrders,
        long completedOrders,
        BigDecimal totalSpent,
        LocalDateTime lastOrderDate
) {
}
