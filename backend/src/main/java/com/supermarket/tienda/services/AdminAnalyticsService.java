package com.supermarket.tienda.services;

import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.models.*;
import com.supermarket.tienda.repositories.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminAnalyticsService {

    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("dd/MM");

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final SupplierRepository supplierRepository;
    private final ProductService productService;

    public AdminDashboardResponse buildDashboardResponse() {
        List<Order> allOrders = orderRepository.findAllByOrderByDateDesc();

        long pendingOrders = 0;
        long doneOrders = 0;
        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal pendingRevenue = BigDecimal.ZERO;
        long totalUnitsSold = 0;

        LocalDate today = LocalDate.now();
        LocalDate startDay = today.minusDays(29);
        Map<LocalDate, long[]> dayOrderCounts = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> dayRevenue = new LinkedHashMap<>();
        for (int i = 0; i < 30; i++) {
            LocalDate d = startDay.plusDays(i);
            dayOrderCounts.put(d, new long[]{0L});
            dayRevenue.put(d, BigDecimal.ZERO);
        }

        Map<String, long[]> categoryUnits = new LinkedHashMap<>();
        Map<String, BigDecimal> categoryRevenue = new LinkedHashMap<>();
        Map<String, long[]> paymentCounts = new LinkedHashMap<>();
        Map<String, BigDecimal> paymentRevenue = new LinkedHashMap<>();
        Map<Long, ProductSalesAgg> productSales = new HashMap<>();

        for (Order order : allOrders) {
            boolean isDone = order.getStatus() == Order.OrderStatus.DONE;
            if (isDone) {
                doneOrders++;
                totalRevenue = totalRevenue.add(order.getTotal());

                LocalDate d = order.getDate().toLocalDate();
                if (dayOrderCounts.containsKey(d)) {
                    dayOrderCounts.get(d)[0]++;
                    dayRevenue.put(d, dayRevenue.get(d).add(order.getTotal()));
                }

                String pm = normalizePaymentBucket(order.getPaymentMethod());
                paymentCounts.computeIfAbsent(pm, k -> new long[]{0L})[0]++;
                paymentRevenue.merge(pm, order.getTotal(), BigDecimal::add);

                for (OrderDetail detail : order.getOrderDetails()) {
                    ProductVariant variant = detail.getProductVariant();
                    Product product = variant.getProduct();
                    String catName = product.getCategory().getName();

                    totalUnitsSold += detail.getAmount();
                    categoryUnits.computeIfAbsent(catName, k -> new long[]{0L})[0] += detail.getAmount();
                    categoryRevenue.merge(catName, detail.getSubtotal(), BigDecimal::add);

                    ProductSalesAgg agg = productSales.computeIfAbsent(product.getId(), k -> new ProductSalesAgg(product));
                    agg.unitsSold += detail.getAmount();
                    agg.revenue = agg.revenue.add(detail.getSubtotal());
                }
            } else {
                pendingOrders++;
                pendingRevenue = pendingRevenue.add(order.getTotal());
            }
        }

        BigDecimal averageTicket = doneOrders > 0
                ? totalRevenue.divide(BigDecimal.valueOf(doneOrders), 0, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<SalesPointDto> timeline = dayOrderCounts.keySet().stream()
                .map(d -> new SalesPointDto(d.format(DAY_FMT), dayOrderCounts.get(d)[0], dayRevenue.get(d)))
                .toList();

        final BigDecimal revDenominator = totalRevenue.compareTo(BigDecimal.ZERO) > 0 ? totalRevenue : BigDecimal.ONE;

        List<CategorySalesDto> byCategory = categoryRevenue.entrySet().stream()
                .map(e -> {
                    String cat = e.getKey();
                    BigDecimal rev = e.getValue();
                    long units = categoryUnits.getOrDefault(cat, new long[]{0L})[0];
                    double share = rev.multiply(BigDecimal.valueOf(100))
                            .divide(revDenominator, 1, RoundingMode.HALF_UP)
                            .doubleValue();
                    return new CategorySalesDto(cat, units, rev, share);
                })
                .sorted(Comparator.comparing(CategorySalesDto::revenue).reversed())
                .toList();

        List<PaymentMethodSalesDto> byPayment = paymentRevenue.entrySet().stream()
                .map(e -> {
                    String method = e.getKey();
                    BigDecimal rev = e.getValue();
                    long cnt = paymentCounts.getOrDefault(method, new long[]{0L})[0];
                    double share = rev.multiply(BigDecimal.valueOf(100))
                            .divide(revDenominator, 1, RoundingMode.HALF_UP)
                            .doubleValue();
                    return new PaymentMethodSalesDto(method, cnt, rev, share);
                })
                .sorted(Comparator.comparing(PaymentMethodSalesDto::revenue).reversed())
                .toList();

        // Stock + offer lookup per product
        Map<Long, Integer> stockByProduct = new HashMap<>();
        Set<Long> offerProductIds = new HashSet<>();
        for (ProductVariant v : productVariantRepository.findByActiveTrueOrderByProduct_NameAscSizeAsc()) {
            Long pid = v.getProduct().getId();
            stockByProduct.merge(pid, v.getStock(), Integer::sum);
            if (v.getOfferPrice() != null) {
                offerProductIds.add(pid);
            }
        }

        List<TopSellingProductDto> topSelling = productSales.values().stream()
                .sorted(Comparator.comparingLong((ProductSalesAgg a) -> a.unitsSold).reversed()
                        .thenComparing(a -> a.revenue, Comparator.reverseOrder()))
                .limit(10)
                .map(agg -> new TopSellingProductDto(
                        agg.product.getId(),
                        agg.product.getName(),
                        agg.product.getImage(),
                        agg.product.getCategory().getName(),
                        agg.product.getSupplier() != null ? agg.product.getSupplier().getName() : "Sin proveedor",
                        agg.unitsSold,
                        agg.revenue,
                        stockByProduct.getOrDefault(agg.product.getId(), 0),
                        offerProductIds.contains(agg.product.getId())
                ))
                .toList();

        List<RecentOrderSummaryDto> recentOrders = allOrders.stream()
                .limit(6)
                .map(o -> new RecentOrderSummaryDto(
                        o.getId(),
                        o.getUser().getName(),
                        o.getDate(),
                        o.getStatus().name(),
                        normalizePaymentBucket(o.getPaymentMethod()),
                        o.getTotal(),
                        o.getOrderDetails().size()
                ))
                .toList();

        return new AdminDashboardResponse(
                userRepository.count(),
                pendingOrders,
                doneOrders,
                allOrders.size(),
                totalRevenue,
                pendingRevenue,
                averageTicket,
                totalUnitsSold,
                productRepository.count(),
                productVariantRepository.countByActiveTrueAndOfferPriceIsNotNull(),
                productVariantRepository.countByActiveTrueAndStockEquals(0),
                supplierRepository.countByActiveTrue(),
                timeline,
                byCategory,
                byPayment,
                topSelling,
                recentOrders,
                productService.getLowStockVariantDtos()
        );
    }

    public List<AdminUserDto> getEnrichedUsers() {
        List<User> users = userRepository.findAllByOrderByNameAsc();
        Map<Long, UserOrderAgg> aggByUser = new HashMap<>();
        for (Order order : orderRepository.findAllByOrderByDateDesc()) {
            Long uid = order.getUser().getId();
            UserOrderAgg agg = aggByUser.computeIfAbsent(uid, k -> new UserOrderAgg());
            agg.totalOrders++;
            if (order.getStatus() == Order.OrderStatus.DONE) {
                agg.completedOrders++;
                agg.totalSpent = agg.totalSpent.add(order.getTotal());
            }
            if (agg.lastOrderDate == null || order.getDate().isAfter(agg.lastOrderDate)) {
                agg.lastOrderDate = order.getDate();
            }
        }

        return users.stream().map(u -> {
            UserOrderAgg agg = aggByUser.getOrDefault(u.getId(), new UserOrderAgg());
            return new AdminUserDto(
                    u.getId(),
                    u.getName(),
                    u.getEmail(),
                    u.getRole().name(),
                    agg.totalOrders,
                    agg.completedOrders,
                    agg.totalSpent,
                    agg.lastOrderDate
            );
        }).toList();
    }

    private String normalizePaymentBucket(String rawMethod) {
        if (rawMethod != null && rawMethod.toLowerCase(Locale.ROOT).contains("efectivo")) {
            return "Efectivo";
        }
        return "Wompi";
    }

    private static final class ProductSalesAgg {
        final Product product;
        long unitsSold = 0;
        BigDecimal revenue = BigDecimal.ZERO;

        ProductSalesAgg(Product product) {
            this.product = product;
        }
    }

    private static final class UserOrderAgg {
        long totalOrders = 0;
        long completedOrders = 0;
        BigDecimal totalSpent = BigDecimal.ZERO;
        LocalDateTime lastOrderDate = null;
    }
}
