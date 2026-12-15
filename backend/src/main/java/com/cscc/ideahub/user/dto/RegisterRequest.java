package com.cscc.ideahub.user.dto;

import com.cscc.ideahub.common.TextNormalization;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
        @Pattern(regexp = "^[a-zA-Z0-9_.-]+$", message = "Username may only contain letters, digits, _, ., and -")
        String username,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Size(max = 255, message = "Email must be at most 255 characters")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
        String password,

        @Size(max = 100, message = "Full name must be at most 100 characters")
        String fullName
) {

    public RegisterRequest {
        username = TextNormalization.trim(username);
        email = TextNormalization.trim(email);
        fullName = TextNormalization.trimToNull(fullName);
        // Password is intentionally never trimmed.
    }
}
