package com.supermarket.tienda;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.supermarket.tienda.models.CartItem;
import com.supermarket.tienda.models.Order;
import com.supermarket.tienda.models.ProductVariant;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.repositories.*;
import com.supermarket.tienda.services.GoogleIdTokenVerifier;
import com.supermarket.tienda.services.WompiService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.integrations.google.enabled=true",
        "app.integrations.google.client-id=1234567890-testclient.apps.googleusercontent.com",
        "app.integrations.wompi.enabled=true",
        "app.integrations.wompi.environment=SANDBOX",
        "app.integrations.wompi.public-key=pub_test_SupermarketDemo123456",
        "app.integrations.wompi.private-key=prv_test_SupermarketPrivate987654",
        "app.integrations.wompi.integrity-secret=test_integrity_SecretKeyDemo2026",
        "app.integrations.wompi.events-secret=test_events_WebhookSecretDemo2026",
        "app.integrations.wompi.redirect-url=http://localhost:5173/pago/wompi-resultado",
        "app.integrations.wompi.currency=COP"
})
class GoogleAndWompiIntegrationTest {

    private static final String TEST_GOOGLE_CLIENT_ID = "1234567890-testclient.apps.googleusercontent.com";
    private static final String TEST_WOMPI_PUB = "pub_test_SupermarketDemo123456";
    private static final String TEST_WOMPI_INTEGRITY = "test_integrity_SecretKeyDemo2026";
    private static final String TEST_WOMPI_EVENTS = "test_events_WebhookSecretDemo2026";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private GoogleIdTokenVerifier googleIdTokenVerifier;

