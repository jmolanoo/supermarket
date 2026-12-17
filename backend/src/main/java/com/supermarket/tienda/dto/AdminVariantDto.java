package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record AdminVariantDto(
        Long id,
        Long productId,
        String productName,
        String image,
        Long categoryId,
        String categoryName,
        String size,
        BigDecimal price,
        BigDecimal offerPrice,
        Integer stock,
        Long supplierId,
        String supplierName,
        long unitsSold,
        Integer discountPercent
) {
}
