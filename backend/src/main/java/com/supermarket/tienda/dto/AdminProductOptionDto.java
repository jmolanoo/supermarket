package com.supermarket.tienda.dto;

public record AdminProductOptionDto(
        Long id,
        String name,
        String categoryName,
        Long supplierId,
        String supplierName
) {
}
