package com.cscc.ideahub.security;

import com.cscc.ideahub.common.ApiMessages;
import java.util.Optional;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {

    public Optional<UserPrincipal> getOptional() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            return Optional.empty();
        }
        return Optional.of(principal);
    }

    public UserPrincipal require() {
        return getOptional()
                .orElseThrow(() -> new AuthenticationCredentialsNotFoundException(ApiMessages.AUTHENTICATION_REQUIRED));
    }
}
