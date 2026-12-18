package com.cscc.ideahub.user.controller;

import com.cscc.ideahub.config.AppProperties;
import com.cscc.ideahub.ratelimit.AuthRateLimiter;
import com.cscc.ideahub.ratelimit.ClientIpResolver;
import com.cscc.ideahub.security.CurrentUser;
import com.cscc.ideahub.security.JwtService;
import com.cscc.ideahub.user.dto.LoginRequest;
import com.cscc.ideahub.user.dto.RegisterRequest;
import com.cscc.ideahub.user.dto.UserDto;
import com.cscc.ideahub.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@Tag(name = "Auth")
public class AuthController {

    private final UserService userService;
    private final JwtService jwtService;
    private final AppProperties appProperties;
    private final CurrentUser currentUser;
    private final AuthRateLimiter authRateLimiter;
    private final ClientIpResolver clientIpResolver;

    public AuthController(
            UserService userService,
            JwtService jwtService,
            AppProperties appProperties,
            CurrentUser currentUser,
            AuthRateLimiter authRateLimiter,
            ClientIpResolver clientIpResolver
    ) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
        this.currentUser = currentUser;
        this.authRateLimiter = authRateLimiter;
        this.clientIpResolver = clientIpResolver;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new account")
    @ApiResponses({
            @ApiResponse(responseCode = "400", description = "Invalid input"),
            @ApiResponse(responseCode = "409", description = "Username or email already exists")
    })
    public ResponseEntity<UserDto> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest
    ) {
        authRateLimiter.checkRegisterRequest(clientIpResolver.resolve(httpRequest));
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.register(request));
    }

    @PostMapping("/login")
    @Operation(summary = "Log in and set the auth cookie")
    @ApiResponse(responseCode = "401", description = "Invalid credentials")
    public ResponseEntity<UserDto> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        String clientIp = clientIpResolver.resolve(httpRequest);
        authRateLimiter.checkLoginRequest(clientIp);
        UserDto user;
        try {
            user = userService.authenticate(request);
        } catch (BadCredentialsException ex) {
            authRateLimiter.recordLoginFailure(clientIp, request.identifier());
            throw ex;
        }
        authRateLimiter.loginSucceeded(clientIp, request.identifier());
        String token = jwtService.generateToken(user.id());
        ResponseCookie cookie = buildAuthCookie(token, jwtService.getExpirationSeconds());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(user);
    }

    @PostMapping("/logout")
    @Operation(summary = "Clear the auth cookie")
    @ApiResponse(responseCode = "204", description = "No Content")
    public ResponseEntity<Void> logout() {
        ResponseCookie cleared = buildAuthCookie("", 0);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cleared.toString())
                .build();
    }

    @GetMapping("/me")
    @Operation(summary = "Get the authenticated user")
    @ApiResponse(responseCode = "401", description = "Not authenticated")
    public UserDto me() {
        return userService.getCurrentUser(currentUser.require().getId());
    }

    private ResponseCookie buildAuthCookie(String value, long maxAgeSeconds) {
        return ResponseCookie.from(JwtService.COOKIE_NAME, value)
                .httpOnly(true)
                .secure(appProperties.cookie().secure())
                .sameSite("Lax")
                .path("/")
                .maxAge(maxAgeSeconds)
                .build();
    }
}
