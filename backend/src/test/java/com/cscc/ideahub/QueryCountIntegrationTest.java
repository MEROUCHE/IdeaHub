package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManagerFactory;
import jakarta.servlet.http.Cookie;
import java.util.List;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class QueryCountIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String DESCRIPTION = "A detailed description that satisfies the validation minimum length.";

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private Statistics statistics;

    @BeforeEach
    void setUp() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
        statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
    }

    @Test
    void listEndpointsKeepStatementCountsConstant() throws Exception {
        Cookie owner = registerAndLogin("count_owner", "count_owner@example.com");
        Cookie member = registerAndLogin("count_member", "count_member@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long approvedId = createIdea(owner, "Approved community idea", "PROJECT");
        long pendingId = createIdea(owner, "Pending community idea", "EVENT");
        long rejectedId = createIdea(owner, "Rejected community idea", "EDUCATION");
        long archivedId = createIdea(owner, "Archived community idea", "OTHER");
        reject(admin, rejectedId);
        approve(admin, archivedId);
        archive(admin, archivedId);
        approve(admin, approvedId);

        addComment(owner, approvedId, "First comment");
        addComment(member, approvedId, "Second comment");
        vote(owner, approvedId);
        vote(member, approvedId);

        long ownerId = ((Number) JsonPath.read(
                mockMvc.perform(get("/api/auth/me").contextPath("/api").cookie(owner))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // Warm-up request, then measure every listed endpoint.
        mockMvc.perform(get("/api/ideas").contextPath("/api")).andExpect(status().isOk());

        assertStatementBound("GET /ideas default", get("/api/ideas"), 2);
        assertStatementBound("GET /ideas search", get("/api/ideas").param("search", "community"), 2);
        assertStatementBound("GET /ideas category", get("/api/ideas").param("category", "PROJECT"), 2);
        assertStatementBound("GET /ideas sort=popular", get("/api/ideas").param("sort", "popular"), 2);
        assertStatementBound("GET /ideas authorId", get("/api/ideas").param("authorId", String.valueOf(ownerId)), 2);
        assertStatementBound("GET /ideas page size 50",
                get("/api/ideas").param("page", "1").param("size", "50"), 2);
        assertStatementBound("GET /ideas viewer-scoped", get("/api/ideas").cookie(member), 3);
        assertStatementBound("GET /ideas/{id}", get("/api/ideas/" + approvedId), 2);
        assertStatementBound("GET /ideas/{id}/comments", get("/api/ideas/" + approvedId + "/comments"), 3);
        assertStatementBound("GET /me/ideas", get("/api/me/ideas").cookie(owner), 3);
        for (String status : List.of("PENDING", "APPROVED", "REJECTED", "ARCHIVED", "ALL")) {
            assertStatementBound("GET /admin/ideas status=" + status,
                    get("/api/admin/ideas").cookie(admin).param("status", status), 3);
        }
        assertStatementBound("GET /admin/ideas search",
                get("/api/admin/ideas").cookie(admin).param("status", "ALL").param("search", "community"), 3);
        assertStatementBound("GET /admin/comments", get("/api/admin/comments").cookie(admin), 3);
        assertStatementBound("GET /admin/comments page size 50",
                get("/api/admin/comments").cookie(admin).param("page", "1").param("size", "50"), 3);
        assertStatementBound("GET /admin/stats", get("/api/admin/stats").cookie(admin), 5);
        assertStatementBound("GET /users/{id}", get("/api/users/" + ownerId), 3);
    }

    private void assertStatementBound(String label, MockHttpServletRequestBuilder request, long maxStatements)
            throws Exception {
        statistics.clear();
        mockMvc.perform(request.contextPath("/api")).andExpect(status().isOk());
        long statements = statistics.getPrepareStatementCount();
        assertThat(statements)
                .as("%s executed %d SQL statements", label, statements)
                .isLessThanOrEqualTo(maxStatements);
    }

    private long createIdea(Cookie owner, String title, String category) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/ideas").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "description": "%s",
                                  "category": "%s"
                                }
                                """.formatted(title, DESCRIPTION, category)))
                .andExpect(status().isCreated())
                .andReturn();
        return ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
    }

    private void approve(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void reject(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Not aligned with categories\"}"))
                .andExpect(status().isOk());
    }

    private void archive(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void addComment(Cookie author, long ideaId, String content) throws Exception {
        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(author)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"" + content + "\"}"))
                .andExpect(status().isCreated());
    }

    private void vote(Cookie voter, long ideaId) throws Exception {
        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(voter))
                .andExpect(status().isOk());
    }

    private Cookie registerAndLogin(String username, String email) throws Exception {
        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "Password123!"
                                }
                                """.formatted(username, email)))
                .andExpect(status().isCreated());
        return login(username, "Password123!");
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
        Cookie cookie = result.getResponse().getCookie("ideahub_token");
        if (cookie == null) {
            throw new IllegalStateException("login failed: " + result.getResponse().getContentAsString());
        }
        return cookie;
    }
}
