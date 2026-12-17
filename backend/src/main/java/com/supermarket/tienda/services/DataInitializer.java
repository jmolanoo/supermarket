package com.supermarket.tienda.services;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.supermarket.tienda.models.*;
import com.supermarket.tienda.repositories.*;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Component
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {

    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OrderRepository orderRepository;
    private final OrderDetailRepository orderDetailRepository;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (supplierRepository.count() == 0) {
            seedSuppliers();
        }
        if (productRepository.count() == 0) {
            seedCatalog();
        }
        if (userRepository.count() == 0) {
            seedUsers();
        }
        if (orderRepository.count() == 0) {
            seedOrders();
        }
    }

    private void seedSuppliers() {
        List<Supplier> suppliers = List.of(
                supplier("Distribuidora Bebidas del Huila S.A.S.", "900.412.881-3", "Carlos Méndez", "+57 315 842 1901", "ventas@bebidashuila.com.co", "Neiva", "Zona Industrial Sur Bodega 4", "Bebidas", 1, "Entregas refrigeradas diarias de gaseosas, aguas y jugos."),
                supplier("Café & Bebidas Andinas S.A.", "890.305.118-9", "Diana Ramírez", "+57 310 654 2280", "pedidos@cafeandino.com.co", "Armenia", "Km 3 Vía Calarcá Parque Logístico", "Bebidas", 2, "Proveedor oficial de café tostado, té helado y bebidas energéticas."),
                supplier("Arroz & Granos Colombia S.A.", "800.194.552-1", "Jorge Cabrera", "+57 318 773 4410", "comercial@granoscolombia.com", "Ibagué", "Parque Agroindustrial Picaleña", "Despensa", 2, "Despacho mayorista de arroz, lentejas, fríjoles y harinas."),
                supplier("Abarrotes y Conservas La Sabana S.A.S.", "901.128.904-6", "Lucía Perdomo", "+57 312 490 8821", "despachos@lasabana.com.co", "Bogotá", "Av. Calle 13 #68-42 Zona Franca", "Despensa", 3, "Aceites vegetales, pastas, enlatados y salsas gourmet."),
                supplier("Hogar Limpio Distribuciones S.A.S.", "900.745.320-4", "Andrés Falla", "+57 314 331 7745", "cuentas@hogarlimpio.co", "Cali", "Acopi Yumbo Carrera 36 #12-50", "Limpieza", 2, "Detergentes, suavizantes, cloro e implementos de aseo institucional."),
                supplier("Snacks & Confitería Surcolombiana Ltda.", "813.009.412-7", "Paula Charry", "+57 317 509 1134", "ordenes@snackssur.com.co", "Neiva", "Carrera 5 #22-118", "Snacks", 1, "Pasabocas horneados, galletas, chocolates y frutos secos."),
                supplier("Droguería Mayorista SaludTotal S.A.", "890.901.773-2", "Dr. Hernán Rojas", "+57 311 820 5590", "institucional@saludtotalrx.com", "Medellín", "Carrera 43A #18-95", "Farmacia", 1, "Medicamentos OTC, primeros auxilios y cuidado personal con registro INVIMA."),
                supplier("Papelería & Suministros Escolares S.A.S.", "900.388.190-5", "Sofía Borrero", "+57 320 441 6702", "clientes@papeleriasuministros.co", "Bogotá", "Carrera 30 #11-45 Centro", "Papelería", 3, "Cuadernos, escritura fina, archivos y útiles escolares."),
                supplier("Frigorífico y Carnes del Sur S.A.", "891.102.664-8", "Mateo Trujillo", "+57 316 908 3312", "logistica@carnesdelsur.com.co", "Neiva", "Km 5 Vía Palermo Planta Fría", "Carnes", 1, "Cadena de frío garantizada para cortes frescos de res, cerdo y pollo."),
                supplier("Pescadería y Charcutería Premium S.A.S.", "901.554.219-0", "Valeria Guzmán", "+57 313 715 9940", "ventas@charcuteriapremium.co", "Bogotá", "Calle 80 Km 1.5 Parque Empresarial", "Carnes", 2, "Salmón, tilapia, embutidos artesanales y cortes madurados.")
        );
        supplierRepository.saveAll(suppliers);
    }

    private Supplier supplier(String name, String nit, String contactName, String phone, String email,
                              String city, String address, String categoryFocus, int deliveryDays, String notes) {
        return Supplier.builder()
                .name(name)
                .nit(nit)
                .contactName(contactName)
                .phone(phone)
                .email(email)
                .city(city)
                .address(address)
                .categoryFocus(categoryFocus)
                .deliveryDays(deliveryDays)
                .active(true)
                .notes(notes)
                .build();
    }

    private void seedCatalog() {
        CatalogSeed seed = loadCatalogSeed();

        Map<String, Category> categoriesByName = new LinkedHashMap<>();
        List<Category> categoriesToSave = seed.categories().stream()
                .map(c -> Category.builder().name(c.name()).icon(c.icon()).build())
                .toList();
        for (Category saved : categoryRepository.saveAll(categoriesToSave)) {
            categoriesByName.put(saved.getName(), saved);
        }

        List<Supplier> allSuppliers = supplierRepository.findAllByOrderByNameAsc();
        Map<String, List<Supplier>> suppliersByFocus = new LinkedHashMap<>();
        for (Supplier s : allSuppliers) {
            if (s.getCategoryFocus() != null) {
                suppliersByFocus.computeIfAbsent(s.getCategoryFocus(), k -> new ArrayList<>()).add(s);
            }
        }

        List<Product> productsToSave = new ArrayList<>(seed.products().size());
        Map<String, Integer> categorySeq = new HashMap<>();
        for (ProductSeed prodSeed : seed.products()) {
            Category category = categoriesByName.get(prodSeed.category());
            if (category == null) {
                throw new IllegalStateException("Categoría desconocida en seed: " + prodSeed.category());
            }
            Supplier assignedSupplier = null;
            List<Supplier> catSuppliers = suppliersByFocus.get(category.getName());
            if (catSuppliers != null && !catSuppliers.isEmpty()) {
                int idx = categorySeq.merge(category.getName(), 1, Integer::sum) - 1;
                assignedSupplier = catSuppliers.get(idx % catSuppliers.size());
            }
            productsToSave.add(Product.builder()
                    .name(prodSeed.name())
                    .image(prodSeed.image())
                    .category(category)
                    .supplier(assignedSupplier)
                    .price(BigDecimal.valueOf(prodSeed.price()))
                    .build());
        }
        List<Product> savedProducts = productRepository.saveAll(productsToSave);

        List<ProductVariant> variantsToSave = new ArrayList<>();
        for (int i = 0; i < savedProducts.size(); i++) {
            Product product = savedProducts.get(i);
            List<VariantSeed> vSeeds = seed.products().get(i).variants();
            for (int j = 0; j < vSeeds.size(); j++) {
                VariantSeed v = vSeeds.get(j);
                int stock = v.stock();
                // Create realistic low-stock and out-of-stock alerts on non-core products (indices >= 75)
                if (j == 0 && i >= 75 && i < 85) {
                    stock = 3 + (i % 6);
                } else if (j == 0 && i >= 85 && i < 88) {
                    stock = 0;
                }
                variantsToSave.add(variant(product, v.size(), v.price(), stock, v.offerPrice()));
            }
        }
        productVariantRepository.saveAll(variantsToSave);
    }

    private CatalogSeed loadCatalogSeed() {
        ClassPathResource resource = new ClassPathResource("seed/catalog-seed.json");
        try (InputStream is = resource.getInputStream()) {
            return objectMapper.readValue(is, CatalogSeed.class);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo cargar seed/catalog-seed.json", e);
        }
    }

    private record CatalogSeed(List<CategorySeed> categories, List<ProductSeed> products) {}
    private record CategorySeed(String name, String icon) {}
    private record ProductSeed(String name, String category, String image, long price, List<VariantSeed> variants) {}
    private record VariantSeed(String size, long price, int stock, Integer offerPrice) {}

    private void seedUsers() {
        saveUser("Admin", "admin@mail.com", "admin123", User.Role.ROLE_ADMINISTRATOR);
        saveUser("pepe", "pepe@mail.com", "pepe123", User.Role.ROLE_CLIENT);
        saveUser("juan", "juan@mail.com", "juan123", User.Role.ROLE_CLIENT);
        saveUser("maria", "maria@mail.com", "maria123", User.Role.ROLE_CLIENT);
        saveUser("carlos", "carlos@mail.com", "carlos123", User.Role.ROLE_CLIENT);
        saveUser("laura", "laura@mail.com", "laura123", User.Role.ROLE_CLIENT);
        saveUser("andres", "andres@mail.com", "andres123", User.Role.ROLE_CLIENT);
        saveUser("sofia", "sofia@mail.com", "sofia123", User.Role.ROLE_CLIENT);
        saveUser("diego", "diego@mail.com", "diego123", User.Role.ROLE_CLIENT);
    }

    private void seedOrders() {
        User pepe = userRepository.findByEmail("pepe@mail.com").orElseThrow();
        User juan = userRepository.findByEmail("juan@mail.com").orElseThrow();
        User maria = userRepository.findByEmail("maria@mail.com").orElseThrow();

        ProductVariant coca400 = productVariantRepository.findByProduct_NameAndSize("Gaseosa Coca-Cola", "400ml").orElseThrow();
        ProductVariant coca3L = productVariantRepository.findByProduct_NameAndSize("Gaseosa Coca-Cola", "3L").orElseThrow();
        ProductVariant pepsi355 = productVariantRepository.findByProduct_NameAndSize("Gaseosa Pepsi", "355ml").orElseThrow();
        ProductVariant agua600 = productVariantRepository.findByProduct_NameAndSize("Agua Cristal", "600ml").orElseThrow();
        ProductVariant doritos150 = productVariantRepository.findByProduct_NameAndSize("Doritos Nacho", "150g").orElseThrow();
        ProductVariant ariel2kg = productVariantRepository.findByProduct_NameAndSize("Detergente Ariel", "2kg").orElseThrow();

        Order order1 = orderRepository.save(Order.builder()
                .user(pepe)
                .date(LocalDateTime.now().minusDays(5))
                .status(Order.OrderStatus.DONE)
                .address("Calle 123 #45-67, Bogotá")
                .paymentMethod("Wompi")
                .total(BigDecimal.valueOf(7000))
                .build());
        orderDetailRepository.saveAll(List.of(
                detail(order1, coca400, 1, 2500),
                detail(order1, doritos150, 1, 4500)
        ));

        Order order2 = orderRepository.save(Order.builder()
                .user(juan)
                .date(LocalDateTime.now().minusDays(3))
                .status(Order.OrderStatus.PENDING)
                .address("Carrera 45 #10-50, Medellín")
                .paymentMethod("Efectivo")
                .total(BigDecimal.valueOf(9200))
                .build());
        orderDetailRepository.saveAll(List.of(
                detail(order2, agua600, 2, 1800),
                detail(order2, pepsi355, 2, 2800)
        ));

        Order order3 = orderRepository.save(Order.builder()
                .user(maria)
                .date(LocalDateTime.now().minusDays(2))
                .status(Order.OrderStatus.DONE)
                .address("Av. 30 de Agosto #22, Pereira")
                .paymentMethod("Wompi")
                .total(BigDecimal.valueOf(20000))
                .build());
        orderDetailRepository.save(detail(order3, ariel2kg, 1, 20000));

        Order order4 = orderRepository.save(Order.builder()
                .user(pepe)
                .date(LocalDateTime.now().minusDays(1))
                .status(Order.OrderStatus.PENDING)
                .address("Calle 123 #45-67, Bogotá")
                .paymentMethod("Wompi")
                .total(BigDecimal.valueOf(8000))
                .build());
        orderDetailRepository.save(detail(order4, coca3L, 1, 8000));

        Order order5 = orderRepository.save(Order.builder()
                .user(juan)
                .date(LocalDateTime.now().minusDays(7))
                .status(Order.OrderStatus.DONE)
                .address("Carrera 45 #10-50, Medellín")
                .paymentMethod("Efectivo")
                .total(BigDecimal.valueOf(3600))
                .build());
        orderDetailRepository.save(detail(order5, agua600, 2, 1800));

        Order order6 = orderRepository.save(Order.builder()
                .user(maria)
                .date(LocalDateTime.now())
                .status(Order.OrderStatus.PENDING)
                .address("Av. 30 de Agosto #22, Pereira")
                .paymentMethod("Efectivo")
                .total(BigDecimal.valueOf(6300))
                .build());
        orderDetailRepository.saveAll(List.of(
                detail(order6, doritos150, 1, 4500),
                detail(order6, agua600, 1, 1800)
        ));

        seedHistoricalSalesOrders();
    }

    private void seedHistoricalSalesOrders() {
        List<User> clients = userRepository.findAllByOrderByNameAsc().stream()
                .filter(u -> u.getRole() == User.Role.ROLE_CLIENT)
                .toList();
        if (clients.isEmpty()) {
            return;
        }

        // One representative active variant per distinct product, grouped by category name
        List<ProductVariant> allVariants = productVariantRepository.findByActiveTrueOrderByProduct_NameAscSizeAsc();
        Map<String, List<ProductVariant>> variantsByCategory = new LinkedHashMap<>();
        Map<Long, ProductVariant> uniqueProductVariant = new LinkedHashMap<>();
        for (ProductVariant v : allVariants) {
            uniqueProductVariant.putIfAbsent(v.getProduct().getId(), v);
        }
        for (ProductVariant v : uniqueProductVariant.values()) {
            String catName = v.getProduct().getCategory().getName();
            variantsByCategory.computeIfAbsent(catName, k -> new ArrayList<>()).add(v);
        }

        List<String> catNames = new ArrayList<>(variantsByCategory.keySet());
        if (catNames.isEmpty()) {
            return;
        }

        String[] addresses = {
                "Calle 10 #25-40, Neiva",
                "Carrera 5 #14-80, Neiva",
                "Av. Pastrana Borrero #18-22, Neiva",
                "Calle 123 #45-67, Bogotá",
                "Carrera 45 #10-50, Medellín",
                "Av. 30 de Agosto #22, Pereira"
        };
        String[] paymentMethods = {"Wompi", "Wompi", "Efectivo"};

        List<Order> pendingSaveOrders = new ArrayList<>();
        List<List<OrderDetail>> pendingOrderDetails = new ArrayList<>();

        for (int i = 0; i < 48; i++) {
            User client = clients.get(i % clients.size());
            Order.OrderStatus status = (i % 6 == 0) ? Order.OrderStatus.PENDING : Order.OrderStatus.DONE;
            Order order = Order.builder()
                    .user(client)
                    .date(LocalDateTime.now().minusDays(45L - (i % 44)).minusHours(i % 12))
                    .status(status)
                    .address(addresses[i % addresses.length])
                    .paymentMethod(paymentMethods[i % paymentMethods.length])
                    .total(BigDecimal.ZERO)
                    .build();

            List<OrderDetail> details = new ArrayList<>();
            BigDecimal total = BigDecimal.ZERO;
            Set<Long> usedInOrder = new HashSet<>();

            // Pick 3 items across categories; weight lower indices for natural best-seller curve
            int itemsInOrder = 2 + (i % 3);
            for (int j = 0; j < itemsInOrder; j++) {
                String catName = catNames.get((i + j * 2) % catNames.size());
                List<ProductVariant> pool = variantsByCategory.get(catName);
                if (pool == null || pool.isEmpty()) continue;

                int maxPick = Math.min(pool.size(), 9);
                int idx = (j == 0) ? ((i / 2) % Math.min(4, maxPick)) : ((i + j * 3) % maxPick);
                ProductVariant chosen = pool.get(idx);
                if (!usedInOrder.add(chosen.getId())) continue;

                int qty = (j == 0) ? (2 + (i % 4)) : (1 + (i % 2));
                BigDecimal unitPrice = chosen.getEffectivePrice();
                OrderDetail od = OrderDetail.builder()
                        .order(order)
                        .productVariant(chosen)
                        .amount(qty)
                        .unitPrice(unitPrice)
                        .subtotal(unitPrice.multiply(BigDecimal.valueOf(qty)))
                        .build();
                details.add(od);
                total = total.add(od.getSubtotal());
            }

            if (!details.isEmpty()) {
                order.setTotal(total);
                pendingSaveOrders.add(order);
                pendingOrderDetails.add(details);
            }
        }

        orderRepository.saveAll(pendingSaveOrders);
        List<OrderDetail> flatDetails = pendingOrderDetails.stream().flatMap(List::stream).toList();
        orderDetailRepository.saveAll(flatDetails);
    }

    private ProductVariant variant(Product product, String size, long price, int stock, Integer offerPrice) {
        return ProductVariant.builder()
                .product(product)
                .size(size)
                .price(BigDecimal.valueOf(price))
                .stock(stock)
                .offerPrice(offerPrice != null ? BigDecimal.valueOf(offerPrice) : null)
                .active(true)
                .build();
    }

    private void saveUser(String name, String email, String rawPassword, User.Role role) {
        userRepository.save(User.builder()
                .name(name)
                .email(email)
                .password(passwordEncoder.encode(rawPassword))
                .role(role)
                .verificationAttempts(0)
                .build());
    }

    private OrderDetail detail(Order order, ProductVariant variant, int amount, long unitPrice) {
        BigDecimal price = BigDecimal.valueOf(unitPrice);
        return OrderDetail.builder()
                .order(order)
                .productVariant(variant)
                .amount(amount)
                .unitPrice(price)
                .subtotal(price.multiply(BigDecimal.valueOf(amount)))
                .build();
    }
}
