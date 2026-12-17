package com.supermarket.tienda.controllers.api;

import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.services.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/catalog")
public class CatalogApiController {

    private final ProductService productService;

    @GetMapping("/home-sections")
    public HomeSectionsResponse getHomeSections() {
        return productService.getHomeSections();
    }

    @GetMapping("/categories")
    public List<CategoryDto> getCategories() {
        return productService.getCategories();
    }

    @GetMapping("/categories/{categoryId}/products")
    public PageResponse<ProductCardDto> getCategoryProducts(
            @PathVariable Long categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        return productService.getCategoryProductsPage(categoryId, page, size);
    }

    @GetMapping("/products")
    public PageResponse<ProductCardDto> getProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size) {
        return productService.getCatalogProductsPage(page, size);
    }

    @GetMapping("/offers")
    public PageResponse<OfferCardDto> getOffers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size) {
        return productService.getOffersPage(page, size);
    }

    @GetMapping("/products/{id}")
    public ProductDetailResponse getProductDetail(@PathVariable Long id) {
        return productService.getProductDetailResponse(id);
    }

    @GetMapping("/search")
    public SearchResponse search(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "categoria", required = false) String categoria,
            @RequestParam(value = "precioMin", required = false) Integer priceMin) {
        String trimmedCat = categoria == null ? "" : categoria.trim();
        boolean onlyOffers = "ofertas".equalsIgnoreCase(trimmedCat);
        Long categoryId = null;
        if (!onlyOffers && !trimmedCat.isEmpty()) {
            try {
                categoryId = Long.valueOf(trimmedCat);
            } catch (NumberFormatException ignored) {
                categoryId = null;
            }
        }
        List<ProductCardDto> items = productService.searchCatalog(query, categoryId, onlyOffers, priceMin);
        String rawQuery = query == null ? "" : query.trim();
        String heading = productService.getSearchHeading(rawQuery, categoryId, onlyOffers);
        return new SearchResponse(items, rawQuery, heading, categoryId, priceMin, onlyOffers);
    }
}
