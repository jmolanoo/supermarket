package com.supermarket.tienda;

import com.supermarket.tienda.models.CartItem;
import com.supermarket.tienda.models.ProductVariant;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.repositories.CartItemRepository;
import com.supermarket.tienda.repositories.ProductVariantRepository;
import com.supermarket.tienda.repositories.UserRepository;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndCartFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private ProductVariantRepository productVariantRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void protectedRoutesRequireAuthenticationAndAdminRole() throws Exception {
        mockMvc.perform(get("/api/v1/cart"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"variantId\": 1, \"quantity\": 1}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .with(user("pepe@mail.com").roles("CLIENT")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").value(Matchers.greaterThanOrEqualTo(40)));
    }

    @Test
    @WithMockUser(username = "pepe@mail.com", roles = "CLIENT")
    void postWithoutCsrfIsRejected() throws Exception {
        mockMvc.perform(post("/api/v1/cart/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"variantId\": 1, \"quantity\": 1}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void cartPersistenceIdorProtectionAndOversellPrevention() throws Exception {
        User pepe = userRepository.findByEmail("pepe@mail.com").orElseThrow();
        ProductVariant variant = productVariantRepository.findByProduct_NameAndSize("Gaseosa Pepsi", "355ml").orElseThrow();

        mockMvc.perform(post("/api/v1/cart/items")
                        .with(user("pepe@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"variantId\": " + variant.getId() + ", \"quantity\": 1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.productName").value("Gaseosa Pepsi"));

        List<CartItem> pepeItems = cartItemRepository.findByCart_User_IdOrderByCartItemIdAsc(pepe.getId());
        assertThat(pepeItems).isNotEmpty();
        Long pepeItemId = pepeItems.get(pepeItems.size() - 1).getCartItemId();

        mockMvc.perform(patch("/api/v1/cart/items/" + pepeItemId)
                        .with(user("pepe@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\": 3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantity").value(3));

        assertThat(cartItemRepository.findById(pepeItemId).orElseThrow().getQuantity()).isEqualTo(3);

        // IDOR check
        mockMvc.perform(patch("/api/v1/cart/items/" + pepeItemId)
                        .with(user("juan@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\": 1}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/cart/items/remove")
                        .with(user("juan@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedItems\": [" + pepeItemId + "]}"))
                .andExpect(status().isForbidden());

        assertThat(cartItemRepository.findById(pepeItemId)).isPresent();

        // Oversell prevention
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(user("pepe@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"variantId\": " + variant.getId() + ", \"quantity\": 999}"))
                .andExpect(status().isConflict());

        assertThat(productVariantRepository.findById(variant.getId()).orElseThrow().getStock()).isGreaterThanOrEqualTo(0);
    }
}
