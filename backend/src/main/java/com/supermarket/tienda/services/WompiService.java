package com.supermarket.tienda.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.exceptions.BusinessRuleException;
import com.supermarket.tienda.exceptions.InvalidSignatureException;
import com.supermarket.tienda.exceptions.ResourceNotFoundException;
import com.supermarket.tienda.exceptions.UnauthorizedCartAccessException;
import com.supermarket.tienda.models.Order;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.repositories.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Locale;

/**
 * Official Wompi Colombia payment gateway service:
 * - Integrity SHA-256 signature generation (reference + amountInCents + currency + integritySecret)
 * - Webhook event SHA-256 checksum verification (X-Event-Checksum / signature.checksum)
 * - Transaction reconciliation via Wompi REST API
 */
@Service
@RequiredArgsConstructor
public class WompiService {

    private static final String SANDBOX_API_BASE = "https://sandbox.wompi.co/v1";
    private static final String PRODUCTION_API_BASE = "https://production.wompi.co/v1";
    private static final String CHECKOUT_BASE_URL = "https://checkout.wompi.co/p/";

    private final IntegrationSettingsService settingsService;
    private final CartService cartService;
    private final OrderRepository orderRepository;
    private final ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    @Transactional
    public WompiCheckoutInitResponse initiateCheckout(User user, WompiCheckoutRequest req) {
        if (!settingsService.isWompiEnabled()) {
            throw new BusinessRuleException("El pago con Wompi no está disponible en este momento.");
        }

        Order order = cartService.createWompiPendingOrder(user.getId(), req.selectedItems(), req.address());
        long amountInCents = order.getTotal().multiply(BigDecimal.valueOf(100)).longValueExact();
        String currency = settingsService.getWompiCurrency();
        String redirectUrl = settingsService.getWompiRedirectUrl();
        String publicKey = settingsService.getWompiPublicKey();
        String environment = settingsService.getWompiEnvironment();

        String signature = generateIntegritySignature(
                order.getPaymentReference(),
                amountInCents,
                currency,
                settingsService.getWompiIntegritySecret()
        );

        String checkoutUrl = CHECKOUT_BASE_URL
                + "?public-key=" + urlEncode(publicKey)
                + "&currency=" + urlEncode(currency)
                + "&amount-in-cents=" + amountInCents
                + "&reference=" + urlEncode(order.getPaymentReference())
                + "&signature%3Aintegrity=" + urlEncode(signature)
                + "&redirect-url=" + urlEncode(redirectUrl);

        return new WompiCheckoutInitResponse(
                order.getId(),
                order.getPaymentReference(),
                amountInCents,
                currency,
                publicKey,
                signature,
                redirectUrl,
                checkoutUrl,
                environment,
                user.getEmail(),
                user.getName()
        );
    }

    @Transactional
    public WompiTransactionStatusResponse handleWebhookEvent(String rawBody, String headerChecksum) {
        String eventsSecret = settingsService.getWompiEventsSecret();
        if (isBlank(eventsSecret)) {
            throw new InvalidSignatureException("Webhook de Wompi no habilitado en el servidor.");
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawBody);
        } catch (Exception ex) {
            throw new BusinessRuleException("Payload de webhook Wompi inválido.");
        }

        if (!verifyWebhookChecksum(root, headerChecksum, eventsSecret)) {
            throw new InvalidSignatureException("Firma X-Event-Checksum de Wompi inválida.");
        }

        JsonNode tx = root.path("data").path("transaction");
        String txId = tx.path("id").asText("");
        String reference = tx.path("reference").asText("");
        String status = tx.path("status").asText("");
        String pmType = tx.path("payment_method_type").asText("");

        if (reference.isBlank()) {
            throw new BusinessRuleException("Referencia de transacción faltante en el webhook.");
        }

        Order order = orderRepository.findByPaymentReference(reference)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado para referencia " + reference + "."));

