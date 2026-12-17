package com.supermarket.tienda.dto;

import java.util.List;

public record CategoryHomeSectionDto(
        CategoryDto category,
        long totalProducts,
        List<FeaturedProductCardDto> featuredItems,
        PageResponse<ProductCardDto> products
) {
}
