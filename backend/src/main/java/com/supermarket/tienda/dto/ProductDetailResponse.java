package com.supermarket.tienda.dto;

import java.util.List;

public record ProductDetailResponse(
        Long id,
        String name,
        String image,
        Long categoryId,
        String categoryName,
        List<VariantDto> variants,
        List<ProductCardDto> relatedProducts
) {
}
