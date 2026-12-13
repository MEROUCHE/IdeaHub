package com.cscc.ideahub.user;

import com.cscc.ideahub.common.HttpsUrl;
import com.cscc.ideahub.common.TextNormalization;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
        @Pattern(regexp = "^[a-zA-Z0-9_.-]+$", message = "Username may only contain letters, digits, _, ., and -")
        String username,

        @Size(max = 100, message = "Full name must be at most 100 characters")
        String fullName,

        @Size(max = 500, message = "Bio must be at most 500 characters")
        String bio,

        @Size(max = 500, message = "Avatar URL must be at most 500 characters")
        @HttpsUrl
        String avatarUrl
) {

    public UpdateProfileRequest {
        username = TextNormalization.trim(username);
        fullName = TextNormalization.trimToNull(fullName);
        bio = TextNormalization.trimToNull(bio);
        avatarUrl = TextNormalization.trimToNull(avatarUrl);
    }
}
