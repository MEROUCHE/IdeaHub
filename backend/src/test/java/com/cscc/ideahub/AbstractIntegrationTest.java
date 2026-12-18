package com.cscc.ideahub;

import com.cscc.ideahub.ratelimit.AuthRateLimiter;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
public abstract class AbstractIntegrationTest {

    protected static final Path AVATAR_DIR = createAvatarDir();

    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16")
            .withDatabaseName("ideahub_test")
            .withUsername("ideahub")
            .withPassword("ideahub");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("app.jwt.secret", () -> "test-only-ideahub-jwt-secret-key-minimum-32-chars");
        registry.add("app.admin.username", () -> "admin");
        registry.add("app.admin.email", () -> "admin@ideahub.test");
        registry.add("app.admin.password", () -> "test-admin-password-123");
        registry.add("app.avatar.dir", () -> AVATAR_DIR.toString());
    }

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    private AuthRateLimiter authRateLimiter;

    @BeforeEach
    void resetRateLimits() {
        authRateLimiter.clearAll();
    }

    private static Path createAvatarDir() {
        try {
            return Files.createTempDirectory("ideahub-avatars");
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
