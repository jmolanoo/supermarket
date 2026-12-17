package com.supermarket.tienda.dto;

public record WompiPublicConfigResponse(
        boolean enabled,
        boolean configured,
        String environment,
        String publicKey,
        String currency
) {
}
