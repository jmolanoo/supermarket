package com.supermarket.tienda.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
        List<CartItemDto> items,
        int itemCount,
        BigDecimal total,
        List<ProductCardDto> recommendedProducts
) {
}
