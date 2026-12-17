package com.supermarket.tienda.repositories;

import com.supermarket.tienda.models.ProductVariant;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {

    @EntityGraph(attributePaths = {"product", "product.category"})
    Page<ProductVariant> findByActiveTrueAndOfferPriceIsNotNullOrderByIdAsc(Pageable pageable);

    @EntityGraph(attributePaths = {"product", "product.category", "product.supplier"})
    List<ProductVariant> findByActiveTrueOrderByProduct_NameAscSizeAsc();

    @EntityGraph(attributePaths = {"product", "product.category", "product.supplier"})
    List<ProductVariant> findByActiveTrueAndStockEqualsOrderByProduct_NameAsc(int stock);

    @EntityGraph(attributePaths = {"product", "product.category", "product.supplier"})
    List<ProductVariant> findByActiveTrueAndStockGreaterThanAndStockLessThanOrderByStockAsc(int minExclusive, int maxExclusive);

    long countByActiveTrueAndOfferPriceIsNotNull();

    long countByActiveTrueAndStockEquals(int stock);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM ProductVariant v JOIN FETCH v.product WHERE v.id = :id")
    Optional<ProductVariant> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = {"product"})
    Optional<ProductVariant> findDetailedById(Long id);

    long countByProduct_IdAndActiveTrue(Long productId);

    Optional<ProductVariant> findByProduct_NameAndSize(String productName, String size);
}
