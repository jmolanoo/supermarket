package com.supermarket.tienda;

import com.supermarket.tienda.models.PendingRegistration;
import com.supermarket.tienda.models.User;
import com.supermarket.tienda.repositories.PendingRegistrationRepository;
import com.supermarket.tienda.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthOtpSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PendingRegistrationRepository pendingRegistrationRepository;

    @MockitoBean
    private JavaMailSender javaMailSender;

    @Test
    void loginEndpointAuthenticatesAndIssuesSession() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(false));

        mockMvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"pepe@mail.com\", \"password\": \"pepe123\", \"rememberMe\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.email").value("pepe@mail.com"))
                .andExpect(jsonPath("$.user.role").value("ROLE_CLIENT"));
    }

    @Test
    void forgotPasswordReturnsNeutralResponseForExistingAndNonExistingEmails() throws Exception {
        String expectedMessage = "Si existe una cuenta asociada a ese correo, enviamos un código de verificación.";

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"pepe@mail.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(expectedMessage));

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"noexiste@mail.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(expectedMessage));
    }

    @Test
    void otpLocksAfterFiveFailedAttempts() throws Exception {
        User user = userRepository.findByEmail("juan@mail.com").orElseThrow();
        user.setVerificationCode("123456");
        user.setVerificationCodeExpiry(LocalDateTime.now().plusMinutes(10));
        user.setVerificationAttempts(0);
        userRepository.save(user);

        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/auth/verify-code")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\": \"juan@mail.com\", \"code\": \"000000\"}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").exists());
        }

        mockMvc.perform(post("/api/v1/auth/verify-code")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"juan@mail.com\", \"code\": \"123456\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        User lockedUser = userRepository.findByEmail("juan@mail.com").orElseThrow();
        assertThat(lockedUser.getVerificationCode()).isNull();
    }

    @Test
    void registrationRejectsWeakPasswordsAndDuplicateNameOrEmail() throws Exception {
        // Repetitive / weak passwords rejected
        mockMvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"ValidUser\", \"email\": \"valid1@mail.com\", \"password\": \"Aaaa111!\", \"confirmPassword\": \"Aaaa111!\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        mockMvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"ValidUser\", \"email\": \"valid2@mail.com\", \"password\": \"Abcd1234!\", \"confirmPassword\": \"Abcd1234!\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        mockMvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"jairo_test\", \"email\": \"jairo_test@mail.com\", \"password\": \"Jairo_Test#9\", \"confirmPassword\": \"Jairo_Test#9\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        // Duplicate username rejected
        mockMvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"pepe\", \"email\": \"otro_correo@mail.com\", \"password\": \"Kripto$2026\", \"confirmPassword\": \"Kripto$2026\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("El nombre de usuario ya está en uso."));

        // Duplicate email rejected
        mockMvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"usuario_unico\", \"email\": \"pepe@mail.com\", \"password\": \"Kripto$2026\", \"confirmPassword\": \"Kripto$2026\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("El correo electrónico ya está en uso."));
    }

    @Test
    void registrationRequiresOtpVerificationBeforeCreatingUserAndAllowsLogin() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"NuevoCliente\", \"email\": \"nuevo.cliente@mail.com\", \"password\": \"Kripto$2026\", \"confirmPassword\": \"Kripto$2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requiresVerification").value(true))
                .andExpect(jsonPath("$.email").value("nuevo.cliente@mail.com"));

        assertThat(userRepository.findByEmailIgnoreCase("nuevo.cliente@mail.com")).isEmpty();

        PendingRegistration pending = pendingRegistrationRepository.findByEmailIgnoreCase("nuevo.cliente@mail.com").orElseThrow();
        String otp = pending.getVerificationCode();
        assertThat(otp).hasSize(6);

        mockMvc.perform(post("/api/v1/auth/register/verify")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"nuevo.cliente@mail.com\", \"code\": \"000000\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        assertThat(userRepository.findByEmailIgnoreCase("nuevo.cliente@mail.com")).isEmpty();

        mockMvc.perform(post("/api/v1/auth/register/verify")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"nuevo.cliente@mail.com\", \"code\": \"" + otp + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").exists());

        assertThat(userRepository.findByEmailIgnoreCase("nuevo.cliente@mail.com")).isPresent();
        assertThat(pendingRegistrationRepository.findByEmailIgnoreCase("nuevo.cliente@mail.com")).isEmpty();

        mockMvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"nuevo.cliente@mail.com\", \"password\": \"Kripto$2026\", \"rememberMe\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.name").value("NuevoCliente"));
    }
}
