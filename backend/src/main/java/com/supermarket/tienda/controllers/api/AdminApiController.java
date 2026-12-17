package com.supermarket.tienda.controllers.api;

import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.services.AdminAnalyticsService;
import com.supermarket.tienda.services.OrderService;
import com.supermarket.tienda.services.ProductService;
import com.supermarket.tienda.services.SupplierService;
import com.supermarket.tienda.services.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/admin")
public class AdminApiController {

    private final UserService userService;
    private final OrderService orderService;
    private final ProductService productService;
    private final SupplierService supplierService;
    private final AdminAnalyticsService adminAnalyticsService;

    @GetMapping("/dashboard")
    public AdminDashboardResponse getDashboard() {
        return adminAnalyticsService.buildDashboardResponse();
    }

    @GetMapping("/orders")
    public List<AdminOrderDto> getOrders() {
        return orderService.getAllOrderDtosDesc();
    }

    @PatchMapping("/orders/{orderId}/done")
    public Map<String, String> markOrderDone(@PathVariable Long orderId) {
        orderService.markOrderAsDone(orderId);
        return Map.of("message", "Pedido #" + orderId + " marcado como realizado.");
    }

    @GetMapping("/inventory")
    public AdminInventoryResponse getInventory() {
        return productService.getAdminInventoryResponse();
    }

    @PostMapping("/inventory/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> createProduct(@Valid @RequestBody CreateProductRequest request) {
        productService.createProduct(request);
        return Map.of("message", "Producto creado correctamente.");
    }

    @PostMapping("/inventory/variants")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> createVariant(@Valid @RequestBody CreateVariantRequest request) {
        productService.createVariant(request);
        return Map.of("message", "Variante creada correctamente.");
    }

    @PatchMapping("/inventory/variants/{variantId}/stock")
    public Map<String, String> adjustStock(
            @PathVariable Long variantId,
            @Valid @RequestBody AdjustStockRequest request) {
        productService.adjustStock(variantId, request.action(), request.amount());
        return Map.of("message", "Stock actualizado correctamente.");
    }

    @PutMapping("/inventory/variants/{variantId}")
    public Map<String, String> updateVariant(
            @PathVariable Long variantId,
            @Valid @RequestBody UpdateProductVariantRequest request) {
        productService.updateVariantAndProduct(variantId, request);
        return Map.of("message", "Producto y variante actualizados.");
    }

    @PatchMapping("/inventory/variants/{variantId}/offer")
    public Map<String, String> updateVariantOffer(
            @PathVariable Long variantId,
            @RequestBody(required = false) UpdateOfferRequest request) {
        productService.updateVariantOffer(variantId, request);
        boolean cleared = request == null || (request.offerPrice() == null && request.discountPercent() == null);
        return Map.of("message", cleared ? "Oferta eliminada correctamente." : "Oferta actualizada correctamente.");
    }

    @DeleteMapping("/inventory/variants/{variantId}")
    public Map<String, String> deleteVariant(@PathVariable Long variantId) {
        ProductService.VariantDeletionResult result = productService.deleteOrArchiveVariant(variantId);
        String msg = switch (result) {
            case ARCHIVED_HAS_ORDERS, ARCHIVED_LAST_VARIANT ->
                    "La variante tiene historial de pedidos; se archivó para proteger las ventas registradas.";
            case DELETED_PRODUCT -> "Producto y su última variante eliminados correctamente.";
            case DELETED_VARIANT -> "Variante eliminada correctamente.";
        };
        return Map.of("message", msg);
    }

    @GetMapping("/users")
    public List<AdminUserDto> getUsers() {
        return adminAnalyticsService.getEnrichedUsers();
    }

    @PutMapping("/users/{userId}")
    public Map<String, String> updateUser(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserRequest request) {
        User currentAdmin = userService.getCurrentUserOrThrow();
        userService.updateUserByAdmin(userId, currentAdmin.getId(), request);
        return Map.of("message", "Usuario actualizado correctamente.");
    }

    @GetMapping("/suppliers")
    public List<AdminSupplierDto> getSuppliers() {
        return supplierService.getAllSuppliersWithMetrics();
    }

    @PostMapping("/suppliers")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createSupplier(@Valid @RequestBody SupplierRequest request) {
        AdminSupplierDto created = supplierService.createSupplier(request);
        return Map.of("message", "Proveedor creado correctamente.", "supplier", created);
    }

    @PutMapping("/suppliers/{supplierId}")
    public Map<String, String> updateSupplier(
            @PathVariable Long supplierId,
            @Valid @RequestBody SupplierRequest request) {
        supplierService.updateSupplier(supplierId, request);
        return Map.of("message", "Proveedor actualizado correctamente.");
    }

    @DeleteMapping("/suppliers/{supplierId}")
    public Map<String, String> deleteSupplier(@PathVariable Long supplierId) {
        supplierService.deleteSupplier(supplierId);
        return Map.of("message", "Proveedor eliminado correctamente. Sus productos quedaron sin asignación.");
    }

    @PutMapping("/suppliers/{supplierId}/products")
    public Map<String, Object> assignSupplierProducts(
            @PathVariable Long supplierId,
            @RequestBody AssignSupplierProductsRequest request) {
        int count = supplierService.assignProductsToSupplier(supplierId, request.productIds());
        return Map.of(
                "message", "Productos del proveedor actualizados (" + count + " asignados).",
                "assignedCount", count
        );
    }
}
