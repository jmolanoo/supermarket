package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record FeaturedProductCardDto(
        Long id,
        String name,
        String image,
        String categoryName,
        String defaultSize,
        BigDecimal price,
        BigDecimal offerPrice,
        Long defaultVariantId,
        Integer defaultVariantStock,
        String badge,
        long soldCount
) {
}
