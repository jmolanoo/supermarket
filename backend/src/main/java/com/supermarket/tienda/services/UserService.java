package com.supermarket.tienda.services;

import com.supermarket.tienda.dto.RegisterRequest;
import com.supermarket.tienda.dto.UpdateUserRequest;
import com.supermarket.tienda.dto.UserDto;
import com.supermarket.tienda.exceptions.BusinessRuleException;
import com.supermarket.tienda.exceptions.ResourceNotFoundException;
import com.supermarket.tienda.exceptions.UnauthorizedCartAccessException;
import com.supermarket.tienda.models.PendingRegistration;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.repositories.PendingRegistrationRepository;
import com.supermarket.tienda.repositories.UserRepository;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService implements UserDetailsService {

    public static final int MAX_OTP_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PendingRegistrationRepository pendingRegistrationRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicyValidator passwordPolicyValidator;
    private final JavaMailSender mailSender;

    @Value("${app.mail.from:}")
    private String configuredMailFrom;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    public User getSessionUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return null;
        }
        return userRepository.findByEmailIgnoreCase(auth.getName()).orElse(null);
    }

    public User getCurrentUserOrThrow() {
        User user = getSessionUser();
        if (user == null) {
            throw new UnauthorizedCartAccessException("Debes iniciar sesión para realizar esta operación.");
        }
        return user;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        String normalizedEmail = normalizeEmail(email);
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado con email: " + normalizedEmail));

        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPassword(),
                Collections.singletonList(new SimpleGrantedAuthority(user.getRole().name()))
        );
    }

    public List<UserDto> getAllUserDtosOrdered() {
        return userRepository.findAllByOrderByNameAsc().stream()
                .map(u -> new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole().name()))
                .toList();
    }

    public long countUsers() {
        return userRepository.count();
    }

    public boolean isEmailTaken(String email) {
        return userRepository.existsByEmailIgnoreCase(normalizeEmail(email));
    }

    @Transactional
    public String initiateRegistration(RegisterRequest request) {
        String trimmedName = request.getName() == null ? "" : request.getName().trim();
        String normalizedEmail = normalizeEmail(request.getEmail());

        if (!ObjectsEquals(request.getPassword(), request.getConfirmPassword())) {
            throw new BusinessRuleException("Las contraseñas no coinciden.");
        }
        passwordPolicyValidator.validate(request.getPassword(), trimmedName, normalizedEmail);

        if (userRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new BusinessRuleException("El nombre de usuario ya está en uso.");
        }
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BusinessRuleException("El correo electrónico ya está en uso.");
        }

        String code = generateOtpCode();
        PendingRegistration pending = pendingRegistrationRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseGet(PendingRegistration::new);
        pending.setName(trimmedName);
        pending.setEmail(normalizedEmail);
        pending.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        pending.setVerificationCode(code);
        pending.setExpiresAt(LocalDateTime.now().plusMinutes(15));
        pending.setAttempts(0);
        pending.setCreatedAt(LocalDateTime.now());
        pendingRegistrationRepository.save(pending);

        sendVerificationEmail(
                normalizedEmail,
                "Código de verificación de registro - Supermarket",
                "¡Bienvenido a Supermarket, " + trimmedName + "!",
                "Usa el siguiente código de 6 dígitos para confirmar tu correo electrónico y activar tu cuenta:",
                code
        );
        return normalizedEmail;
    }

    @Transactional
    public void verifyRegistrationCode(String rawEmail, String rawCode) {
        String normalizedEmail = normalizeEmail(rawEmail);
        String submittedCode = rawCode == null ? "" : rawCode.trim();

        PendingRegistration pending = pendingRegistrationRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BusinessRuleException("No hay un registro pendiente para este correo o el código expiró."));

        if (pending.getExpiresAt().isBefore(LocalDateTime.now())) {
            pendingRegistrationRepository.delete(pending);
            throw new BusinessRuleException("El código de verificación expiró. Regístrate nuevamente o solicita otro código.");
        }
        if (pending.getAttempts() >= MAX_OTP_ATTEMPTS) {
            pendingRegistrationRepository.delete(pending);
            throw new BusinessRuleException("Has superado el máximo de intentos. Completa el registro nuevamente.");
        }

        boolean matches = MessageDigest.isEqual(
                pending.getVerificationCode().getBytes(StandardCharsets.UTF_8),
                submittedCode.getBytes(StandardCharsets.UTF_8)
        );
        if (!matches) {
            int nextAttempts = pending.getAttempts() + 1;
            if (nextAttempts >= MAX_OTP_ATTEMPTS) {
                pendingRegistrationRepository.delete(pending);
                throw new BusinessRuleException("Código inválido. Se superó el límite de intentos.");
            }
            pending.setAttempts(nextAttempts);
            pendingRegistrationRepository.save(pending);
            throw new BusinessRuleException("Código de verificación inválido. Intentos restantes: " + (MAX_OTP_ATTEMPTS - nextAttempts) + ".");
        }

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            pendingRegistrationRepository.delete(pending);
            throw new BusinessRuleException("El correo electrónico ya está en uso.");
        }
        if (userRepository.existsByNameIgnoreCase(pending.getName())) {
            pendingRegistrationRepository.delete(pending);
            throw new BusinessRuleException("El nombre de usuario ya está en uso.");
        }

        User user = User.builder()
                .name(pending.getName())
                .email(normalizedEmail)
                .password(pending.getPasswordHash())
                .role(User.Role.ROLE_CLIENT)
                .verificationAttempts(0)
                .build();

        userRepository.save(user);
        pendingRegistrationRepository.delete(pending);
    }

    @Transactional
    public void resendRegistrationCode(String rawEmail) {
        String normalizedEmail = normalizeEmail(rawEmail);
        PendingRegistration pending = pendingRegistrationRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BusinessRuleException("No hay un registro pendiente para este correo. Completa el formulario nuevamente."));

        String code = generateOtpCode();
        pending.setVerificationCode(code);
        pending.setExpiresAt(LocalDateTime.now().plusMinutes(15));
        pending.setAttempts(0);
        pendingRegistrationRepository.save(pending);

        sendVerificationEmail(
                normalizedEmail,
                "Nuevo código de verificación - Supermarket",
                "Verifica tu cuenta en Supermarket",
                "Generamos un nuevo código de 6 dígitos para completar tu registro:",
                code
        );
    }

    @Transactional
    public void initiatePasswordReset(String rawEmail) {
        String normalizedEmail = normalizeEmail(rawEmail);
        Optional<User> opt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (opt.isEmpty()) {
            return;
        }

        User user = opt.get();
        String code = generateOtpCode();
        user.setVerificationCode(code);
        user.setVerificationCodeExpiry(LocalDateTime.now().plusMinutes(15));
        user.setVerificationAttempts(0);
        userRepository.save(user);

        sendVerificationEmail(
                normalizedEmail,
                "Código de recuperación de contraseña - Supermarket",
                "Recupera el acceso a tu cuenta",
                "Usa el siguiente código de verificación para restablecer tu contraseña:",
                code
        );
    }

    @Transactional
    public boolean verifyCode(String rawEmail, String rawCode) {
        String normalizedEmail = normalizeEmail(rawEmail);
        String submittedCode = rawCode == null ? "" : rawCode.trim();

        Optional<User> opt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (opt.isEmpty()) {
            return false;
        }

        User user = opt.get();
        if (user.getVerificationCode() == null || user.getVerificationCodeExpiry() == null) {
            return false;
        }
        if (user.getVerificationCodeExpiry().isBefore(LocalDateTime.now())) {
            clearVerificationState(user);
            userRepository.save(user);
            return false;
        }
        if (user.getVerificationAttempts() >= MAX_OTP_ATTEMPTS) {
            clearVerificationState(user);
            userRepository.save(user);
            return false;
        }

        boolean matches = MessageDigest.isEqual(
                user.getVerificationCode().getBytes(StandardCharsets.UTF_8),
                submittedCode.getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            int nextAttempts = user.getVerificationAttempts() + 1;
            user.setVerificationAttempts(nextAttempts);
            if (nextAttempts >= MAX_OTP_ATTEMPTS) {
                clearVerificationState(user);
            }
            userRepository.save(user);
            return false;
        }

        clearVerificationState(user);
        userRepository.save(user);
        return true;
    }

    @Transactional
    public void updatePassword(String rawEmail, String rawNewPassword) {
        User user = userRepository.findByEmailIgnoreCase(normalizeEmail(rawEmail))
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado."));

        passwordPolicyValidator.validate(rawNewPassword, user.getName(), user.getEmail());
        user.setPassword(passwordEncoder.encode(rawNewPassword));
        clearVerificationState(user);
        userRepository.save(user);
    }

    private String generateOtpCode() {
        return String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
    }

    private void sendVerificationEmail(String to, String subject, String heading, String intro, String code) {
        String fromAddress = resolveFromAddress();
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            if (mime != null) {
                MimeMessageHelper helper = new MimeMessageHelper(mime, false, StandardCharsets.UTF_8.name());
                helper.setFrom(fromAddress);
                helper.setTo(to);
                helper.setSubject(subject);
                String safeHeading = escapeHtml(heading);
                String safeIntro = escapeHtml(intro);
                String html = """
                        <div style="font-family:Inter,Arial,sans-serif;background:#f7faf5;padding:24px;color:#14331b">
                          <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #dcebd5;overflow:hidden">
                            <div style="background:#bfecac;padding:18px 24px;font-weight:800;font-size:18px;color:#14331b">
                              Supermarket
                            </div>
                            <div style="padding:24px">
                              <h2 style="margin:0 0 10px;font-size:20px;color:#14331b">%s</h2>
                              <p style="margin:0 0 18px;line-height:1.5;color:#2e4a34">%s</p>
                              <div style="background:#eefbe8;border:2px solid #8ed472;border-radius:14px;padding:14px 20px;text-align:center;font-size:28px;font-weight:800;letter-spacing:8px;color:#14331b">
                                %s
                              </div>
                              <p style="margin:18px 0 0;font-size:13px;color:#55705a">Este código expira en 15 minutos y tiene máximo 5 intentos.</p>
                            </div>
                          </div>
                        </div>
                        """.formatted(safeHeading, safeIntro, code);
                helper.setText(html, true);
                mailSender.send(mime);
                return;
            }
            SimpleMailMessage fallback = new SimpleMailMessage();
            fallback.setFrom(fromAddress);
            fallback.setTo(to);
            fallback.setSubject(subject);
            fallback.setText(intro + "\n\nCódigo: " + code + "\n\nEste código expira en 15 minutos.");
            mailSender.send(fallback);
        } catch (Exception ex) {
            log.error("No se pudo enviar correo de verificación a {}", to, ex);
        }
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    @Transactional
    public User authenticateOrRegisterGoogleUser(GoogleIdTokenVerifier.VerifiedGoogleProfile profile) {
        String normalizedEmail = normalizeEmail(profile.email());

        Optional<User> byGoogleId = userRepository.findByGoogleId(profile.googleId());
        if (byGoogleId.isPresent()) {
            return byGoogleId.get();
        }

        Optional<User> byEmail = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (byEmail.isPresent()) {
            User existing = byEmail.get();
            if (existing.getGoogleId() == null) {
                existing.setGoogleId(profile.googleId());
                if (existing.getAuthProvider() == null || existing.getAuthProvider().isBlank()) {
                    existing.setAuthProvider("LOCAL");
                }
                userRepository.save(existing);
            }
            return existing;
        }

        String baseName = (profile.name() == null || profile.name().isBlank())
                ? normalizedEmail.split("@")[0]
                : profile.name().trim();
        if (baseName.length() > 90) {
            baseName = baseName.substring(0, 90);
        }
        String candidateName = baseName;
        int suffix = 1;
        while (userRepository.existsByNameIgnoreCase(candidateName)) {
            candidateName = baseName + "_" + (100 + SECURE_RANDOM.nextInt(900) + suffix);
            suffix++;
        }

        User created = User.builder()
                .name(candidateName)
                .email(normalizedEmail)
                .password(passwordEncoder.encode(java.util.UUID.randomUUID().toString() + "!Aa9"))
                .role(User.Role.ROLE_CLIENT)
                .verificationAttempts(0)
                .googleId(profile.googleId())
                .authProvider("GOOGLE")
                .build();

        return userRepository.save(created);
    }

    @Transactional
    public void updateUserByAdmin(Long targetUserId, Long currentAdminId, UpdateUserRequest req) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado."));

        String trimmedName = req.getName() == null ? "" : req.getName().trim();
        String normalizedEmail = normalizeEmail(req.getEmail());
        if (userRepository.existsByNameIgnoreCaseAndIdNot(trimmedName, targetUserId)) {
            throw new BusinessRuleException("Ya existe otro usuario con el nombre " + trimmedName + ".");
        }
        if (userRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, targetUserId)) {
            throw new BusinessRuleException("Ya existe otro usuario con el correo " + normalizedEmail + ".");
        }

        if (targetUserId.equals(currentAdminId) && req.getRole() != User.Role.ROLE_ADMINISTRATOR) {
            throw new BusinessRuleException("No puedes revocar tu propio rol de administrador.");
        }

        user.setName(trimmedName);
        user.setEmail(normalizedEmail);
        user.setRole(req.getRole());
        userRepository.save(user);
    }

    private void clearVerificationState(User user) {
        user.setVerificationCode(null);
        user.setVerificationCodeExpiry(null);
        user.setVerificationAttempts(0);
    }

    private String resolveFromAddress() {
        if (configuredMailFrom != null && !configuredMailFrom.isBlank()) {
            return configuredMailFrom.trim();
        }
        if (mailUsername != null && mailUsername.contains("@")) {
            return mailUsername.trim();
        }
        return "no-reply@supermarket.local";
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private boolean ObjectsEquals(String a, String b) {
        return a != null && a.equals(b);
    }
}
