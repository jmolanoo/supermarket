package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record AdminOrderDetailDto(
        Long id,
        String productName,
        String image,
        String size,
        Integer amount,
        BigDecimal unitPrice,
        BigDecimal subtotal
) {
}
