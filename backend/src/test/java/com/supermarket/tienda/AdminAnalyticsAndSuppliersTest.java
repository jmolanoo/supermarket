package com.supermarket.tienda;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.supermarket.tienda.models.Product;
import com.supermarket.tienda.models.ProductVariant;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.repositories.ProductRepository;
import com.supermarket.tienda.repositories.ProductVariantRepository;
import com.supermarket.tienda.repositories.UserRepository;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import java.math.BigDecimal;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminAnalyticsAndSuppliersTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ProductVariantRepository productVariantRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void dashboardReturnsSalesChartsTopProductsAndSuppliersMetrics() throws Exception {
        String dashJson = mockMvc.perform(get("/api/v1/admin/dashboard")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenue").isNumber())
                .andExpect(jsonPath("$.averageTicket").isNumber())
                .andExpect(jsonPath("$.totalUnitsSold").value(Matchers.greaterThan(50)))
                .andExpect(jsonPath("$.totalSuppliers").value(Matchers.greaterThanOrEqualTo(10)))
                .andExpect(jsonPath("$.activeOffersCount").value(Matchers.greaterThanOrEqualTo(80)))
                .andExpect(jsonPath("$.salesTimeline.length()").value(30))
                .andExpect(jsonPath("$.salesByCategory.length()").value(7))
                .andExpect(jsonPath("$.salesByPaymentMethod.length()").value(Matchers.greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.topSellingProducts.length()").value(Matchers.greaterThanOrEqualTo(5)))
                .andExpect(jsonPath("$.recentOrders.length()").value(6))
                .andReturn().getResponse().getContentAsString();

        JsonNode dashNode = objectMapper.readTree(dashJson);
        assertThat(dashNode.get("totalRevenue").decimalValue()).isGreaterThan(BigDecimal.ZERO);
        assertThat(dashNode.get("averageTicket").decimalValue()).isGreaterThan(BigDecimal.ZERO);
        JsonNode paymentMethods = dashNode.get("salesByPaymentMethod");
        assertThat(paymentMethods.size()).isEqualTo(2);
        for (JsonNode pm : paymentMethods) {
            assertThat(pm.get("method").asText()).isIn("Wompi", "Efectivo");
        }

        mockMvc.perform(get("/api/v1/admin/users")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(Matchers.greaterThanOrEqualTo(9)))
                .andExpect(jsonPath("$[0].totalOrders").isNumber())
                .andExpect(jsonPath("$[0].totalSpent").isNumber());
    }

    @Test
    void supplierCrudAssignmentAndRoleGuardWorkEndToEnd() throws Exception {
        mockMvc.perform(get("/api/v1/admin/suppliers")
                        .with(user("pepe@mail.com").roles("CLIENT")))
                .andExpect(status().isForbidden());

        String createResp = mockMvc.perform(post("/api/v1/admin/suppliers")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Logística Prueba Huila S.A.S.",
                                  "nit": "901.999.111-2",
                                  "contactName": "Laura Test",
                                  "phone": "+57 300 111 2233",
                                  "email": "contacto@logisticaprueba.co",
                                  "city": "Neiva",
                                  "address": "Calle 1 #2-3",
                                  "categoryFocus": "Bebidas",
                                  "deliveryDays": 2,
                                  "active": true,
                                  "notes": "Proveedor de prueba"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.supplier.id").isNumber())
                .andReturn().getResponse().getContentAsString();

        Long supplierId = objectMapper.readTree(createResp).get("supplier").get("id").asLong();
        Product firstProduct = productRepository.findAllByOrderByNameAsc().get(0);

        mockMvc.perform(put("/api/v1/admin/suppliers/" + supplierId + "/products")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productIds\": [" + firstProduct.getId() + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignedCount").value(1));

        Product reloaded = productRepository.findDetailedById(firstProduct.getId()).orElseThrow();
        assertThat(reloaded.getSupplier()).isNotNull();
        assertThat(reloaded.getSupplier().getId()).isEqualTo(supplierId);

        mockMvc.perform(delete("/api/v1/admin/suppliers/" + supplierId)
                        .with(user("admin@mail.com").roles("ADMINISTRATOR"))
                        .with(csrf()))
                .andExpect(status().isOk());

        Product unassigned = productRepository.findDetailedById(firstProduct.getId()).orElseThrow();
        assertThat(unassigned.getSupplier()).isNull();
    }

    @Test
    void adminCanApplyAndClearVariantOfferByPercent() throws Exception {
        ProductVariant variant = productVariantRepository.findByProduct_NameAndSize("Gaseosa Pepsi", "355ml").orElseThrow();

        mockMvc.perform(patch("/api/v1/admin/inventory/variants/" + variant.getId() + "/offer")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"discountPercent\": 20}"))
                .andExpect(status().isOk());

        ProductVariant discounted = productVariantRepository.findById(variant.getId()).orElseThrow();
        assertThat(discounted.getOfferPrice()).isNotNull();
        assertThat(discounted.getOfferPrice()).isLessThan(discounted.getPrice());

        mockMvc.perform(patch("/api/v1/admin/inventory/variants/" + variant.getId() + "/offer")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk());

        ProductVariant cleared = productVariantRepository.findById(variant.getId()).orElseThrow();
        assertThat(cleared.getOfferPrice()).isNull();
    }

    @Test
    void adminRejectsDuplicateUsernameWhenUpdatingUser() throws Exception {
        User admin = userRepository.findByEmail("admin@mail.com").orElseThrow();
        User pepe = userRepository.findByEmail("pepe@mail.com").orElseThrow();

        mockMvc.perform(put("/api/v1/admin/users/" + pepe.getId())
                        .with(user("admin@mail.com").roles("ADMINISTRATOR"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "%s",
                                  "email": "%s",
                                  "role": "ROLE_CLIENT"
                                }
                                """.formatted(admin.getName(), pepe.getEmail())))
                .andExpect(status().isBadRequest());
    }
}
