package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.entity.Role;
import com.cscc.ideahub.entity.User;
import com.cscc.ideahub.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class AccountsIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanNonAdminUsers() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
    }

    @Test
    void registerSucceedsWithoutAutoLoginAndIgnoresRole() throws Exception {
        String body = """
                {
                  "username": "Alice_Dev",
                  "email": "Alice@CSCC.org",
                  "password": "StrongPassword123",
                  "fullName": "  Alice Developer  ",
                  "role": "ADMIN"
                }
                """;

        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(header().doesNotExist(HttpHeaders.SET_COOKIE))
                .andExpect(jsonPath("$.username").value("Alice_Dev"))
                .andExpect(jsonPath("$.email").value("alice@cscc.org"))
                .andExpect(jsonPath("$.fullName").value("Alice Developer"))
                .andExpect(jsonPath("$.role").value("MEMBER"));

        User saved = userRepository.findByUsernameIgnoreCase("alice_dev").orElseThrow();
        assertThat(saved.getRole()).isEqualTo(Role.MEMBER);
        assertThat(saved.getUsername()).isEqualTo("Alice_Dev");
        assertThat(saved.getEmail()).isEqualTo("alice@cscc.org");
    }

    @Test
    void registerDuplicateUsernameOrEmailReturns409NamingField() throws Exception {
        registerMember("bob_user", "bob@example.com", "Password123!");

        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "BOB_USER",
                                  "email": "other@example.com",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail", containsString("Username")));

        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "other_user",
                                  "email": "BOB@EXAMPLE.COM",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail", containsString("Email")));
    }

    @Test
    void loginByUsernameAndEmailSucceedsAndNeverTrimsPassword() throws Exception {
        registerMember("charlie", "charlie@example.com", " secret1234 ");

        // Trimmed version of password must fail
        mockMvc.perform(post("/api/auth/login").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "charlie",
                                  "password": "secret1234"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.detail").value("Invalid credentials"));

        // Login by username (case-insensitive) with exact untrimmed password
        MvcResult usernameLogin = mockMvc.perform(post("/api/auth/login").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "CHARLIE",
                                  "password": " secret1234 "
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("ideahub_token=")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("HttpOnly")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("SameSite=Lax")))
                .andExpect(jsonPath("$.username").value("charlie"))
                .andReturn();

        Cookie cookie = usernameLogin.getResponse().getCookie("ideahub_token");
        assertThat(cookie).isNotNull();

        mockMvc.perform(get("/api/auth/me").contextPath("/api").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("charlie"))
                .andExpect(jsonPath("$.email").value("charlie@example.com"));

        // Login by email (case-insensitive)
        mockMvc.perform(post("/api/auth/login").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "CHARLIE@EXAMPLE.COM",
                                  "password": " secret1234 "
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("charlie"));
    }

    @Test
    void wrongPasswordOrUnknownUserReturnsGeneric401() throws Exception {
        registerMember("diana", "diana@example.com", "Password123!");

        mockMvc.perform(post("/api/auth/login").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "diana",
                                  "password": "WrongPassword"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Invalid credentials"));

        mockMvc.perform(post("/api/auth/login").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "unknown_user",
                                  "password": "WrongPassword"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Invalid credentials"));
    }

    @Test
    void profileGetUpdateClearAndValidation() throws Exception {
        registerMember("eric", "eric@example.com", "Password123!");
        registerMember("taken_name", "taken@example.com", "Password123!");
        Cookie cookie = loginAndGetCookie("eric", "Password123!");

        mockMvc.perform(get("/api/profile").contextPath("/api").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("eric"))
                .andExpect(jsonPath("$.bio").isEmpty())
                .andExpect(jsonPath("$.createdAt").isNotEmpty());

        // Update profile with valid https avatarUrl
        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "Eric_Updated",
                                  "fullName": "Eric Example",
                                  "bio": "Building cool stuff",
                                  "avatarUrl": "https://cdn.example.com/avatar.png"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("Eric_Updated"))
                .andExpect(jsonPath("$.fullName").value("Eric Example"))
                .andExpect(jsonPath("$.bio").value("Building cool stuff"))
                .andExpect(jsonPath("$.avatarUrl").value("https://cdn.example.com/avatar.png"));

        // Blank values clear fullName, bio, and avatarUrl
        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "Eric_Updated",
                                  "fullName": "   ",
                                  "bio": "",
                                  "avatarUrl": null
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").isEmpty())
                .andExpect(jsonPath("$.bio").isEmpty())
                .andExpect(jsonPath("$.avatarUrl").isEmpty());

        // Non-https avatarUrl returns 400 with field error
        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "Eric_Updated",
                                  "avatarUrl": "http://insecure.example.com/a.png"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.avatarUrl").isNotEmpty());

        // Duplicate username returns 409
        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "TAKEN_NAME"
                                }
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void logoutClearsCookieAndSecurityRulesEnforce401And403() throws Exception {
        // Admin is seeded at startup and can log in
        Cookie adminCookie = loginAndGetCookie("admin", "test-admin-password-123");
        mockMvc.perform(get("/api/auth/me").contextPath("/api").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));

        // Visitor gets 401 on member and admin endpoints
        mockMvc.perform(get("/api/auth/me").contextPath("/api"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        // Member gets 403 on /admin/**
        registerMember("member1", "member1@example.com", "Password123!");
        Cookie memberCookie = loginAndGetCookie("member1", "Password123!");
        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(memberCookie))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.title").value("Forbidden"));

        // Logout clears cookie
        mockMvc.perform(post("/api/auth/logout").contextPath("/api").cookie(memberCookie))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));
    }

    private void registerMember(String username, String email, String password) throws Exception {
        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(username, email, password)))
                .andExpect(status().isCreated());
    }

    private Cookie loginAndGetCookie(String identifier, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "%s",
                                  "password": "%s"
                                }
                                """.formatted(identifier, password)))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("ideahub_token");
    }
}
