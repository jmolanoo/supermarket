package com.supermarket.tienda.dto;

import com.supermarket.tienda.models.ProductVariant;

import java.util.List;

public record AdminDashboardStatsDto(
        long totalUsers,
        long pendingOrders,
        long doneOrders,
        long totalOrders,
        List<ProductVariant> lowStockVariants
) {
}
