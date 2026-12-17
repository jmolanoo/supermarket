package com.supermarket.tienda.dto;

public record AuthProvidersResponse(
        boolean googleEnabled,
        String googleClientId
) {
}
