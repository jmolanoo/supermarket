package com.supermarket.tienda.dto;

public record WompiCheckoutInitResponse(
        Long orderId,
        String reference,
        long amountInCents,
        String currency,
        String publicKey,
        String integritySignature,
        String redirectUrl,
        String checkoutUrl,
        String environment,
        String customerEmail,
        String customerName
) {
}
