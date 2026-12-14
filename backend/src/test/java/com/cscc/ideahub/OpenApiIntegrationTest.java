package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class OpenApiIntegrationTest extends AbstractIntegrationTest {

    private static final List<String> PATHS = List.of(
            "/auth/register",
            "/auth/login",
            "/auth/logout",
            "/auth/me",
            "/profile",
            "/profile/avatar",
            "/users/{id}",
            "/users/{id}/avatar",
            "/ideas",
            "/ideas/{id}",
            "/ideas/{id}/comments",
            "/me/ideas",
            "/ideas/{id}/vote",
            "/comments/{id}",
            "/admin/ideas",
            "/admin/ideas/{id}/approve",
            "/admin/ideas/{id}/reject",
            "/admin/ideas/{id}/pin",
            "/admin/ideas/{id}/unpin",
            "/admin/ideas/{id}/archive",
            "/admin/comments",
            "/admin/stats"
    );

    @Test
    void apiDocsArePublicAndContainEveryPlannedPath() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/v3/api-docs").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("IdeaHub API"))
                .andExpect(jsonPath("$.info.version").value("1.0"))
                .andExpect(jsonPath("$.components.securitySchemes.ideahub_token.type").value("apiKey"))
                .andExpect(jsonPath("$.components.securitySchemes.ideahub_token.in").value("cookie"))
                .andReturn();

        String body = result.getResponse().getContentAsString();
        Map<String, Object> documentedPaths = JsonPath.read(body, "$.paths");

        assertThat(documentedPaths.keySet()).containsAll(PATHS);
        assertThat(body).doesNotContain("passwordHash");
    }
}