        applyTransactionStatus(order, txId, status, pmType);
        return toStatusResponse(order);
    }

    @Transactional
    public WompiTransactionStatusResponse queryAndReconcileTransaction(String transactionId, Long requestingUserId, boolean isAdmin) {
        if (isBlank(transactionId)) {
            throw new BusinessRuleException("El identificador de transacción Wompi es obligatorio.");
        }
        String baseUrl = "PRODUCTION".equalsIgnoreCase(settingsService.getWompiEnvironment()) ? PRODUCTION_API_BASE : SANDBOX_API_BASE;
        String privateKey = settingsService.getWompiPrivateKey();

        try {
            HttpRequest.Builder reqBuilder = HttpRequest.newBuilder(URI.create(baseUrl + "/transactions/" + urlEncode(transactionId.trim())))
                    .timeout(Duration.ofSeconds(10))
                    .header("Accept", "application/json")
                    .GET();
            if (!isBlank(privateKey)) {
                reqBuilder.header("Authorization", "Bearer " + privateKey);
            }

            HttpResponse<String> resp = httpClient.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                throw new BusinessRuleException("Wompi devolvió estado HTTP " + resp.statusCode() + " al consultar la transacción.");
            }

            JsonNode tx = objectMapper.readTree(resp.body()).path("data");
            String reference = tx.path("reference").asText("");
            String status = tx.path("status").asText("");
            String pmType = tx.path("payment_method_type").asText("");

            Order order = orderRepository.findByPaymentReference(reference)
                    .orElseThrow(() -> new ResourceNotFoundException("No se encontró un pedido asociado a la referencia " + reference + "."));

            if (!isAdmin && !order.getUser().getId().equals(requestingUserId)) {
                throw new UnauthorizedCartAccessException("No tienes permiso para consultar este pago.");
            }

            applyTransactionStatus(order, transactionId.trim(), status, pmType);
            return toStatusResponse(order);
        } catch (BusinessRuleException | ResourceNotFoundException | UnauthorizedCartAccessException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessRuleException("No se pudo consultar la transacción en Wompi: " + ex.getMessage());
        }
    }

    public String generateIntegritySignature(String reference, long amountInCents, String currency, String integritySecret) {
        String raw = reference + amountInCents + currency + integritySecret;
        return sha256Hex(raw);
    }

    public String computeWebhookChecksum(JsonNode root, String eventsSecret) {
        StringBuilder sb = new StringBuilder();
        JsonNode data = root.path("data");
        JsonNode props = root.path("signature").path("properties");
        for (JsonNode prop : props) {
            String path = prop.asText("");
            JsonNode cur = data;
            for (String segment : path.split("\\.")) {
                cur = cur.path(segment);
            }
            if (!cur.isMissingNode() && !cur.isNull()) {
                sb.append(cur.asText(""));
            }
        }
        sb.append(root.path("timestamp").asText(""));
        sb.append(eventsSecret);
        return sha256Hex(sb.toString());
    }

    public boolean verifyWebhookChecksum(JsonNode root, String headerChecksum, String eventsSecret) {
        String provided = !isBlank(headerChecksum)
                ? headerChecksum.trim().toLowerCase(Locale.ROOT)
                : root.path("signature").path("checksum").asText("").trim().toLowerCase(Locale.ROOT);
        if (provided.isBlank()) {
            return false;
        }
        String computed = computeWebhookChecksum(root, eventsSecret).toLowerCase(Locale.ROOT);
        return MessageDigest.isEqual(
                computed.getBytes(StandardCharsets.UTF_8),
                provided.getBytes(StandardCharsets.UTF_8)
        );
    }

    private void applyTransactionStatus(Order order, String txId, String rawStatus, String pmType) {
        String normalizedStatus = rawStatus == null ? "PENDING" : rawStatus.trim().toUpperCase(Locale.ROOT);
        String prevPaymentStatus = order.getPaymentStatus();

        if (!isBlank(txId)) {
            order.setGatewayTransactionId(txId);
        }
        order.setPaymentStatus(normalizedStatus);
        if (!isBlank(pmType)) {
            order.setPaymentMethod("Wompi (" + pmType.trim() + ")");
        }

        if ("APPROVED".equals(normalizedStatus)) {
            order.setStatus(Order.OrderStatus.DONE);
            if (order.getPaidAt() == null) {
                order.setPaidAt(LocalDateTime.now());
            }
        } else if (("DECLINED".equals(normalizedStatus) || "VOIDED".equals(normalizedStatus) || "ERROR".equals(normalizedStatus))
                && "PENDING".equalsIgnoreCase(prevPaymentStatus)) {
            cartService.restoreStockForOrder(order);
        }
        orderRepository.save(order);
    }

    private WompiTransactionStatusResponse toStatusResponse(Order order) {
        return new WompiTransactionStatusResponse(
                order.getId(),
                order.getPaymentReference(),
                order.getGatewayTransactionId(),
                order.getPaymentStatus(),
                order.getStatus().name(),
                order.getPaymentMethod(),
                order.getTotal()
        );
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo calcular SHA-256.", ex);
        }
    }

    private String urlEncode(String val) {
        return URLEncoder.encode(val, StandardCharsets.UTF_8);
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }
}
