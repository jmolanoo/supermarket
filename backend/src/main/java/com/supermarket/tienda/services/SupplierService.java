package com.supermarket.tienda.services;

import com.supermarket.tienda.dto.AdminSupplierDto;
import com.supermarket.tienda.dto.AdminSupplierSummaryDto;
import com.supermarket.tienda.dto.SupplierRequest;
import com.supermarket.tienda.exceptions.BusinessRuleException;
import com.supermarket.tienda.exceptions.ResourceNotFoundException;
import com.supermarket.tienda.models.*;
import com.supermarket.tienda.repositories.OrderRepository;
import com.supermarket.tienda.repositories.ProductRepository;
import com.supermarket.tienda.repositories.ProductVariantRepository;
import com.supermarket.tienda.repositories.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final OrderRepository orderRepository;

    public List<AdminSupplierDto> getAllSuppliersWithMetrics() {
        List<Supplier> suppliers = supplierRepository.findAllByOrderByNameAsc();
        List<Product> products = productRepository.findAllByOrderByNameAsc();
        List<ProductVariant> activeVariants = productVariantRepository.findByActiveTrueOrderByProduct_NameAscSizeAsc();

        Set<Long> lowStockProductIds = new HashSet<>();
        for (ProductVariant v : activeVariants) {
            if (v.getStock() < 10) {
                lowStockProductIds.add(v.getProduct().getId());
            }
        }

        Map<Long, Long> soldByProduct = new HashMap<>();
        Map<Long, BigDecimal> revenueByProduct = new HashMap<>();
        for (Order order : orderRepository.findAllByOrderByDateDesc()) {
            if (order.getStatus() != Order.OrderStatus.DONE) continue;
            for (OrderDetail detail : order.getOrderDetails()) {
                Long pid = detail.getProductVariant().getProduct().getId();
                soldByProduct.merge(pid, (long) detail.getAmount(), Long::sum);
                revenueByProduct.merge(pid, detail.getSubtotal(), BigDecimal::add);
            }
        }

        Map<Long, List<Product>> productsBySupplier = new HashMap<>();
        for (Product p : products) {
            if (p.getSupplier() != null) {
                productsBySupplier.computeIfAbsent(p.getSupplier().getId(), k -> new ArrayList<>()).add(p);
            }
        }

        return suppliers.stream().map(s -> {
            List<Product> assigned = productsBySupplier.getOrDefault(s.getId(), List.of());
            List<Long> productIds = assigned.stream().map(Product::getId).toList();
            long units = 0;
            BigDecimal revenue = BigDecimal.ZERO;
            int lowStockCount = 0;
            for (Product p : assigned) {
                units += soldByProduct.getOrDefault(p.getId(), 0L);
                revenue = revenue.add(revenueByProduct.getOrDefault(p.getId(), BigDecimal.ZERO));
                if (lowStockProductIds.contains(p.getId())) {
                    lowStockCount++;
                }
            }
            return new AdminSupplierDto(
                    s.getId(),
                    s.getName(),
                    s.getNit(),
                    s.getContactName(),
                    s.getPhone(),
                    s.getEmail(),
                    s.getCity(),
                    s.getAddress(),
                    s.getCategoryFocus(),
                    s.getDeliveryDays(),
                    s.isActive(),
                    s.getNotes(),
                    assigned.size(),
                    productIds,
                    units,
                    revenue,
                    lowStockCount
            );
        }).toList();
    }

    public List<AdminSupplierSummaryDto> getSupplierSummaries() {
        return supplierRepository.findAllByOrderByNameAsc().stream()
                .map(s -> new AdminSupplierSummaryDto(s.getId(), s.getName(), s.getCategoryFocus()))
                .toList();
    }

    public long countActiveSuppliers() {
        return supplierRepository.countByActiveTrue();
    }

    @Transactional
    public AdminSupplierDto createSupplier(SupplierRequest req) {
        String name = req.getName().trim();
        String nit = req.getNit().trim();
        if (supplierRepository.existsByNameIgnoreCase(name)) {
            throw new BusinessRuleException("Ya existe un proveedor registrado con ese nombre.");
        }
        if (supplierRepository.existsByNitIgnoreCase(nit)) {
            throw new BusinessRuleException("Ya existe un proveedor registrado con ese NIT.");
        }

        Supplier saved = supplierRepository.save(Supplier.builder()
                .name(name)
                .nit(nit)
                .contactName(req.getContactName().trim())
                .phone(req.getPhone().trim())
                .email(req.getEmail().trim().toLowerCase(Locale.ROOT))
                .city(req.getCity().trim())
                .address(cleanOptional(req.getAddress()))
                .categoryFocus(cleanOptional(req.getCategoryFocus()))
                .deliveryDays(req.getDeliveryDays())
                .active(req.isActive())
                .notes(cleanOptional(req.getNotes()))
                .build());

        return toEmptyDto(saved);
    }

    @Transactional
    public void updateSupplier(Long id, SupplierRequest req) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado."));
        String name = req.getName().trim();
        String nit = req.getNit().trim();
        if (supplierRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new BusinessRuleException("Ya existe otro proveedor con ese nombre.");
        }
        if (supplierRepository.existsByNitIgnoreCaseAndIdNot(nit, id)) {
            throw new BusinessRuleException("Ya existe otro proveedor con ese NIT.");
        }

        supplier.setName(name);
        supplier.setNit(nit);
        supplier.setContactName(req.getContactName().trim());
        supplier.setPhone(req.getPhone().trim());
        supplier.setEmail(req.getEmail().trim().toLowerCase(Locale.ROOT));
        supplier.setCity(req.getCity().trim());
        supplier.setAddress(cleanOptional(req.getAddress()));
        supplier.setCategoryFocus(cleanOptional(req.getCategoryFocus()));
        supplier.setDeliveryDays(req.getDeliveryDays());
        supplier.setActive(req.isActive());
        supplier.setNotes(cleanOptional(req.getNotes()));
        supplierRepository.save(supplier);
    }

    @Transactional
    public void deleteSupplier(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado."));
        List<Product> assigned = productRepository.findBySupplier_IdOrderByNameAsc(id);
        for (Product p : assigned) {
            p.setSupplier(null);
        }
        productRepository.saveAll(assigned);
        supplierRepository.delete(supplier);
    }

    @Transactional
    public int assignProductsToSupplier(Long supplierId, List<Long> productIds) {
        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado."));

        Set<Long> targetIds = productIds == null ? Set.of() : new HashSet<>(productIds);
        List<Product> toSave = new ArrayList<>();

        for (Product currentlyAssigned : productRepository.findBySupplier_IdOrderByNameAsc(supplierId)) {
            if (!targetIds.contains(currentlyAssigned.getId())) {
                currentlyAssigned.setSupplier(null);
                toSave.add(currentlyAssigned);
            }
        }

        if (!targetIds.isEmpty()) {
            for (Product selected : productRepository.findAllById(targetIds)) {
                if (selected.getSupplier() == null || !supplierId.equals(selected.getSupplier().getId())) {
                    selected.setSupplier(supplier);
                    toSave.add(selected);
                }
            }
        }

        productRepository.saveAll(toSave);
        return targetIds.size();
    }

    private AdminSupplierDto toEmptyDto(Supplier s) {
        return new AdminSupplierDto(
                s.getId(), s.getName(), s.getNit(), s.getContactName(), s.getPhone(),
                s.getEmail(), s.getCity(), s.getAddress(), s.getCategoryFocus(),
                s.getDeliveryDays(), s.isActive(), s.getNotes(),
                0, List.of(), 0L, BigDecimal.ZERO, 0
        );
    }

    private String cleanOptional(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