    @Autowired
    private WompiService wompiService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductVariantRepository productVariantRepository;

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Test
    void adminIntegrationsEndpointsAreRemovedForSecurity() throws Exception {
        mockMvc.perform(get("/api/v1/admin/integrations")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR")))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/v1/admin/integrations")
                        .with(user("admin@mail.com").roles("ADMINISTRATOR"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"googleEnabled\":true}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void googleRs256JwtAuthReadsEnvConfigAndRejectsInvalidTokens() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
        kpg.initialize(2048);
        KeyPair kp = kpg.generateKeyPair();
        RSAPublicKey pubKey = (RSAPublicKey) kp.getPublic();
        PrivateKey privKey = kp.getPrivate();

        googleIdTokenVerifier.setCustomKeyResolver(kid -> "google-kid-1".equals(kid) ? pubKey : null);

        try {
            mockMvc.perform(get("/api/v1/auth/providers"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.googleEnabled").value(true))
                    .andExpect(jsonPath("$.googleClientId").value(TEST_GOOGLE_CLIENT_ID));

            // 1. Valid signed Google RS256 ID token -> creates account and authenticates session
            String validJwt = signGoogleJwt(
                    privKey,
                    "google-kid-1",
                    "https://accounts.google.com",
                    TEST_GOOGLE_CLIENT_ID,
                    "google-sub-9991",
                    "usuario.google@gmail.com",
                    "Usuario Google",
                    true,
                    Instant.now().plusSeconds(600).getEpochSecond()
            );

            mockMvc.perform(post("/api/v1/auth/google")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"credential\": \"" + validJwt + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.authenticated").value(true))
                    .andExpect(jsonPath("$.user.email").value("usuario.google@gmail.com"))
                    .andExpect(jsonPath("$.user.role").value("ROLE_CLIENT"));

            User savedUser = userRepository.findByEmailIgnoreCase("usuario.google@gmail.com").orElseThrow();
            assertThat(savedUser.getGoogleId()).isEqualTo("google-sub-9991");
            assertThat(savedUser.getAuthProvider()).isEqualTo("GOOGLE");

            // 2. Wrong audience -> rejected (401)
            String wrongAudJwt = signGoogleJwt(
                    privKey,
                    "google-kid-1",
                    "https://accounts.google.com",
                    "otro-client-id.apps.googleusercontent.com",
                    "google-sub-9992",
                    "otro@gmail.com",
                    "Otro",
                    true,
                    Instant.now().plusSeconds(600).getEpochSecond()
            );
            mockMvc.perform(post("/api/v1/auth/google")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"credential\": \"" + wrongAudJwt + "\"}"))
                    .andExpect(status().isUnauthorized());

            // 3. Tampered payload -> signature rejected (401)
            String[] parts = validJwt.split("\\.");
            String tamperedPayload = Base64.getUrlEncoder().withoutPadding().encodeToString(
                    parts[1].getBytes(StandardCharsets.UTF_8)
            );
            String tamperedJwt = parts[0] + "." + tamperedPayload + "." + parts[2];
            mockMvc.perform(post("/api/v1/auth/google")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"credential\": \"" + tamperedJwt + "\"}"))
                    .andExpect(status().isUnauthorized());
        } finally {
            googleIdTokenVerifier.setCustomKeyResolver(null);
        }
    }

    @Test
    void wompiEnvConfigCheckoutIntegrityWebhookApproveAndDeclineRestoreStockWorkEndToEnd() throws Exception {
        // 1. Public config exposes only non-sensitive fields
        mockMvc.perform(get("/api/v1/payments/wompi/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.configured").value(true))
                .andExpect(jsonPath("$.environment").value("SANDBOX"))
                .andExpect(jsonPath("$.publicKey").value(TEST_WOMPI_PUB))
                .andExpect(jsonPath("$.currency").value("COP"));

        // 2. Buyer initiates Wompi checkout -> creates PENDING order with exact SHA-256 signature
        User pepe = userRepository.findByEmail("pepe@mail.com").orElseThrow();
        ProductVariant variant = productVariantRepository.findByProduct_NameAndSize("Gaseosa Pepsi", "355ml").orElseThrow();
        int stockBefore = variant.getStock();

        mockMvc.perform(post("/api/v1/cart/items")
                        .with(user("pepe@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"variantId\": " + variant.getId() + ", \"quantity\": 2}"))
                .andExpect(status().isOk());

        List<CartItem> pepeItems = cartItemRepository.findByCart_User_IdOrderByCartItemIdAsc(pepe.getId());
        Long cartItemId = pepeItems.get(pepeItems.size() - 1).getCartItemId();

        String initJson = mockMvc.perform(post("/api/v1/payments/wompi/checkout")
                        .with(user("pepe@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedItems\": [" + cartItemId + "], \"address\": \"Calle 10 #5-20, Neiva\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publicKey").value(TEST_WOMPI_PUB))
                .andExpect(jsonPath("$.currency").value("COP"))
                .andReturn().getResponse().getContentAsString();

        JsonNode initNode = objectMapper.readTree(initJson);
        Long orderId = initNode.get("orderId").asLong();
        String ref = initNode.get("reference").asText();
        long amountInCents = initNode.get("amountInCents").asLong();
        String integritySignature = initNode.get("integritySignature").asText();

        String expectedIntegrity = wompiService.generateIntegritySignature(ref, amountInCents, "COP", TEST_WOMPI_INTEGRITY);
        assertThat(integritySignature).isEqualTo(expectedIntegrity);
        assertThat(productVariantRepository.findById(variant.getId()).orElseThrow().getStock()).isEqualTo(stockBefore - 2);

        // 3. Webhook with invalid checksum rejected (401)
        String approvedWebhookBody = """
                {
                  "event": "transaction.updated",
                  "data": {
                    "transaction": {
                      "id": "tx-wompi-approved-101",
                      "reference": "%s",
                      "status": "APPROVED",
                      "payment_method_type": "CARD",
                      "amount_in_cents": %d
                    }
                  },
                  "signature": {
                    "properties": ["transaction.id", "transaction.status", "transaction.amount_in_cents"]
                  },
                  "timestamp": 1733950000
                }
                """.formatted(ref, amountInCents);

        mockMvc.perform(post("/api/v1/payments/wompi/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Event-Checksum", "0000badchecksum")
                        .content(approvedWebhookBody))
                .andExpect(status().isUnauthorized());

        // 4. Webhook with official SHA-256 checksum marks order DONE & APPROVED
        String validChecksum = wompiService.computeWebhookChecksum(objectMapper.readTree(approvedWebhookBody), TEST_WOMPI_EVENTS);
        mockMvc.perform(post("/api/v1/payments/wompi/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Event-Checksum", validChecksum)
                        .content(approvedWebhookBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("DONE"))
                .andExpect(jsonPath("$.paymentStatus").value("APPROVED"));

        Order completedOrder = orderRepository.findById(orderId).orElseThrow();
        assertThat(completedOrder.getStatus()).isEqualTo(Order.OrderStatus.DONE);
        assertThat(completedOrder.getPaymentStatus()).isEqualTo("APPROVED");

        // 5. Second order DECLINED webhook automatically restores stock
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(user("pepe@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"variantId\": " + variant.getId() + ", \"quantity\": 3}"))
                .andExpect(status().isOk());

        List<CartItem> items2 = cartItemRepository.findByCart_User_IdOrderByCartItemIdAsc(pepe.getId());
        Long cartItem2 = items2.get(items2.size() - 1).getCartItemId();

        String initJson2 = mockMvc.perform(post("/api/v1/payments/wompi/checkout")
                        .with(user("pepe@mail.com").roles("CLIENT"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedItems\": [" + cartItem2 + "], \"address\": \"Carrera 7 #12-30, Neiva\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        JsonNode init2 = objectMapper.readTree(initJson2);
        String ref2 = init2.get("reference").asText();
        long amount2 = init2.get("amountInCents").asLong();
        assertThat(productVariantRepository.findById(variant.getId()).orElseThrow().getStock()).isEqualTo(stockBefore - 5);

        String declinedBody = """
                {
                  "event": "transaction.updated",
                  "data": {
                    "transaction": {
                      "id": "tx-wompi-declined-202",
                      "reference": "%s",
                      "status": "DECLINED",
                      "payment_method_type": "NEQUI",
                      "amount_in_cents": %d
                    }
                  },
                  "signature": {
                    "properties": ["transaction.id", "transaction.status", "transaction.amount_in_cents"]
                  },
                  "timestamp": 1733950500
                }
                """.formatted(ref2, amount2);
        String declinedChecksum = wompiService.computeWebhookChecksum(objectMapper.readTree(declinedBody), TEST_WOMPI_EVENTS);

        mockMvc.perform(post("/api/v1/payments/wompi/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Event-Checksum", declinedChecksum)
                        .content(declinedBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("DECLINED"))
                .andExpect(jsonPath("$.orderStatus").value("PENDING"));

        // 3 units restored back to (stockBefore - 2)
        assertThat(productVariantRepository.findById(variant.getId()).orElseThrow().getStock()).isEqualTo(stockBefore - 2);
    }

    private String signGoogleJwt(
            PrivateKey privKey,
            String kid,
            String iss,
            String aud,
            String sub,
            String email,
            String name,
            boolean emailVerified,
            long expEpoch) throws Exception {
        Base64.Encoder b64 = Base64.getUrlEncoder().withoutPadding();
        String headerJson = "{\"alg\":\"RS256\",\"kid\":\"" + kid + "\",\"typ\":\"JWT\"}";
        String payloadJson = """
                {
                  "iss": "%s",
                  "aud": "%s",
                  "sub": "%s",
                  "email": "%s",
                  "email_verified": %s,
                  "name": "%s",
                  "exp": %d
                }
                """.formatted(iss, aud, sub, email, emailVerified, name, expEpoch);

        String signingInput = b64.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8))
                + "."
                + b64.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        Signature sig = Signature.getInstance("SHA256withRSA");
        sig.initSign(privKey);
        sig.update(signingInput.getBytes(StandardCharsets.UTF_8));
        String signature = b64.encodeToString(sig.sign());
        return signingInput + "." + signature;
    }
}
