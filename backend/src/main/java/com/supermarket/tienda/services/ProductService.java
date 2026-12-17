package com.supermarket.tienda.services;

import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.exceptions.BusinessRuleException;
import com.supermarket.tienda.exceptions.ResourceNotFoundException;
import com.supermarket.tienda.models.CartItem;
import com.supermarket.tienda.models.Category;
import com.supermarket.tienda.models.Product;
import com.supermarket.tienda.models.ProductVariant;
import com.supermarket.tienda.models.Supplier;
import com.supermarket.tienda.repositories.*;
import lombok.RequiredArgsConstructor;
import org.apache.commons.text.similarity.JaroWinklerSimilarity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    public static final String DEFAULT_IMAGE = "/images/product-placeholder.svg";
    private static final int LOW_STOCK_THRESHOLD = 10;
    private static final int MAX_PAGE_SIZE = 24;
    private static final BigDecimal PRICE_BUCKET_SIZE = BigDecimal.valueOf(5000);
    private static final BigDecimal TOP_PRICE_BUCKET = BigDecimal.valueOf(25000);

    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderDetailRepository orderDetailRepository;

    public enum VariantDeletionResult {
        DELETED_VARIANT,
        DELETED_PRODUCT,
        ARCHIVED_HAS_ORDERS,
        ARCHIVED_LAST_VARIANT
    }

    public PageResponse<ProductCardDto> getCatalogProductsPage(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        Page<Long> idPage = productRepository.findCatalogProductIds(PageRequest.of(safePage, safeSize));
        if (idPage.isEmpty()) {
            return new PageResponse<>(List.of(), safePage, safeSize, idPage.getTotalElements(), idPage.getTotalPages(), idPage.hasNext());
        }

        Map<Long, Product> byId = productRepository.findAllWithDetailsByIdIn(idPage.getContent()).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        List<ProductCardDto> items = idPage.getContent().stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(p -> toProductCardDto(p, true))
                .filter(Objects::nonNull)
                .toList();

        return new PageResponse<>(items, safePage, safeSize, idPage.getTotalElements(), idPage.getTotalPages(), idPage.hasNext());
    }

    public PageResponse<ProductCardDto> getCategoryProductsPage(Long categoryId, int page, int size) {
        if (!categoryRepository.existsById(categoryId)) {
            throw new ResourceNotFoundException("La categoría solicitada no existe.");
        }
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        Page<Long> idPage = productRepository.findActiveProductIdsByCategory(categoryId, PageRequest.of(safePage, safeSize));
        if (idPage.isEmpty()) {
            return new PageResponse<>(List.of(), safePage, safeSize, idPage.getTotalElements(), idPage.getTotalPages(), idPage.hasNext());
        }

        Map<Long, Product> byId = productRepository.findAllWithDetailsByIdIn(idPage.getContent()).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        List<ProductCardDto> items = idPage.getContent().stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(p -> toProductCardDto(p, false))
                .filter(Objects::nonNull)
                .toList();

        return new PageResponse<>(items, safePage, safeSize, idPage.getTotalElements(), idPage.getTotalPages(), idPage.hasNext());
    }

    public HomeSectionsResponse getHomeSections() {
        PageResponse<OfferCardDto> offersPage = getOffersPage(0, 18);

        Map<Long, Long> soldByProductId = new HashMap<>();
        for (Object[] row : orderDetailRepository.findTopSellingProductCounts()) {
            Long productId = ((Number) row[0]).longValue();
            Long totalSold = ((Number) row[1]).longValue();
            soldByProductId.put(productId, totalSold);
        }

        List<Category> categories = categoryRepository.findAllByOrderByNameAsc();
        Map<Long, List<Product>> productsByCategory = new LinkedHashMap<>();
        for (Category cat : categories) {
            productsByCategory.put(cat.getId(), new ArrayList<>());
        }
        for (Product product : productRepository.findAllActiveCatalog()) {
            List<Product> bucket = productsByCategory.get(product.getCategory().getId());
            if (bucket != null) {
                bucket.add(product);
            }
        }

        List<CategoryHomeSectionDto> categorySections = new ArrayList<>();
        for (Category cat : categories) {
            List<Product> catProducts = productsByCategory.getOrDefault(cat.getId(), List.of());
            List<Product> sortedById = catProducts.stream()
                    .sorted(Comparator.comparing(Product::getId))
                    .toList();

            int initialPageSize = 6;
            List<ProductCardDto> firstSix = sortedById.stream()
                    .limit(initialPageSize)
                    .map(p -> toProductCardDto(p, false))
                    .filter(Objects::nonNull)
                    .toList();

            long totalInCategory = sortedById.size();
            int totalPages = (int) Math.ceil((double) totalInCategory / initialPageSize);
            PageResponse<ProductCardDto> initialPage = new PageResponse<>(
                    firstSix,
                    0,
                    initialPageSize,
                    totalInCategory,
                    totalPages,
                    totalInCategory > initialPageSize
            );

            List<FeaturedProductCardDto> featured = buildFeaturedForCategory(sortedById, soldByProductId);
            CategoryDto catDto = new CategoryDto(cat.getId(), cat.getName(), cat.getIcon());
            categorySections.add(new CategoryHomeSectionDto(catDto, totalInCategory, featured, initialPage));
        }

        return new HomeSectionsResponse(offersPage.items(), offersPage.totalElements(), categorySections);
    }

    private List<FeaturedProductCardDto> buildFeaturedForCategory(List<Product> catProducts, Map<Long, Long> soldByProductId) {
        List<FeaturedProductCardDto> featured = new ArrayList<>();
        Set<Long> addedIds = new HashSet<>();

        // 1. Top sellers in category (up to 5)
        catProducts.stream()
                .filter(p -> soldByProductId.getOrDefault(p.getId(), 0L) > 0)
                .sorted(Comparator
                        .comparingLong((Product p) -> soldByProductId.getOrDefault(p.getId(), 0L))
                        .reversed()
                        .thenComparing(Product::getId))
                .limit(5)
                .forEach(p -> {
                    ProductCardDto card = toProductCardDto(p, false);
                    if (card != null && addedIds.add(p.getId())) {
                        featured.add(toFeaturedCard(card, "MÁS VENDIDO", soldByProductId.getOrDefault(p.getId(), 0L)));
                    }
                });

        // 2. Fill remaining up to 9 slots with discounted offer products in category
        for (Product p : catProducts) {
            if (featured.size() >= 9) break;
            if (addedIds.contains(p.getId())) continue;
            ProductCardDto card = toProductCardDto(p, false);
            if (card != null && card.offerPrice() != null) {
                addedIds.add(p.getId());
                featured.add(toFeaturedCard(card, "OFERTA", soldByProductId.getOrDefault(p.getId(), 0L)));
            }
        }

        // 3. Fallback fill if a category has < 9 combined items
        for (Product p : catProducts) {
            if (featured.size() >= 9) break;
            if (addedIds.contains(p.getId())) continue;
            ProductCardDto card = toProductCardDto(p, false);
            if (card != null) {
                addedIds.add(p.getId());
                featured.add(toFeaturedCard(card, "DESTACADO", soldByProductId.getOrDefault(p.getId(), 0L)));
            }
        }

        return featured;
    }

    private FeaturedProductCardDto toFeaturedCard(ProductCardDto card, String badge, long soldCount) {
        return new FeaturedProductCardDto(
                card.id(),
                card.name(),
                card.image(),
                card.categoryName(),
                card.defaultSize(),
                card.price(),
                card.offerPrice(),
                card.defaultVariantId(),
                card.defaultVariantStock(),
                badge,
                soldCount
        );
    }

    public PageResponse<OfferCardDto> getOffersPage(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        Page<ProductVariant> offersPage = productVariantRepository
                .findByActiveTrueAndOfferPriceIsNotNullOrderByIdAsc(PageRequest.of(safePage, safeSize));

        List<OfferCardDto> items = offersPage.getContent().stream()
                .map(v -> new OfferCardDto(
                        v.getId(),
                        v.getProduct().getId(),
                        v.getProduct().getName(),
                        resolveImage(v.getProduct().getImage()),
                        v.getSize(),
                        v.getPrice(),
                        v.getOfferPrice(),
                        v.getStock()
                ))
                .toList();

        return new PageResponse<>(
                items,
                safePage,
                safeSize,
                offersPage.getTotalElements(),
                offersPage.getTotalPages(),
                offersPage.hasNext()
        );
    }

    public Optional<ProductDetailView> getProductDetail(Long id) {
        return productRepository.findDetailedById(id)
                .flatMap(product -> {
                    List<ProductVariant> activeVariants = product.getProductVariants().stream()
                            .filter(ProductVariant::isActive)
                            .sorted(Comparator.comparing(ProductVariant::getPrice))
                            .toList();

                    if (activeVariants.isEmpty()) {
                        return Optional.empty();
                    }

                    return Optional.of(new ProductDetailView(
                            product.getId(),
                            product.getName(),
                            resolveImage(product.getImage()),
                            product.getCategory().getName(),
                            activeVariants
                    ));
                });
    }

    public List<ProductCardDto> getRelatedProducts(Long productId, Long categoryId) {
        if (categoryId == null) {
            return List.of();
        }
        return productRepository.findRelatedActiveProducts(categoryId, productId).stream()
                .map(p -> toProductCardDto(p, false))
                .filter(Objects::nonNull)
                .limit(8)
                .toList();
    }

    public Optional<Long> getProductCategoryId(Long productId) {
        return productRepository.findDetailedById(productId)
                .map(Product::getCategory)
                .map(Category::getId);
    }

    public List<ProductCardDto> getRecommendedProductsForCart(List<CartItem> cartItems) {
        if (cartItems == null || cartItems.isEmpty()) {
            return List.of();
        }

        Set<Long> excludeProductIds = cartItems.stream()
                .map(item -> item.getProductVariant().getProduct().getId())
                .collect(Collectors.toSet());

        Set<Long> categoryIds = cartItems.stream()
                .map(item -> item.getProductVariant().getProduct().getCategory().getId())
                .collect(Collectors.toSet());

        if (categoryIds.isEmpty() || excludeProductIds.isEmpty()) {
            return List.of();
        }

        return productRepository.findRecommendedByCategoriesExcluding(categoryIds, excludeProductIds).stream()
                .map(p -> toProductCardDto(p, false))
                .filter(Objects::nonNull)
                .limit(8)
                .toList();
    }

    public List<ProductCardDto> searchCatalog(String query, Long categoryId, Integer priceMin) {
        return searchCatalog(query, categoryId, false, priceMin);
    }

    public List<ProductCardDto> searchCatalog(String query, Long categoryId, boolean onlyOffers, Integer priceMin) {
        String cleanedQuery = (query != null) ? query.trim().toLowerCase(Locale.ROOT) : "";
        boolean hasQuery = !cleanedQuery.isEmpty();

        if (!hasQuery && categoryId == null && !onlyOffers && priceMin == null) {
            return List.of();
        }

        String pattern = hasQuery ? "%" + cleanedQuery + "%" : null;
        BigDecimal minPrice = (priceMin != null) ? BigDecimal.valueOf(priceMin) : null;
        BigDecimal maxPrice = (priceMin != null && minPrice.compareTo(TOP_PRICE_BUCKET) < 0)
                ? minPrice.add(PRICE_BUCKET_SIZE)
                : null;

        List<Product> matches = new ArrayList<>(
                productRepository.searchActiveCatalog(categoryId, onlyOffers, pattern, minPrice, maxPrice)
        );

        JaroWinklerSimilarity jw = new JaroWinklerSimilarity();

        if (matches.isEmpty() && hasQuery) {
            matches = productRepository.findAllActiveCatalog().stream()
                    .filter(p -> categoryId == null || p.getCategory().getId().equals(categoryId))
                    .filter(p -> !onlyOffers || p.getProductVariants().stream().anyMatch(v -> v.isActive() && v.getOfferPrice() != null))
                    .filter(p -> matchesPriceRange(p, minPrice, maxPrice))
                    .filter(p -> jw.apply(cleanedQuery, p.getName().toLowerCase(Locale.ROOT)) >= 0.72)
                    .collect(Collectors.toCollection(ArrayList::new));
        }

        if (hasQuery) {
            matches.sort((a, b) -> {
                Double simA = jw.apply(cleanedQuery, a.getName().toLowerCase(Locale.ROOT));
                Double simB = jw.apply(cleanedQuery, b.getName().toLowerCase(Locale.ROOT));
                return simB.compareTo(simA);
            });
        }

        return matches.stream()
                .map(p -> toProductCardDtoForRange(p, minPrice, maxPrice, onlyOffers))
                .filter(Objects::nonNull)
                .toList();
    }

    public List<CategoryDto> getCategories() {
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getIcon()))
                .toList();
    }

    public ProductDetailResponse getProductDetailResponse(Long id) {
        Product product = productRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado."));

        List<VariantDto> activeVariants = product.getProductVariants().stream()
                .filter(ProductVariant::isActive)
                .sorted(Comparator.comparing(ProductVariant::getPrice))
                .map(v -> new VariantDto(v.getId(), v.getSize(), v.getPrice(), v.getOfferPrice(), v.getStock()))
                .toList();

        if (activeVariants.isEmpty()) {
            throw new ResourceNotFoundException("El producto solicitado no tiene variantes disponibles.");
        }

        List<ProductCardDto> related = getRelatedProducts(product.getId(), product.getCategory().getId());

        return new ProductDetailResponse(
                product.getId(),
                product.getName(),
                resolveImage(product.getImage()),
                product.getCategory().getId(),
                product.getCategory().getName(),
                activeVariants,
                related
        );
    }

    public String getSearchHeading(String query, Long categoryId) {
        return getSearchHeading(query, categoryId, false);
    }

    public String getSearchHeading(String query, Long categoryId, boolean onlyOffers) {
        if (onlyOffers) {
            return (query != null && !query.trim().isEmpty())
                    ? "Ofertas · " + query.trim()
                    : "Productos en Oferta";
        }
        if (categoryId != null) {
            return categoryRepository.findById(categoryId)
                    .map(Category::getName)
                    .orElse("Categoría");
        }
        return (query != null && !query.trim().isEmpty()) ? query.trim() : "";
    }

    public AdminInventoryResponse getAdminInventoryResponse() {
        Map<Long, Long> soldByProductId = getSoldCountsByProductId();
        List<AdminSupplierSummaryDto> suppliers = supplierRepository.findAllByOrderByNameAsc().stream()
                .map(s -> new AdminSupplierSummaryDto(s.getId(), s.getName(), s.getCategoryFocus()))
                .toList();

        return new AdminInventoryResponse(
                getAllActiveVariants().stream().map(v -> toAdminVariantDto(v, soldByProductId)).toList(),
                getLowStockVariants().stream().map(v -> toAdminVariantDto(v, soldByProductId)).toList(),
                getOutOfStockVariants().stream().map(v -> toAdminVariantDto(v, soldByProductId)).toList(),
                getCategories(),
                getAllProductsForSelect().stream()
                        .map(p -> new AdminProductOptionDto(
                                p.getId(),
                                p.getName(),
                                p.getCategory().getName(),
                                p.getSupplier() != null ? p.getSupplier().getId() : null,
                                p.getSupplier() != null ? p.getSupplier().getName() : "Sin proveedor"
                        ))
                        .toList(),
                suppliers
        );
    }

    public List<AdminVariantDto> getLowStockVariantDtos() {
        Map<Long, Long> soldByProductId = getSoldCountsByProductId();
        return getLowStockVariants().stream()
                .map(v -> toAdminVariantDto(v, soldByProductId))
                .toList();
    }

    private Map<Long, Long> getSoldCountsByProductId() {
        Map<Long, Long> map = new HashMap<>();
        for (Object[] row : orderDetailRepository.findTopSellingProductCounts()) {
            map.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return map;
    }

    private AdminVariantDto toAdminVariantDto(ProductVariant v, Map<Long, Long> soldByProductId) {
        Product p = v.getProduct();
        Supplier supplier = p.getSupplier();
        Integer discountPct = null;
        if (v.getOfferPrice() != null && v.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal diff = v.getPrice().subtract(v.getOfferPrice());
            discountPct = diff.multiply(BigDecimal.valueOf(100))
                    .divide(v.getPrice(), 0, RoundingMode.HALF_UP)
                    .intValue();
        }
        return new AdminVariantDto(
                v.getId(),
                p.getId(),
                p.getName(),
                resolveImage(p.getImage()),
                p.getCategory().getId(),
                p.getCategory().getName(),
                v.getSize(),
                v.getPrice(),
                v.getOfferPrice(),
                v.getStock(),
                supplier != null ? supplier.getId() : null,
                supplier != null ? supplier.getName() : "Sin proveedor",
                soldByProductId.getOrDefault(p.getId(), 0L),
                discountPct
        );
    }

    public List<ProductVariant> getAllActiveVariants() {
        return productVariantRepository.findByActiveTrueOrderByProduct_NameAscSizeAsc();
    }

    public List<ProductVariant> getOutOfStockVariants() {
        return productVariantRepository.findByActiveTrueAndStockEqualsOrderByProduct_NameAsc(0);
    }

    public List<ProductVariant> getLowStockVariants() {
        return productVariantRepository.findByActiveTrueAndStockGreaterThanAndStockLessThanOrderByStockAsc(0, LOW_STOCK_THRESHOLD);
    }

    public List<Product> getAllProductsForSelect() {
        return productRepository.findAllByOrderByNameAsc();
    }

    @Transactional
    public void createProduct(CreateProductRequest req) {
        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("La categoría seleccionada no existe."));
        Supplier supplier = resolveSupplier(req.getSupplierId());

        Product product = Product.builder()
                .name(req.getName().trim())
                .image(resolveImage(req.getImage()))
                .price(req.getPrice())
                .category(category)
                .supplier(supplier)
                .build();

        Product savedProduct = productRepository.save(product);

        ProductVariant variant = ProductVariant.builder()
                .product(savedProduct)
                .size(req.getSize().trim())
                .price(req.getPrice())
                .stock(req.getStock())
                .active(true)
                .build();

        productVariantRepository.save(variant);
    }

    @Transactional
    public void createVariant(CreateVariantRequest req) {
        Product product = productRepository.findById(req.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("El producto base no existe."));

        validateOfferPrice(req.getPrice(), req.getOfferPrice());

        ProductVariant variant = ProductVariant.builder()
                .product(product)
                .size(req.getSize().trim())
                .price(req.getPrice())
                .offerPrice(req.getOfferPrice())
                .stock(req.getStock())
                .active(true)
                .build();

        productVariantRepository.save(variant);
    }

    @Transactional
    public void adjustStock(Long variantId, String action, int amount) {
        if (amount < 1) {
            throw new BusinessRuleException("La cantidad para ajustar stock debe ser mayor o igual a 1.");
        }

        ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("La variante de producto no existe."));

        if ("increase".equals(action)) {
            variant.setStock(variant.getStock() + amount);
        } else if ("decrease".equals(action)) {
            variant.setStock(Math.max(0, variant.getStock() - amount));
        } else {
            throw new BusinessRuleException("Acción de ajuste de stock inválida.");
        }

        productVariantRepository.save(variant);
    }

    @Transactional
    public void updateVariantAndProduct(Long variantId, UpdateProductVariantRequest req) {
        ProductVariant variant = productVariantRepository.findDetailedById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("La variante de producto no existe."));

        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("La categoría seleccionada no existe."));

        validateOfferPrice(req.getPrice(), req.getOfferPrice());

        Product product = variant.getProduct();
        product.setName(req.getName().trim());
        product.setCategory(category);
        if (req.getSupplierId() != null) {
            product.setSupplier(resolveSupplier(req.getSupplierId()));
        } else {
            product.setSupplier(null);
        }
        if (req.getImage() != null && !req.getImage().isBlank()) {
            product.setImage(req.getImage().trim());
        }
        product.setPrice(req.getPrice());
        productRepository.save(product);

        variant.setSize(req.getSize().trim());
        variant.setPrice(req.getPrice());
        variant.setOfferPrice(req.getOfferPrice());
        variant.setStock(req.getStock());
        productVariantRepository.save(variant);
    }

    @Transactional
    public void updateVariantOffer(Long variantId, UpdateOfferRequest req) {
        ProductVariant variant = productVariantRepository.findDetailedById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("La variante de producto no existe."));

        if (req == null || (req.offerPrice() == null && req.discountPercent() == null)) {
            variant.setOfferPrice(null);
            productVariantRepository.save(variant);
            return;
        }

        BigDecimal basePrice = variant.getPrice();
        BigDecimal computedOffer;
        if (req.discountPercent() != null) {
            int pct = req.discountPercent();
            if (pct < 1 || pct > 90) {
                throw new BusinessRuleException("El porcentaje de descuento debe estar entre 1% y 90%.");
            }
            BigDecimal raw = basePrice.multiply(BigDecimal.valueOf(100 - pct))
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (basePrice.compareTo(BigDecimal.valueOf(1000)) >= 0) {
                long roundedHundred = Math.round(raw.doubleValue() / 100.0) * 100L;
                computedOffer = BigDecimal.valueOf(Math.max(100L, roundedHundred));
            } else {
                computedOffer = raw;
            }
            if (computedOffer.compareTo(basePrice) >= 0) {
                computedOffer = raw;
            }
        } else {
            computedOffer = req.offerPrice();
        }

        if (computedOffer.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("El precio de oferta debe ser mayor a 0.");
        }
        validateOfferPrice(basePrice, computedOffer);
        variant.setOfferPrice(computedOffer);
        productVariantRepository.save(variant);
    }

    private Supplier resolveSupplier(Long supplierId) {
        if (supplierId == null) {
            return null;
        }
        return supplierRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("El proveedor seleccionado no existe."));
    }

    @Transactional
    public VariantDeletionResult deleteOrArchiveVariant(Long variantId) {
        ProductVariant variant = productVariantRepository.findDetailedById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("La variante de producto no existe."));

        cartItemRepository.deleteByProductVariant_Id(variantId);

        if (orderDetailRepository.existsByProductVariant_Id(variantId)) {
            variant.setActive(false);
            productVariantRepository.save(variant);
            return VariantDeletionResult.ARCHIVED_HAS_ORDERS;
        }

        Product product = variant.getProduct();
        long activeCount = productVariantRepository.countByProduct_IdAndActiveTrue(product.getId());

        if (activeCount <= 1 && product.getProductVariants().stream()
                .anyMatch(v -> !v.getId().equals(variantId) && orderDetailRepository.existsByProductVariant_Id(v.getId()))) {
            variant.setActive(false);
            productVariantRepository.save(variant);
            return VariantDeletionResult.ARCHIVED_LAST_VARIANT;
        }

        if (activeCount <= 1) {
            productRepository.delete(product);
            return VariantDeletionResult.DELETED_PRODUCT;
        }

        product.getProductVariants().removeIf(v -> v.getId().equals(variantId));
        productVariantRepository.delete(variant);
        return VariantDeletionResult.DELETED_VARIANT;
    }

    private void validateOfferPrice(BigDecimal price, BigDecimal offerPrice) {
        if (offerPrice != null && offerPrice.compareTo(price) >= 0) {
            throw new BusinessRuleException("El precio de oferta debe ser menor que el precio base.");
        }
    }

    private boolean matchesPriceRange(Product product, BigDecimal minPrice, BigDecimal maxPrice) {
        return product.getProductVariants().stream()
                .filter(ProductVariant::isActive)
                .anyMatch(v -> isWithinRange(v.getEffectivePrice(), minPrice, maxPrice));
    }

    private boolean isWithinRange(BigDecimal value, BigDecimal minPrice, BigDecimal maxPrice) {
        if (minPrice != null && value.compareTo(minPrice) < 0) {
            return false;
        }
        return maxPrice == null || value.compareTo(maxPrice) <= 0;
    }

    private ProductCardDto toProductCardDto(Product product, boolean preferNormalVariant) {
        List<ProductVariant> activeVariants = product.getProductVariants().stream()
                .filter(ProductVariant::isActive)
                .toList();

        if (activeVariants.isEmpty()) {
            return null;
        }

        ProductVariant selected = preferNormalVariant
                ? activeVariants.stream()
                    .filter(v -> v.getOfferPrice() == null)
                    .min(Comparator.comparing(ProductVariant::getPrice))
                    .orElse(null)
                : activeVariants.stream()
                    .min(Comparator.comparing(ProductVariant::getEffectivePrice))
                    .orElse(null);

        if (selected == null) {
            return null;
        }

        return new ProductCardDto(
                product.getId(),
                product.getName(),
                resolveImage(product.getImage()),
                product.getCategory().getName(),
                selected.getSize(),
                selected.getPrice(),
                selected.getOfferPrice(),
                selected.getId(),
                selected.getStock()
        );
    }

    private ProductCardDto toProductCardDtoForRange(Product product, BigDecimal minPrice, BigDecimal maxPrice, boolean onlyOffers) {
        Optional<ProductVariant> selected = product.getProductVariants().stream()
                .filter(ProductVariant::isActive)
                .filter(v -> !onlyOffers || v.getOfferPrice() != null)
                .filter(v -> isWithinRange(v.getEffectivePrice(), minPrice, maxPrice))
                .min(Comparator.comparing(ProductVariant::getEffectivePrice));

        if (selected.isEmpty()) {
            return null;
        }

        ProductVariant v = selected.get();
        return new ProductCardDto(
                product.getId(),
                product.getName(),
                resolveImage(product.getImage()),
                product.getCategory().getName(),
                v.getSize(),
                v.getPrice(),
                v.getOfferPrice(),
                v.getId(),
                v.getStock()
        );
    }

    private String resolveImage(String image) {
        return (image == null || image.isBlank()) ? DEFAULT_IMAGE : image.trim();
    }
}
