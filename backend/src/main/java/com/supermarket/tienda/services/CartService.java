package com.supermarket.tienda.services;

import com.supermarket.tienda.dto.CartItemDto;
import com.supermarket.tienda.dto.CartItemUpdateResponse;
import com.supermarket.tienda.exceptions.BusinessRuleException;
import com.supermarket.tienda.exceptions.InsufficientStockException;
import com.supermarket.tienda.exceptions.ResourceNotFoundException;
import com.supermarket.tienda.exceptions.UnauthorizedCartAccessException;
import com.supermarket.tienda.models.*;
import com.supermarket.tienda.repositories.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final ProductVariantRepository productVariantRepository;
    private final OrderDetailRepository orderDetailRepository;
    private final OrderRepository orderRepository;

    public List<CartItem> getCartItemsForUser(Long userId) {
        if (userId == null) {
            return List.of();
        }
        return cartItemRepository.findByCart_User_IdOrderByCartItemIdAsc(userId);
    }

    public List<CartItemDto> toCartItemDtos(List<CartItem> items) {
        return items.stream()
                .map(item -> {
                    ProductVariant v = item.getProductVariant();
                    BigDecimal unitPrice = v.getEffectivePrice();
                    BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
                    return new CartItemDto(
                            item.getCartItemId(),
                            v.getId(),
                            v.getProduct().getId(),
                            v.getProduct().getName(),
                            v.getProduct().getImage() != null && !v.getProduct().getImage().isBlank()
                                    ? v.getProduct().getImage()
                                    : ProductService.DEFAULT_IMAGE,
                            v.getSize(),
                            unitPrice,
                            item.getQuantity(),
                            v.getStock() == null ? 0 : v.getStock(),
                            subtotal
                    );
                })
                .toList();
    }

    public int getCartItemCount(Long userId) {
        if (userId == null) {
            return 0;
        }
        return (int) cartItemRepository.countByCart_User_Id(userId);
    }

    @Transactional
    public String addToCart(Long userId, Long variantId, int quantity) {
        if (quantity < 1) {
            throw new BusinessRuleException("La cantidad mínima permitida es 1.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado."));

        ProductVariant variant = productVariantRepository.findByIdForUpdate(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("La variante solicitada no existe."));

        if (!variant.isActive()) {
            throw new BusinessRuleException("La variante seleccionada ya no está disponible.");
        }

        Cart cart = cartRepository.findByUser_Id(user.getId()).orElseGet(() -> {
            Cart newCart = Cart.builder().user(user).build();
            return cartRepository.save(newCart);
        });

        CartItem existingItem = cartItemRepository.findByCart_CartIdAndProductVariant_Id(cart.getCartId(), variant.getId())
                .orElse(null);

        int requestedTotal = (existingItem != null ? existingItem.getQuantity() : 0) + quantity;
        int availableStock = variant.getStock() == null ? 0 : variant.getStock();

        if (availableStock <= 0 || requestedTotal > availableStock) {
            throw new InsufficientStockException(
                    "Stock insuficiente para " + variant.getProduct().getName() + " (" + variant.getSize() + "). Disponibles: " + availableStock + "."
            );
        }

        BigDecimal effectivePrice = variant.getEffectivePrice();
        if (existingItem != null) {
            existingItem.setQuantity(requestedTotal);
            existingItem.setUnitPrice(effectivePrice);
            cartItemRepository.save(existingItem);
        } else {
            CartItem newItem = CartItem.builder()
                    .cart(cart)
                    .productVariant(variant)
                    .quantity(quantity)
                    .unitPrice(effectivePrice)
                    .build();
            cartItemRepository.save(newItem);
        }

        return variant.getProduct().getName();
    }

    @Transactional
    public CartItemUpdateResponse updateItemQuantity(Long userId, Long cartItemId, int quantity) {
        if (quantity < 1) {
            throw new BusinessRuleException("La cantidad mínima permitida es 1.");
        }

        CartItem item = cartItemRepository.findByCartItemIdAndCart_User_Id(cartItemId, userId)
                .orElseThrow(() -> new UnauthorizedCartAccessException("No tienes permiso para modificar este producto del carrito."));

        ProductVariant variant = productVariantRepository.findByIdForUpdate(item.getProductVariant().getId())
                .orElseThrow(() -> new ResourceNotFoundException("La variante asociada ya no existe."));

        if (!variant.isActive()) {
            throw new BusinessRuleException("Esta variante ya no está disponible.");
        }

        int availableStock = variant.getStock() == null ? 0 : variant.getStock();
        if (quantity > availableStock) {
            throw new InsufficientStockException(
                    "Solo hay " + availableStock + " unidades disponibles de " + variant.getProduct().getName() + " (" + variant.getSize() + ")."
            );
        }

        BigDecimal effectivePrice = variant.getEffectivePrice();
        item.setQuantity(quantity);
        item.setUnitPrice(effectivePrice);
        CartItem saved = cartItemRepository.save(item);

        return new CartItemUpdateResponse(
                saved.getCartItemId(),
                saved.getQuantity(),
                saved.getUnitPrice(),
                saved.getSubtotal(),
                availableStock
        );
    }

    @Transactional
    public void removeItems(Long userId, List<Long> cartItemIds) {
        List<CartItem> ownedItems = findOwnedCartItemsOrThrow(userId, cartItemIds);
        cartItemRepository.deleteAllInBatch(ownedItems);
    }

    @Transactional
    public Order createOrder(Long userId, List<Long> cartItemIds, String address, String paymentMethod) {
        if (paymentMethod == null || paymentMethod.isBlank()) {
            throw new BusinessRuleException("El método de pago es obligatorio.");
        }
        return createOrderInternal(userId, cartItemIds, address, paymentMethod.trim(), "LOCAL", "OFFLINE_PENDING", null);
    }

    @Transactional
    public Order createWompiPendingOrder(Long userId, List<Long> cartItemIds, String address) {
        Order order = createOrderInternal(userId, cartItemIds, address, "Wompi", "WOMPI", "PENDING", null);
        String reference = "SMKT-" + order.getId() + "-" + System.currentTimeMillis();
        order.setPaymentReference(reference);
        return orderRepository.save(order);
    }

    @Transactional
    public void restoreStockForOrder(Order order) {
        if (order == null || order.getOrderDetails() == null) {
            return;
        }
        for (OrderDetail detail : order.getOrderDetails()) {
            productVariantRepository.findByIdForUpdate(detail.getProductVariant().getId())
                    .ifPresent(variant -> {
                        int current = variant.getStock() == null ? 0 : variant.getStock();
                        variant.setStock(current + detail.getAmount());
                        productVariantRepository.save(variant);
                    });
        }
    }

    private Order createOrderInternal(
            Long userId,
            List<Long> cartItemIds,
            String address,
            String paymentMethod,
            String paymentGateway,
            String paymentStatus,
            String paymentReference) {
        if (address == null || address.isBlank()) {
            throw new BusinessRuleException("La dirección de entrega es obligatoria.");
        }

        List<CartItem> items = findOwnedCartItemsOrThrow(userId, cartItemIds);
        items.sort(Comparator.comparing(item -> item.getProductVariant().getId()));

        User user = items.get(0).getCart().getUser();
        BigDecimal orderTotal = BigDecimal.ZERO;
        List<OrderDetail> detailsToSave = new ArrayList<>();

        Order order = Order.builder()
                .user(user)
                .date(LocalDateTime.now())
                .status(Order.OrderStatus.PENDING)
                .address(address.trim())
                .paymentMethod(paymentMethod)
                .paymentGateway(paymentGateway)
                .paymentStatus(paymentStatus)
                .paymentReference(paymentReference)
                .total(BigDecimal.ZERO)
                .build();

        Order savedOrder = orderRepository.save(order);

        for (CartItem item : items) {
            ProductVariant variant = productVariantRepository.findByIdForUpdate(item.getProductVariant().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado."));

            int currentStock = variant.getStock() == null ? 0 : variant.getStock();
            if (!variant.isActive() || currentStock < item.getQuantity()) {
                throw new InsufficientStockException(
                        "Stock insuficiente para " + variant.getProduct().getName() + " (" + variant.getSize() + "). Disponibles: " + currentStock + "."
                );
            }

            BigDecimal unitPrice = variant.getEffectivePrice();
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
            orderTotal = orderTotal.add(subtotal);

            variant.setStock(currentStock - item.getQuantity());
            productVariantRepository.save(variant);

            detailsToSave.add(OrderDetail.builder()
                    .order(savedOrder)
                    .productVariant(variant)
                    .amount(item.getQuantity())
                    .unitPrice(unitPrice)
                    .subtotal(subtotal)
                    .build());
        }

        savedOrder.setTotal(orderTotal);
        Order persisted = orderRepository.save(savedOrder);
        orderDetailRepository.saveAll(detailsToSave);
        cartItemRepository.deleteAllInBatch(items);

        return persisted;
    }

    private List<CartItem> findOwnedCartItemsOrThrow(Long userId, List<Long> cartItemIds) {
        if (cartItemIds == null || cartItemIds.isEmpty()) {
            throw new BusinessRuleException("Debes seleccionar al menos un producto.");
        }

        List<Long> distinctIds = cartItemIds.stream().filter(Objects::nonNull).distinct().toList();
        if (distinctIds.isEmpty()) {
            throw new BusinessRuleException("Debes seleccionar al menos un producto.");
        }

        List<CartItem> items = cartItemRepository.findAllByCartItemIdInAndCart_User_Id(distinctIds, userId);
        if (items.size() != distinctIds.size()) {
            throw new UnauthorizedCartAccessException("Uno o más productos seleccionados no pertenecen a tu carrito.");
        }

        return new ArrayList<>(items);
    }
}
