package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record VariantDto(
        Long id,
        String size,
        BigDecimal price,
        BigDecimal offerPrice,
        Integer stock
) {
}
