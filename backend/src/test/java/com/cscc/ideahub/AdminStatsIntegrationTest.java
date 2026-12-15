package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class AdminStatsIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String MEMBER_PASSWORD = "Password123!";
    private static final String VALID_DESCRIPTION = "A detailed description that satisfies the validation minimum length.";

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanNonAdminUsers() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
    }

    @Test
    void visitorGetsUnauthorizedMemberGetsForbiddenAdminGetsOk() throws Exception {
        Cookie member = registerAndLogin("stats_access", "stats_access@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        mockMvc.perform(get("/api/admin/stats").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/stats").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/stats").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    @Test
    void statsReportExactCountsAndTrackChanges() throws Exception {
        Cookie admin = login("admin", ADMIN_PASSWORD);
        Stats baseline = fetchStats(admin);

        Cookie member = registerAndLogin("stats_member", "stats_member@example.com");
        Stats afterRegister = fetchStats(admin);
        assertThat(afterRegister.members()).isEqualTo(baseline.members() + 1);
        assertThat(afterRegister.pendingIdeas()).isEqualTo(baseline.pendingIdeas());
        assertThat(afterRegister.publishedIdeas()).isEqualTo(baseline.publishedIdeas());
        assertThat(afterRegister.totalVotes()).isEqualTo(baseline.totalVotes());

        long ideaId = createIdea(member, "Stats idea");
        Stats afterCreate = fetchStats(admin);
        assertThat(afterCreate.pendingIdeas()).isEqualTo(baseline.pendingIdeas() + 1);
        assertThat(afterCreate.publishedIdeas()).isEqualTo(baseline.publishedIdeas());
        assertThat(afterCreate.members()).isEqualTo(baseline.members() + 1);
        assertThat(afterCreate.totalVotes()).isEqualTo(baseline.totalVotes());

        approve(admin, ideaId);
        Stats afterApprove = fetchStats(admin);
        assertThat(afterApprove.pendingIdeas()).isEqualTo(baseline.pendingIdeas());
        assertThat(afterApprove.publishedIdeas()).isEqualTo(baseline.publishedIdeas() + 1);
        assertThat(afterApprove.members()).isEqualTo(baseline.members() + 1);
        assertThat(afterApprove.totalVotes()).isEqualTo(baseline.totalVotes());

        vote(member, ideaId);
        Stats afterVote = fetchStats(admin);
        assertThat(afterVote.pendingIdeas()).isEqualTo(baseline.pendingIdeas());
        assertThat(afterVote.publishedIdeas()).isEqualTo(baseline.publishedIdeas() + 1);
        assertThat(afterVote.members()).isEqualTo(baseline.members() + 1);
        assertThat(afterVote.totalVotes()).isEqualTo(baseline.totalVotes() + 1);
    }

    private Stats fetchStats(Cookie admin) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/admin/stats").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andReturn();
        Map<String, Object> body = JsonPath.read(result.getResponse().getContentAsString(), "$");
        assertThat(body.keySet())
                .containsExactlyInAnyOrder("pendingIdeas", "publishedIdeas", "members", "totalVotes");
        return new Stats(
                ((Number) body.get("pendingIdeas")).longValue(),
                ((Number) body.get("publishedIdeas")).longValue(),
                ((Number) body.get("members")).longValue(),
                ((Number) body.get("totalVotes")).longValue()
        );
    }

    private Cookie registerAndLogin(String username, String email) throws Exception {
        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(username, email, MEMBER_PASSWORD)))
                .andExpect(status().isCreated());
        return login(username, MEMBER_PASSWORD);
    }

    private Cookie login(String identifier, String password) throws Exception {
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

    private long createIdea(Cookie owner, String title) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/ideas").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "description": "%s",
                                  "category": "PROJECT"
                                }
                                """.formatted(title, VALID_DESCRIPTION)))
                .andExpect(status().isCreated())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }

    private void approve(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void vote(Cookie member, long ideaId) throws Exception {
        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(member))
                .andExpect(status().isOk());
    }

    private record Stats(long pendingIdeas, long publishedIdeas, long members, long totalVotes) {
    }
}
