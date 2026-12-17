package com.supermarket.tienda.controllers.api;

import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.models.CartItem;
import com.supermarket.tienda.models.Order;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.services.CartService;
import com.supermarket.tienda.services.ProductService;
import com.supermarket.tienda.services.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cart")
public class CartApiController {

    private final CartService cartService;
    private final ProductService productService;
    private final UserService userService;

    @GetMapping
    public CartResponse getCart() {
        User currentUser = userService.getCurrentUserOrThrow();
        List<CartItem> items = cartService.getCartItemsForUser(currentUser.getId());
        List<CartItemDto> itemDtos = cartService.toCartItemDtos(items);
        BigDecimal total = itemDtos.stream()
                .map(CartItemDto::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        List<ProductCardDto> recommended = productService.getRecommendedProductsForCart(items);
        return new CartResponse(itemDtos, itemDtos.size(), total, recommended);
    }

    @PostMapping("/items")
    public Map<String, Object> addItem(@Valid @RequestBody AddToCartRequest request) {
        User currentUser = userService.getCurrentUserOrThrow();
        String productName = cartService.addToCart(currentUser.getId(), request.variantId(), request.quantity());
        int itemCount = cartService.getCartItemCount(currentUser.getId());
        return Map.of(
                "productName", productName,
                "itemCount", itemCount,
                "message", "El producto " + productName + " se añadió correctamente al carrito."
        );
    }

    @PatchMapping("/items/{cartItemId}")
    public CartItemUpdateResponse updateQuantity(
            @PathVariable Long cartItemId,
            @Valid @RequestBody UpdateCartItemRequest request) {
        User currentUser = userService.getCurrentUserOrThrow();
        return cartService.updateItemQuantity(currentUser.getId(), cartItemId, request.quantity());
    }

    @PostMapping("/items/remove")
    public Map<String, Object> removeItems(@Valid @RequestBody CartSelectionRequest request) {
        User currentUser = userService.getCurrentUserOrThrow();
        cartService.removeItems(currentUser.getId(), request.selectedItems());
        return Map.of(
                "message", "Productos eliminados del carrito.",
                "itemCount", cartService.getCartItemCount(currentUser.getId())
        );
    }

    @PostMapping("/checkout")
    public Map<String, Object> checkout(@Valid @RequestBody CheckoutRequest request) {
        User currentUser = userService.getCurrentUserOrThrow();
        Order order = cartService.createOrder(
                currentUser.getId(),
                request.selectedItems(),
                request.address(),
                request.paymentMethod()
        );
        return Map.of(
                "orderId", order.getId(),
                "itemCount", cartService.getCartItemCount(currentUser.getId()),
                "message", "Pedido realizado exitosamente."
        );
    }
}
