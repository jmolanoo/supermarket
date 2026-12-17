package com.supermarket.tienda.dto;

import java.math.BigDecimal;
import java.util.List;

public record AdminSupplierDto(
        Long id,
        String name,
        String nit,
        String contactName,
        String phone,
        String email,
        String city,
        String address,
        String categoryFocus,
        Integer deliveryDays,
        boolean active,
        String notes,
        int assignedProductsCount,
        List<Long> assignedProductIds,
        long totalUnitsSold,
        BigDecimal totalRevenue,
        int lowStockProductsCount
) {
}
