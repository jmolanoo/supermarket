package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record CartItemDto(
        Long cartItemId,
        Long variantId,
        Long productId,
        String productName,
        String image,
        String size,
        BigDecimal unitPrice,
        int quantity,
        int stock,
        BigDecimal subtotal
) {
}
