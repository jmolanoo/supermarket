package com.supermarket.tienda.dto;

public record AuthStatusResponse(
        boolean authenticated,
        UserDto user
) {
}
