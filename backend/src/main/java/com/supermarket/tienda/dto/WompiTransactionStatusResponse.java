package com.supermarket.tienda.dto;

import java.math.BigDecimal;

public record WompiTransactionStatusResponse(
        Long orderId,
        String reference,
        String transactionId,
        String paymentStatus,
        String orderStatus,
        String paymentMethod,
        BigDecimal total
) {
}
