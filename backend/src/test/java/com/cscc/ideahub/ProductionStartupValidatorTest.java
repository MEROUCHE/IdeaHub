package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.cscc.ideahub.config.AppProperties;
import com.cscc.ideahub.config.ProductionStartupValidator;
import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class ProductionStartupValidatorTest {

    private static final String STRONG_SECRET = "0123456789abcdef0123456789abcdef";
    private static final String STRONG_PASSWORD = "a-strong-admin-password";

    @Test
    void refusesShortJwtSecret() {
        ProductionStartupValidator validator = validator(
                props("too-short-secret", true, STRONG_PASSWORD), true);

        assertThatThrownBy(() -> run(validator))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET")
                .hasMessageContaining("32");
    }

    @Test
    void refusesPlaceholderJwtSecret() {
        List<String> placeholders = List.of(
                "change-me-" + "a".repeat(40),
                "generate-a-random-jwt-secret-value-123456",
                "PASTE_A_RANDOM_48_CHARACTER_STRING_HERE"
        );

        for (String secret : placeholders) {
            ProductionStartupValidator validator = validator(
                    props(secret, true, STRONG_PASSWORD), true);
            assertThatThrownBy(() -> run(validator))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("JWT_SECRET")
                    .hasMessageContaining("placeholder");
        }
    }

    @Test
    void acceptsStrongJwtAndSkipsAdminPasswordCheckWhenAdminExists() {
        ProductionStartupValidator validator = validator(
                props(STRONG_SECRET, true, "change-me"), true);

        assertThatCode(() -> run(validator)).doesNotThrowAnyException();
    }

    @Test
    void refusesPlaceholderAdminPasswordWhenAdminMustBeSeeded() {
        ProductionStartupValidator validator = validator(
                props(STRONG_SECRET, true, "change-me-admin-password"), false);

        assertThatThrownBy(() -> run(validator))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_PASSWORD")
                .hasMessageContaining("placeholder");
    }

    @Test
    void refusesShortAdminPasswordWhenAdminMustBeSeeded() {
        ProductionStartupValidator validator = validator(
                props(STRONG_SECRET, true, "short-pass"), false);

        assertThatThrownBy(() -> run(validator))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_PASSWORD")
                .hasMessageContaining("12");
    }

    @Test
    void warnsButStartsWhenCookieSecureIsFalse(CapturedOutput output) {
        ProductionStartupValidator validator = validator(
                props(STRONG_SECRET, false, STRONG_PASSWORD), true);

        assertThatCode(() -> run(validator)).doesNotThrowAnyException();
        assertThat(output).contains("WARN").contains("COOKIE_SECURE");
    }

    @Test
    void doesNotWarnWhenCookieSecureIsTrue(CapturedOutput output) {
        ProductionStartupValidator validator = validator(
                props(STRONG_SECRET, true, STRONG_PASSWORD), true);

        assertThatCode(() -> run(validator)).doesNotThrowAnyException();
        assertThat(output).doesNotContain("COOKIE_SECURE is false");
    }

    private static ProductionStartupValidator validator(AppProperties properties, boolean adminExists) {
        UserRepository userRepository = mock(UserRepository.class);
        when(userRepository.existsByRole(Role.ADMIN)).thenReturn(adminExists);
        return new ProductionStartupValidator(properties, userRepository);
    }

    private static void run(ProductionStartupValidator validator) {
        validator.run(new DefaultApplicationArguments());
    }

    private static AppProperties props(String jwtSecret, boolean cookieSecure, String adminPassword) {
        return new AppProperties(
                new AppProperties.Jwt(jwtSecret, 1440),
                new AppProperties.Cookie(cookieSecure),
                new AppProperties.Admin("admin", "admin@example.com", adminPassword),
                false
        );
    }
}
