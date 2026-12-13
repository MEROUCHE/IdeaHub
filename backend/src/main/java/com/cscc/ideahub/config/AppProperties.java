package com.cscc.ideahub.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Strongly-typed application configuration bound from {@code app.*}.
 */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @Valid @NotNull Jwt jwt,
        @Valid @NotNull Cookie cookie,
        @Valid @NotNull Admin admin
) {

    public record Jwt(
            @NotBlank(message = "JWT_SECRET must not be blank")
            @Size(min = 32, message = "JWT_SECRET must be at least 32 characters")
            String secret,
            @Min(1)
            long expirationMinutes
    ) {
    }

    public record Cookie(boolean secure) {
    }

    public record Admin(String username, String email, String password) {
    }
}
