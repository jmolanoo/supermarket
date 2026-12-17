package com.supermarket.tienda.repositories;

import com.supermarket.tienda.models.OrderDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface OrderDetailRepository extends JpaRepository<OrderDetail, Long> {
    boolean existsByProductVariant_Id(Long variantId);

    @Query("SELECT od.productVariant.product.id, SUM(od.amount) " +
           "FROM OrderDetail od " +
           "WHERE od.order.status = com.supermarket.tienda.models.Order$OrderStatus.DONE " +
           "AND od.productVariant.active = true " +
           "GROUP BY od.productVariant.product.id " +
           "ORDER BY SUM(od.amount) DESC")
    List<Object[]> findTopSellingProductCounts();
}
