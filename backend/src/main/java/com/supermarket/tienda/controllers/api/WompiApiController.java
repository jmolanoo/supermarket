package com.supermarket.tienda.controllers.api;

import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.services.IntegrationSettingsService;
import com.supermarket.tienda.services.UserService;
import com.supermarket.tienda.services.WompiService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/payments/wompi")
public class WompiApiController {

    private final IntegrationSettingsService integrationSettingsService;
    private final WompiService wompiService;
    private final UserService userService;

    @GetMapping("/config")
    public WompiPublicConfigResponse getPublicConfig() {
        return integrationSettingsService.getPublicWompiConfig();
    }

    @PostMapping("/checkout")
    public WompiCheckoutInitResponse initiateCheckout(@Valid @RequestBody WompiCheckoutRequest request) {
        User currentUser = userService.getCurrentUserOrThrow();
        return wompiService.initiateCheckout(currentUser, request);
    }

    @GetMapping("/transactions/{transactionId}")
    public WompiTransactionStatusResponse getTransactionStatus(@PathVariable String transactionId) {
        User currentUser = userService.getCurrentUserOrThrow();
        boolean isAdmin = currentUser.getRole() == User.Role.ROLE_ADMINISTRATOR;
        return wompiService.queryAndReconcileTransaction(transactionId, currentUser.getId(), isAdmin);
    }

    @PostMapping("/webhook")
    public WompiTransactionStatusResponse handleWebhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Event-Checksum", required = false) String checksum) {
        return wompiService.handleWebhookEvent(rawBody, checksum);
    }
}
