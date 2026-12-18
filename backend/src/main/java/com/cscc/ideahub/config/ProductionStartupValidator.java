package com.cscc.ideahub.config;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Refuses unsafe production starts before the admin seeder or HTTP traffic runs.
 */
@Component
@Profile("prod")
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ProductionStartupValidator implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ProductionStartupValidator.class);
    private static final int MIN_JWT_SECRET_LENGTH = 32;
    private static final int MIN_ADMIN_PASSWORD_LENGTH = 12;
    private static final List<String> PLACEHOLDER_TEXTS = List.of(
            "change-me",
            "generate-a-random",
            "paste_a_random",
            "paste-a-random"
    );

    private final AppProperties appProperties;
    private final UserRepository userRepository;

    public ProductionStartupValidator(AppProperties appProperties, UserRepository userRepository) {
        this.appProperties = appProperties;
        this.userRepository = userRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        validateJwtSecret(appProperties.jwt().secret());

        if (!appProperties.cookie().secure()) {
            log.warn("COOKIE_SECURE is false while the prod profile is active; "
                    + "the auth cookie will not have the Secure flag. Set COOKIE_SECURE=true to use HTTPS.");
        }

        if (!userRepository.existsByRole(Role.ADMIN)) {
            validateAdminPassword(appProperties.admin().password());
        }
    }

    private static void validateJwtSecret(String secret) {
        String prefix = "Refusing to start with the prod profile: ";
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(prefix + "JWT_SECRET must not be blank.");
        }
        if (containsPlaceholder(secret)) {
            throw new IllegalStateException(prefix
                    + "JWT_SECRET contains a placeholder value from .env.example. "
                    + "Generate a random secret with: openssl rand -base64 48");
        }
        if (secret.length() < MIN_JWT_SECRET_LENGTH) {
            throw new IllegalStateException(prefix
                    + "JWT_SECRET must be at least " + MIN_JWT_SECRET_LENGTH + " characters. "
                    + "Generate a random secret with: openssl rand -base64 48");
        }
    }

    private static void validateAdminPassword(String password) {
        String prefix = "Refusing to start with the prod profile: no admin exists yet and ";
        if (password == null || password.isBlank()) {
            throw new IllegalStateException(prefix
                    + "ADMIN_PASSWORD must be at least " + MIN_ADMIN_PASSWORD_LENGTH + " characters.");
        }
        if (containsPlaceholder(password)) {
            throw new IllegalStateException(prefix
                    + "ADMIN_PASSWORD contains a placeholder value from .env.example. "
                    + "Use a strong random password of at least " + MIN_ADMIN_PASSWORD_LENGTH + " characters.");
        }
        if (password.length() < MIN_ADMIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(prefix
                    + "ADMIN_PASSWORD must be at least " + MIN_ADMIN_PASSWORD_LENGTH + " characters.");
        }
    }

    private static boolean containsPlaceholder(String value) {
        String normalized = value.toLowerCase(Locale.ROOT);
        return PLACEHOLDER_TEXTS.stream().anyMatch(normalized::contains);
    }
}
