package com.supermarket.tienda.services;

import com.supermarket.tienda.exceptions.BusinessRuleException;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

/**
 * Enforces strong password hygiene across registration and password reset flows.
 */
@Component
public class PasswordPolicyValidator {

    private static final int MIN_LENGTH = 8;
    private static final int MAX_LENGTH = 100;
    private static final int MAX_REPEAT_RUN = 3;
    private static final int SEQ_WINDOW = 4;

    private static final List<String> SEQUENCES = List.of(
            "0123456789",
            "abcdefghijklmnopqrstuvwxyz",
            "qwertyuiop",
            "asdfghjkl",
            "zxcvbnm"
    );

    public void validate(String password, String username, String email) {
        if (password == null || password.length() < MIN_LENGTH || password.length() > MAX_LENGTH) {
            throw new BusinessRuleException("La contraseña debe tener entre 8 y 100 caracteres.");
        }
        if (password.chars().anyMatch(Character::isWhitespace)) {
            throw new BusinessRuleException("La contraseña no puede contener espacios.");
        }

        boolean hasUpper = password.chars().anyMatch(Character::isUpperCase);
        boolean hasLower = password.chars().anyMatch(Character::isLowerCase);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        boolean hasSymbol = password.chars().anyMatch(c -> !Character.isLetterOrDigit(c) && !Character.isWhitespace(c));

        if (!hasUpper || !hasLower || !hasDigit || !hasSymbol) {
            throw new BusinessRuleException(
                    "La contraseña debe incluir al menos una mayúscula, una minúscula, un número y un símbolo."
            );
        }

        if (hasRepeatedRun(password)) {
            throw new BusinessRuleException("La contraseña no puede repetir el mismo carácter 3 o más veces seguidas.");
        }

        String lower = password.toLowerCase(Locale.ROOT);
        if (hasSequentialRun(lower)) {
            throw new BusinessRuleException(
                    "La contraseña no puede contener secuencias obvias (como 1234, abcd o qwerty)."
            );
        }

        if (username != null) {
            String trimmedUser = username.trim().toLowerCase(Locale.ROOT);
            if (trimmedUser.length() >= 3 && lower.contains(trimmedUser)) {
                throw new BusinessRuleException("La contraseña no puede contener tu nombre de usuario.");
            }
        }

        if (email != null) {
            String cleanEmail = email.trim().toLowerCase(Locale.ROOT);
            int at = cleanEmail.indexOf('@');
            String localPart = at > 0 ? cleanEmail.substring(0, at) : cleanEmail;
            if (localPart.length() >= 3 && lower.contains(localPart)) {
                throw new BusinessRuleException("La contraseña no puede contener tu correo electrónico.");
            }
        }
    }

    private boolean hasRepeatedRun(String s) {
        int run = 1;
        for (int i = 1; i < s.length(); i++) {
            if (Character.toLowerCase(s.charAt(i)) == Character.toLowerCase(s.charAt(i - 1))) {
                run++;
                if (run >= MAX_REPEAT_RUN) {
                    return true;
                }
            } else {
                run = 1;
            }
        }
        return false;
    }

    private boolean hasSequentialRun(String lower) {
        for (String seq : SEQUENCES) {
            String reversed = new StringBuilder(seq).reverse().toString();
            for (int i = 0; i <= seq.length() - SEQ_WINDOW; i++) {
                String forward = seq.substring(i, i + SEQ_WINDOW);
                String backward = reversed.substring(i, i + SEQ_WINDOW);
                if (lower.contains(forward) || lower.contains(backward)) {
                    return true;
                }
            }
        }
        return false;
    }
}
