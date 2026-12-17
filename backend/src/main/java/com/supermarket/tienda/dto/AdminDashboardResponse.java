package com.supermarket.tienda.dto;

import java.math.BigDecimal;
import java.util.List;

public record AdminDashboardResponse(
        long totalUsers,
        long pendingOrders,
        long doneOrders,
        long totalOrders,
        BigDecimal totalRevenue,
        BigDecimal pendingRevenue,
        BigDecimal averageTicket,
        long totalUnitsSold,
        long totalProducts,
        long activeOffersCount,
        long outOfStockCount,
        long totalSuppliers,
        List<SalesPointDto> salesTimeline,
        List<CategorySalesDto> salesByCategory,
        List<PaymentMethodSalesDto> salesByPaymentMethod,
        List<TopSellingProductDto> topSellingProducts,
        List<RecentOrderSummaryDto> recentOrders,
        List<AdminVariantDto> lowStockVariants
) {
}
