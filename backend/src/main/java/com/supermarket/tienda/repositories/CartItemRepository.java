package com.supermarket.tienda.repositories;

import com.supermarket.tienda.models.CartItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    @EntityGraph(attributePaths = {"productVariant", "productVariant.product", "productVariant.product.category", "cart"})
    List<CartItem> findByCart_User_IdOrderByCartItemIdAsc(Long userId);

    @EntityGraph(attributePaths = {"productVariant", "productVariant.product", "cart", "cart.user"})
    List<CartItem> findAllByCartItemIdInAndCart_User_Id(Collection<Long> ids, Long userId);

    @EntityGraph(attributePaths = {"productVariant", "cart", "cart.user"})
    Optional<CartItem> findByCartItemIdAndCart_User_Id(Long cartItemId, Long userId);

    Optional<CartItem> findByCart_CartIdAndProductVariant_Id(Long cartId, Long variantId);

    long countByCart_User_Id(Long userId);

    void deleteByProductVariant_Id(Long variantId);
}
