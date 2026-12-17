package com.supermarket.tienda.dto;

import com.supermarket.tienda.models.ProductVariant;

import java.util.List;

public record ProductDetailView(
        Long id,
        String name,
        String image,
        String categoryName,
        List<ProductVariant> activeVariants
) {
}
