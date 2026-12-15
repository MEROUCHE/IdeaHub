package com.cscc.ideahub;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class AdminIdeaFilterIntegrationTest extends AbstractIntegrationTest {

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
    void statusAllReturnsEveryStatusAndDefaultReturnsOnlyPending() throws Exception {
        Cookie owner = registerAndLogin("filter_all", "filter_all@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long pending = createIdea(owner, "Pending idea");
        long approved = createIdea(owner, "Approved idea");
        approve(admin, approved);
        long rejected = createIdea(owner, "Rejected idea");
        reject(admin, rejected, "Not a fit");
        long archived = createIdea(owner, "Archived idea");
        approve(admin, archived);
        archive(admin, archived);

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "ALL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(4))
                .andExpect(jsonPath("$.content[*].status",
                        containsInAnyOrder("PENDING", "APPROVED", "REJECTED", "ARCHIVED")));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(pending))
                .andExpect(jsonPath("$.content[0].status").value("PENDING"));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "approved"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(approved));
    }

    @Test
    void unknownStatusReturnsBadRequest() throws Exception {
        Cookie admin = login("admin", ADMIN_PASSWORD);

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "BOGUS"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void searchMatchesTitleUsernameAndFullNameCaseInsensitively() throws Exception {
        Cookie owner = registerAndLogin("filter_owner", "filter_owner@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        setFullName(owner, "filter_owner", "Quincy Zephyr");
        createIdea(owner, "Solar Garden Project");

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("search", "solar garden"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Solar Garden Project"));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("search", "FILTER_OWNER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].author.username").value("filter_owner"));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("search", "quincy ZEPHYR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].author.fullName").value("Quincy Zephyr"));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("search", "no-such-idea"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.content.length()").value(0));
    }

    @Test
    void searchCombinesWithStatusFilter() throws Exception {
        Cookie owner = registerAndLogin("filter_combo", "filter_combo@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long pending = createIdea(owner, "Alpha pending idea");
        long approved = createIdea(owner, "Alpha approved idea");
        approve(admin, approved);

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "APPROVED").param("search", "alpha"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(approved));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "PENDING").param("search", "alpha"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(pending));
    }

    @Test
    void percentAndUnderscoreAreMatchedLiterally() throws Exception {
        Cookie owner = registerAndLogin("literalowner", "literalowner@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long percent = createIdea(owner, "100% Renewable");
        createIdea(owner, "Battery_Storage");
        createIdea(owner, "Plain title");

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("search", "%"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(percent));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("search", "_"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Battery_Storage"));
    }

    @Test
    void blankSearchIsIgnored() throws Exception {
        Cookie owner = registerAndLogin("filter_blank", "filter_blank@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        createIdea(owner, "First blank idea");
        createIdea(owner, "Second blank idea");

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "ALL").param("search", "   "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void pendingIsOldestFirstAndAllIsUpdatedAtDescending() throws Exception {
        Cookie owner = registerAndLogin("filter_order", "filter_order@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long first = createIdea(owner, "Ordering first");
        Thread.sleep(20);
        long second = createIdea(owner, "Ordering second");

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.content[1].id").value(second));

        Thread.sleep(20);
        approve(admin, first);

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "ALL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.content[0].status").value("APPROVED"))
                .andExpect(jsonPath("$.content[1].id").value(second))
                .andExpect(jsonPath("$.content[1].status").value("PENDING"));
    }

    @Test
    void visitorGetsUnauthorizedAndMemberGetsForbidden() throws Exception {
        Cookie member = registerAndLogin("filter_member", "filter_member@example.com");

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
    }

    private void setFullName(Cookie cookie, String username, String fullName) throws Exception {
        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "fullName": "%s"
                                }
                                """.formatted(username, fullName)))
                .andExpect(status().isOk());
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

    private void reject(Cookie admin, long ideaId, String reason) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "%s"}
                                """.formatted(reason)))
                .andExpect(status().isOk());
    }

    private void archive(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }
}
