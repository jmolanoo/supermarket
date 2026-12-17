package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record TopSellingProductDto(
        Long productId,
        String name,
        String image,
        String categoryName,
        String supplierName,
        long unitsSold,
        BigDecimal revenue,
        int currentStock,
        boolean hasOffer
) {
}
