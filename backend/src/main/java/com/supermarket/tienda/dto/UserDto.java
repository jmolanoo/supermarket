package com.supermarket.tienda.dto;

public record UserDto(
        Long id,
        String name,
        String email,
        String role
) {
}
