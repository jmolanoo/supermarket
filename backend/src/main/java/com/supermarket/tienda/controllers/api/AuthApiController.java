package com.supermarket.tienda.controllers.api;

import com.supermarket.tienda.dto.*;
import com.supermarket.tienda.exceptions.BusinessRuleException;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.services.GoogleIdTokenVerifier;
import com.supermarket.tienda.services.IntegrationSettingsService;
import com.supermarket.tienda.services.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.RememberMeServices;
import org.springframework.security.web.authentication.logout.LogoutHandler;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/auth")
public class AuthApiController {

    private static final String RESET_EMAIL_SESSION_KEY = "passwordResetEmail";

    private final UserService userService;
    private final IntegrationSettingsService integrationSettingsService;
    private final GoogleIdTokenVerifier googleIdTokenVerifier;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final RememberMeServices rememberMeServices;

    @GetMapping("/providers")
    public AuthProvidersResponse providers() {
        return integrationSettingsService.getPublicAuthProviders();
    }

    @GetMapping("/me")
    public AuthStatusResponse me(CsrfToken csrfToken) {
        csrfToken.getToken();
        User user = userService.getSessionUser();
        if (user == null) {
            return new AuthStatusResponse(false, null);
        }
        return new AuthStatusResponse(true, toUserDto(user));
    }

    @PostMapping("/google")
    public AuthStatusResponse loginWithGoogle(
            @Valid @RequestBody GoogleLoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        if (!integrationSettingsService.isGoogleEnabled()) {
            throw new BusinessRuleException("El inicio de sesión con Google no está disponible en este momento.");
        }

        GoogleIdTokenVerifier.VerifiedGoogleProfile profile =
                googleIdTokenVerifier.verify(request.credential(), integrationSettingsService.getGoogleClientId());
        User user = userService.authenticateOrRegisterGoogleUser(profile);

        UserDetails details = userService.loadUserByUsername(user.getEmail());
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                details, null, details.getAuthorities()
        );
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        return new AuthStatusResponse(true, toUserDto(user));
    }

    @PostMapping("/login")
    public AuthStatusResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        if (request.rememberMe()) {
            HttpServletRequest rememberRequest = new HttpServletRequestWrapper(httpRequest) {
                @Override
                public String getParameter(String name) {
                    return "rememberMe".equals(name) ? "true" : super.getParameter(name);
                }
            };
            rememberMeServices.loginSuccess(rememberRequest, httpResponse, authentication);
        }

        User user = userService.getCurrentUserOrThrow();
        return new AuthStatusResponse(true, toUserDto(user));
    }

    @PostMapping("/register")
    public Map<String, Object> register(@Valid @RequestBody RegisterRequest request) {
        String email = userService.initiateRegistration(request);
        return Map.of(
                "message", "Enviamos un código de verificación a tu correo. Ingrésalo para completar tu registro.",
                "email", email,
                "requiresVerification", true
        );
    }

    @PostMapping("/register/verify")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> verifyRegistration(@Valid @RequestBody VerifyCodeRequest request) {
        userService.verifyRegistrationCode(request.email(), request.code());
        return Map.of("message", "¡Cuenta verificada y creada correctamente! Ya puedes iniciar sesión.");
    }

    @PostMapping("/register/resend")
    public Map<String, String> resendRegistrationCode(@Valid @RequestBody ForgotPasswordRequest request) {
        userService.resendRegistrationCode(request.email());
        return Map.of("message", "Enviamos un nuevo código de verificación a tu correo.");
    }

    @PostMapping("/logout")
    public Map<String, String> logout(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
        if (rememberMeServices instanceof LogoutHandler handler) {
            handler.logout(request, response, authentication);
        }
        return Map.of("message", "Sesión cerrada correctamente.");
    }

    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        userService.initiatePasswordReset(request.email());
        return Map.of("message", "Si existe una cuenta asociada a ese correo, enviamos un código de verificación.");
    }

    @PostMapping("/verify-code")
    public Map<String, String> verifyCode(
            @Valid @RequestBody VerifyCodeRequest request,
            HttpServletRequest httpRequest) {
        boolean ok = userService.verifyCode(request.email(), request.code());
        if (!ok) {
            throw new BusinessRuleException("Código inválido, expirado o bloqueado por múltiples intentos.");
        }
        httpRequest.getSession(true).setAttribute(
                RESET_EMAIL_SESSION_KEY,
                request.email().trim().toLowerCase(Locale.ROOT)
        );
        return Map.of("message", "Código verificado.");
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpSession session) {
        String email = (String) session.getAttribute(RESET_EMAIL_SESSION_KEY);
        if (email == null) {
            throw new BusinessRuleException("Sesión de recuperación expirada. Solicita un nuevo código.");
        }
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new BusinessRuleException("Las contraseñas no coinciden.");
        }

        userService.updatePassword(email, request.getPassword());
        session.removeAttribute(RESET_EMAIL_SESSION_KEY);
        return Map.of("message", "Contraseña actualizada. Ya puedes iniciar sesión.");
    }

    private UserDto toUserDto(User user) {
        return new UserDto(user.getId(), user.getName(), user.getEmail(), user.getRole().name());
    }
}
