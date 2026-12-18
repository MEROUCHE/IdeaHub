package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class RateLimitIntegrationTest extends AbstractIntegrationTest {

    @Test
    void sixthBadLoginReturns429ProblemBodyAndCorrectLoginResetsCounter() throws Exception {
        registerAndExpectCreated("rl_login_user");

        for (int attempt = 0; attempt < 5; attempt++) {
            mockMvc.perform(login("rl_login_user", "wrong-password"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Invalid credentials"));
        }

        MvcResult limited = mockMvc.perform(login("rl_login_user", "wrong-password"))
                .andExpect(status().isTooManyRequests())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.title").value("Too Many Requests"))
                .andExpect(jsonPath("$.detail").value("Too many attempts. Please try again later."))
                .andReturn();

        long retryAfter = Long.parseLong(limited.getResponse().getHeader(HttpHeaders.RETRY_AFTER));
        assertThat(retryAfter).isBetween(1L, 900L);

        // A correct login still succeeds and clears the failure counter.
        mockMvc.perform(login("rl_login_user", "Password123!"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, org.hamcrest.Matchers.containsString("ideahub_token=")));

        for (int attempt = 0; attempt < 5; attempt++) {
            mockMvc.perform(login("rl_login_user", "wrong-password"))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(login("rl_login_user", "wrong-password"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void loginRequestsAreLimitedTo30PerIp() throws Exception {
        for (int request = 0; request < 30; request++) {
            mockMvc.perform(login("rl_missing_" + request, "wrong-password"))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(login("rl_missing_30", "wrong-password"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.detail").value("Too many attempts. Please try again later."));
    }

    @Test
    void registerRequestsAreLimitedTo5PerIpPerHour() throws Exception {
        mockMvc.perform(register("rl_register_limit", "rl_register_limit@example.com"))
                .andExpect(status().isCreated());

        for (int request = 2; request <= 5; request++) {
            mockMvc.perform(register("rl_register_limit", "rl_register_limit@example.com"))
                    .andExpect(status().isConflict());
        }

        MvcResult limited = mockMvc.perform(register("rl_register_limit", "rl_register_limit@example.com"))
                .andExpect(status().isTooManyRequests())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.title").value("Too Many Requests"))
                .andExpect(jsonPath("$.detail").value("Too many attempts. Please try again later."))
                .andReturn();

        long retryAfter = Long.parseLong(limited.getResponse().getHeader(HttpHeaders.RETRY_AFTER));
        assertThat(retryAfter).isBetween(1L, 3600L);
    }

    @Test
    void forwardedForIsIgnoredWhenTrustProxyIsFalse() throws Exception {
        for (int attempt = 0; attempt < 5; attempt++) {
            mockMvc.perform(login("rl_xff_user", "wrong-password")
                            .header("X-Forwarded-For", "198.51.100.1"))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(login("rl_xff_user", "wrong-password")
                        .header("X-Forwarded-For", "198.51.100.2"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void otherEndpointsAreNeverRateLimited() throws Exception {
        for (int request = 0; request < 35; request++) {
            mockMvc.perform(get("/api/ideas").contextPath("/api"))
                    .andExpect(status().isOk());
        }
    }

    private void registerAndExpectCreated(String username) throws Exception {
        mockMvc.perform(registerRequest(username, username + "@example.com", "Password123!"))
                .andExpect(status().isCreated());
    }

    private MockHttpServletRequestBuilder login(String identifier, String password) {
        return post("/api/auth/login").contextPath("/api")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "identifier": "%s",
                          "password": "%s"
                        }
                        """.formatted(identifier, password));
    }

    private MockHttpServletRequestBuilder register(String username, String email) {
        return registerRequest(username, email, "Password123!");
    }

    private MockHttpServletRequestBuilder registerRequest(String username, String email, String password) {
        return post("/api/auth/register").contextPath("/api")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "username": "%s",
                          "email": "%s",
                          "password": "%s"
                        }
                        """.formatted(username, email, password));
    }
}
