package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record CartItemUpdateResponse(
        Long cartItemId,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal subtotal,
        int availableStock
) {
}
