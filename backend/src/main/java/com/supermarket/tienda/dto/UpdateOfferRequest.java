package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record UpdateOfferRequest(
        BigDecimal offerPrice,
        Integer discountPercent
) {
}
