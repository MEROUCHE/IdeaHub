package com.cscc.ideahub.user.dto;

import com.cscc.ideahub.common.TextNormalization;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Identifier is required")
        String identifier,

        @NotBlank(message = "Password is required")
        String password
) {

    public LoginRequest {
        identifier = TextNormalization.trim(identifier);
        // Password is intentionally never trimmed.
    }
}
