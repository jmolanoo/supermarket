package com.supermarket.tienda.dto;

import java.util.List;

public record SearchResponse(
        List<ProductCardDto> items,
        String rawQuery,
        String heading,
        Long categoryId,
        Integer priceMin,
        boolean onlyOffers
) {
}
