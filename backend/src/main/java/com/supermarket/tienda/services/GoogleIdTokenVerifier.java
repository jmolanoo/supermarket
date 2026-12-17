package com.supermarket.tienda.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.supermarket.tienda.exceptions.InvalidSignatureException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;

/**
 * Verifies official Google Identity Services ID tokens (RS256 JWT)
 * against Google's official JWKS endpoint (https://www.googleapis.com/oauth2/v3/certs).
 */
@Component
@RequiredArgsConstructor
public class GoogleIdTokenVerifier {

    private static final String GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");
    private static final long CACHE_TTL_SECONDS = 3600;

    private final ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(6))
            .build();

    private volatile Map<String, RSAPublicKey> cachedKeys = new ConcurrentHashMap<>();
    private volatile Instant cacheLoadedAt = Instant.EPOCH;
    private volatile Function<String, RSAPublicKey> customKeyResolver;

    public record VerifiedGoogleProfile(String googleId, String email, String name, String picture) {}

    public void setCustomKeyResolver(Function<String, RSAPublicKey> resolver) {
        this.customKeyResolver = resolver;
    }

    public VerifiedGoogleProfile verify(String idToken, String expectedClientId) {
        if (idToken == null || idToken.isBlank()) {
            throw new InvalidSignatureException("Token de Google inválido.");
        }
        String[] parts = idToken.trim().split("\\.");
        if (parts.length != 3) {
            throw new InvalidSignatureException("Formato de token de Google inválido.");
        }

        try {
            Base64.Decoder urlDecoder = Base64.getUrlDecoder();
            JsonNode header = objectMapper.readTree(urlDecoder.decode(parts[0]));
            JsonNode payload = objectMapper.readTree(urlDecoder.decode(parts[1]));
            byte[] signatureBytes = urlDecoder.decode(parts[2]);

            String alg = header.path("alg").asText("");
            String kid = header.path("kid").asText("");
            if (!"RS256".equals(alg) || kid.isBlank()) {
                throw new InvalidSignatureException("Algoritmo o identificador de clave de Google no soportado.");
            }

            RSAPublicKey publicKey = resolveKey(kid);
            if (publicKey == null) {
                throw new InvalidSignatureException("No se pudo obtener la clave pública oficial de Google.");
            }

            byte[] signedData = (parts[0] + "." + parts[1]).getBytes(StandardCharsets.UTF_8);
            Signature verifier = Signature.getInstance("SHA256withRSA");
            verifier.initVerify(publicKey);
            verifier.update(signedData);
            if (!verifier.verify(signatureBytes)) {
                throw new InvalidSignatureException("Firma criptográfica de Google inválida.");
            }

            String issuer = payload.path("iss").asText("");
            String audience = payload.path("aud").asText("");
            long exp = payload.path("exp").asLong(0L);
            boolean emailVerified = payload.path("email_verified").asBoolean(false);
            String sub = payload.path("sub").asText("");
            String email = payload.path("email").asText("");
            String name = payload.path("name").asText("");
            String picture = payload.path("picture").asText("");

            if (!VALID_ISSUERS.contains(issuer)) {
                throw new InvalidSignatureException("Emisor del token de Google no autorizado.");
            }
            if (expectedClientId == null || !expectedClientId.equals(audience)) {
                throw new InvalidSignatureException("El token de Google no corresponde a esta aplicación.");
            }
            if (Instant.now().getEpochSecond() >= exp) {
                throw new InvalidSignatureException("El token de Google expiró. Intenta nuevamente.");
            }
            if (!emailVerified || sub.isBlank() || email.isBlank()) {
                throw new InvalidSignatureException("La cuenta de Google debe tener el correo verificado.");
            }

            return new VerifiedGoogleProfile(sub, email, name.isBlank() ? email.split("@")[0] : name, picture);
        } catch (InvalidSignatureException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new InvalidSignatureException("No se pudo verificar el inicio de sesión con Google.");
        }
    }

    private RSAPublicKey resolveKey(String kid) throws Exception {
        if (customKeyResolver != null) {
            return customKeyResolver.apply(kid);
        }
        boolean expired = Instant.now().isAfter(cacheLoadedAt.plusSeconds(CACHE_TTL_SECONDS));
        if (expired || !cachedKeys.containsKey(kid)) {
            refreshGoogleKeys();
        }
        return cachedKeys.get(kid);
    }

    private synchronized void refreshGoogleKeys() throws Exception {
        HttpRequest req = HttpRequest.newBuilder(URI.create(GOOGLE_CERTS_URL))
                .timeout(Duration.ofSeconds(8))
                .GET()
                .build();
        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() != 200) {
            throw new IllegalStateException("Google JWKS returned HTTP " + resp.statusCode());
        }

        JsonNode root = objectMapper.readTree(resp.body());
        JsonNode keys = root.path("keys");
        Map<String, RSAPublicKey> nextMap = new ConcurrentHashMap<>();
        KeyFactory kf = KeyFactory.getInstance("RSA");
        Base64.Decoder urlDecoder = Base64.getUrlDecoder();

        for (JsonNode jwk : keys) {
            if (!"RSA".equals(jwk.path("kty").asText())) continue;
            String kid = jwk.path("kid").asText("");
            String nB64 = jwk.path("n").asText("");
            String eB64 = jwk.path("e").asText("");
            if (kid.isBlank() || nB64.isBlank() || eB64.isBlank()) continue;

            BigInteger modulus = new BigInteger(1, urlDecoder.decode(nB64));
            BigInteger exponent = new BigInteger(1, urlDecoder.decode(eB64));
            RSAPublicKey pub = (RSAPublicKey) kf.generatePublic(new RSAPublicKeySpec(modulus, exponent));
            nextMap.put(kid, pub);
        }
        if (!nextMap.isEmpty()) {
            this.cachedKeys = nextMap;
            this.cacheLoadedAt = Instant.now();
        }
    }
}
