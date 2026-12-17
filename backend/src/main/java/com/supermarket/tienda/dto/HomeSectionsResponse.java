package com.supermarket.tienda.dto;

import java.util.List;

public record HomeSectionsResponse(
        List<OfferCardDto> offers,
        long totalOffers,
        List<CategoryHomeSectionDto> categorySections
) {
}
