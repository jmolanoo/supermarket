package com.supermarket.tienda.services;

import com.supermarket.tienda.dto.AdminOrderDetailDto;
import com.supermarket.tienda.dto.AdminOrderDto;
import com.supermarket.tienda.exceptions.ResourceNotFoundException;
import com.supermarket.tienda.models.Order;
import com.supermarket.tienda.repositories.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderService {

    private final OrderRepository orderRepository;

    public List<AdminOrderDto> getAllOrderDtosDesc() {
        return orderRepository.findAllByOrderByDateDesc().stream()
                .map(order -> new AdminOrderDto(
                        order.getId(),
                        order.getUser().getName(),
                        order.getDate(),
                        order.getStatus().name(),
                        order.getAddress(),
                        order.getPaymentMethod(),
                        order.getPaymentReference(),
                        order.getPaymentStatus(),
                        order.getGatewayTransactionId(),
                        order.getTotal(),
                        order.getOrderDetails().stream()
                                .map(d -> new AdminOrderDetailDto(
                                        d.getId(),
                                        d.getProductVariant().getProduct().getName(),
                                        d.getProductVariant().getProduct().getImage(),
                                        d.getProductVariant().getSize(),
                                        d.getAmount(),
                                        d.getUnitPrice(),
                                        d.getSubtotal()
                                ))
                                .toList()
                ))
                .toList();
    }

    public long countAllOrders() {
        return orderRepository.count();
    }

    public long countOrdersByStatus(Order.OrderStatus status) {
        return orderRepository.countByStatus(status);
    }

    @Transactional
    public void markOrderAsDone(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado."));
        order.setStatus(Order.OrderStatus.DONE);
        orderRepository.save(order);
    }
}
