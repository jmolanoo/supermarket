package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record OfferCardDto(
        Long variantId,
        Long productId,
        String productName,
        String image,
        String size,
        BigDecimal price,
        BigDecimal offerPrice,
        Integer stock
) {
}
