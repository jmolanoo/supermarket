package com.supermarket.tienda.repositories;

import com.supermarket.tienda.models.Order;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = {
            "user",
            "orderDetails",
            "orderDetails.productVariant",
            "orderDetails.productVariant.product",
            "orderDetails.productVariant.product.category",
            "orderDetails.productVariant.product.supplier"
    })
    List<Order> findAllByOrderByDateDesc();

    long countByStatus(Order.OrderStatus status);

    Optional<Order> findByPaymentReference(String paymentReference);
}
