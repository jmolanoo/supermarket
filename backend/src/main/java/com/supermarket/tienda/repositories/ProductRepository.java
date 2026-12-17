package com.supermarket.tienda.repositories;

import com.supermarket.tienda.models.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query(
        value = "SELECT DISTINCT p.id FROM Product p JOIN p.productVariants v " +
                "WHERE v.active = true AND v.offerPrice IS NULL ORDER BY p.id ASC",
        countQuery = "SELECT COUNT(DISTINCT p.id) FROM Product p JOIN p.productVariants v " +
                     "WHERE v.active = true AND v.offerPrice IS NULL"
    )
    Page<Long> findCatalogProductIds(Pageable pageable);

    @Query(
        value = "SELECT DISTINCT p.id FROM Product p JOIN p.productVariants v " +
                "WHERE p.category.id = :categoryId AND v.active = true ORDER BY p.id ASC",
        countQuery = "SELECT COUNT(DISTINCT p.id) FROM Product p JOIN p.productVariants v " +
                     "WHERE p.category.id = :categoryId AND v.active = true"
    )
    Page<Long> findActiveProductIdsByCategory(@Param("categoryId") Long categoryId, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "productVariants"})
    List<Product> findAllWithDetailsByIdIn(Collection<Long> ids);

    @EntityGraph(attributePaths = {"category", "productVariants"})
    Optional<Product> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"category", "productVariants"})
    @Query("SELECT DISTINCT p FROM Product p JOIN p.productVariants v " +
           "WHERE p.category.id = :categoryId AND p.id <> :excludeId AND v.active = true " +
           "ORDER BY p.id ASC")
    List<Product> findRelatedActiveProducts(@Param("categoryId") Long categoryId,
                                            @Param("excludeId") Long excludeId);

    @EntityGraph(attributePaths = {"category", "productVariants"})
    @Query("SELECT DISTINCT p FROM Product p JOIN p.productVariants v " +
           "WHERE p.category.id IN :categoryIds AND p.id NOT IN :excludeIds AND v.active = true " +
           "ORDER BY p.id ASC")
    List<Product> findRecommendedByCategoriesExcluding(@Param("categoryIds") Collection<Long> categoryIds,
                                                       @Param("excludeIds") Collection<Long> excludeIds);

    @EntityGraph(attributePaths = {"category", "productVariants"})
    @Query("SELECT DISTINCT p FROM Product p JOIN p.productVariants v " +
           "WHERE v.active = true " +
           "AND (:onlyOffers = false OR v.offerPrice IS NOT NULL) " +
           "AND (:categoryId IS NULL OR p.category.id = :categoryId) " +
           "AND (:pattern IS NULL OR LOWER(p.name) LIKE :pattern) " +
           "AND (:minPrice IS NULL OR COALESCE(v.offerPrice, v.price) >= :minPrice) " +
           "AND (:maxPrice IS NULL OR COALESCE(v.offerPrice, v.price) <= :maxPrice) " +
           "ORDER BY p.name ASC")
    List<Product> searchActiveCatalog(@Param("categoryId") Long categoryId,
                                      @Param("onlyOffers") boolean onlyOffers,
                                      @Param("pattern") String pattern,
                                      @Param("minPrice") BigDecimal minPrice,
                                      @Param("maxPrice") BigDecimal maxPrice);

    @EntityGraph(attributePaths = {"category", "productVariants"})
    @Query("SELECT DISTINCT p FROM Product p JOIN p.productVariants v " +
           "WHERE v.active = true ORDER BY p.name ASC")
    List<Product> findAllActiveCatalog();

    @EntityGraph(attributePaths = {"category", "supplier"})
    List<Product> findAllByOrderByNameAsc();

    @EntityGraph(attributePaths = {"category", "supplier"})
    List<Product> findBySupplier_IdOrderByNameAsc(Long supplierId);
}
