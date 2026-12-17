package com.supermarket.tienda.services;

import com.supermarket.tienda.dto.AuthProvidersResponse;
import com.supermarket.tienda.dto.WompiPublicConfigResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Locale;

/**
 * Stateless integration configuration backed strictly by environment variables (.env)
 * and Spring application properties. No secrets are stored in the database or exposed to the frontend.
 */
@Service
public class IntegrationSettingsService {

    private static final String DEFAULT_WOMPI_REDIRECT_URL = "http://localhost:5173/pago/wompi-resultado";

    @Value("${app.integrations.google.enabled:true}")
    private boolean googleEnabled;

    @Value("${app.integrations.google.client-id:}")
    private String googleClientId;

    @Value("${app.integrations.wompi.enabled:true}")
    private boolean wompiEnabled;

    @Value("${app.integrations.wompi.environment:SANDBOX}")
    private String wompiEnvironment;

    @Value("${app.integrations.wompi.public-key:}")
    private String wompiPublicKey;

    @Value("${app.integrations.wompi.private-key:}")
    private String wompiPrivateKey;

    @Value("${app.integrations.wompi.integrity-secret:}")
    private String wompiIntegritySecret;

    @Value("${app.integrations.wompi.events-secret:}")
    private String wompiEventsSecret;

    @Value("${app.integrations.wompi.redirect-url:" + DEFAULT_WOMPI_REDIRECT_URL + "}")
    private String wompiRedirectUrl;

    @Value("${app.integrations.wompi.currency:COP}")
    private String wompiCurrency;

    public boolean isGoogleEnabled() {
        return googleEnabled && isNotBlank(googleClientId);
    }

    public String getGoogleClientId() {
        return trimToEmpty(googleClientId);
    }

    public AuthProvidersResponse getPublicAuthProviders() {
        boolean configured = isGoogleEnabled();
        return new AuthProvidersResponse(configured, configured ? getGoogleClientId() : "");
    }

    public boolean isWompiEnabled() {
        return wompiEnabled && isNotBlank(wompiPublicKey) && isNotBlank(wompiIntegritySecret);
    }

    public String getWompiEnvironment() {
        if (wompiEnvironment != null && "PRODUCTION".equalsIgnoreCase(wompiEnvironment.trim())) {
            return "PRODUCTION";
        }
        return "SANDBOX";
    }

    public String getWompiPublicKey() {
        return trimToEmpty(wompiPublicKey);
    }

    public String getWompiPrivateKey() {
        return trimToEmpty(wompiPrivateKey);
    }

    public String getWompiIntegritySecret() {
        return trimToEmpty(wompiIntegritySecret);
    }

    public String getWompiEventsSecret() {
        return trimToEmpty(wompiEventsSecret);
    }

    public String getWompiRedirectUrl() {
        String clean = trimToEmpty(wompiRedirectUrl);
        return clean.isEmpty() ? DEFAULT_WOMPI_REDIRECT_URL : clean;
    }

    public String getWompiCurrency() {
        String clean = trimToEmpty(wompiCurrency);
        return clean.isEmpty() ? "COP" : clean.toUpperCase(Locale.ROOT);
    }

    public WompiPublicConfigResponse getPublicWompiConfig() {
        boolean configured = isNotBlank(wompiPublicKey) && isNotBlank(wompiIntegritySecret);
        boolean active = wompiEnabled && configured;
        return new WompiPublicConfigResponse(
                active,
                configured,
                getWompiEnvironment(),
                active ? getWompiPublicKey() : "",
                getWompiCurrency()
        );
    }

    private String trimToEmpty(String val) {
        return val == null ? "" : val.trim();
    }

    private boolean isNotBlank(String val) {
        return val != null && !val.isBlank();
    }
}
