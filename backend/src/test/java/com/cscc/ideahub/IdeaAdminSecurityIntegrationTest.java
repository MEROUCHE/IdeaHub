package com.cscc.ideahub;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.idea.entity.Idea;
import com.cscc.ideahub.idea.repository.IdeaRepository;
import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.entity.User;
import com.cscc.ideahub.user.repository.UserRepository;
import com.cscc.ideahub.vote.entity.Vote;
import com.cscc.ideahub.vote.repository.VoteRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class IdeaAdminSecurityIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String MEMBER_PASSWORD = "Password123!";
    private static final String VALID_DESCRIPTION = "A detailed description that satisfies the validation minimum length.";
    private static final long MISSING_ID = 999_999L;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private IdeaRepository ideaRepository;

    @Autowired
    private VoteRepository voteRepository;

    @BeforeEach
    void cleanNonAdminUsers() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
    }

    @Test
    void visitorGetsUnauthorizedOnMemberAndAdminEndpoints() throws Exception {
        String body = ideaJson("Visitor attempt", VALID_DESCRIPTION, "PROJECT");
        String rejectBody = """
                {"reason": "Visitor attempt"}
                """;

        mockMvc.perform(post("/api/ideas").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/ideas/" + MISSING_ID).contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/ideas/" + MISSING_ID).contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/me/ideas").contextPath("/api"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/approve").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/reject").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON).content(rejectBody))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/pin").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/unpin").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/archive").contextPath("/api"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void memberGetsForbiddenOnEveryAdminEndpoint() throws Exception {
        Cookie member = registerAndLogin("adminsec_member", "adminsec_member@example.com");

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/approve").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/reject").contextPath("/api").cookie(member)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"reason": "Member attempt"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/pin").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/unpin").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/archive").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminListDefaultsToPendingSortsOtherStatusesAndValidatesParams() throws Exception {
        Cookie owner = registerAndLogin("adminsec_list", "adminsec_list@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long pendingOld = createIdea(owner, "Pending old");
        Thread.sleep(15);
        long pendingNew = createIdea(owner, "Pending new");
        long approvedOld = createIdea(owner, "Approved old");
        approve(admin, approvedOld);
        Thread.sleep(15);
        long approvedNew = createIdea(owner, "Approved new");
        approve(admin, approvedNew);
        Thread.sleep(15);
        pin(admin, approvedOld);

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(pendingOld))
                .andExpect(jsonPath("$.content[0].status").value("PENDING"))
                .andExpect(jsonPath("$.content[1].id").value(pendingNew));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "APPROVED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(approvedOld))
                .andExpect(jsonPath("$.content[1].id").value(approvedNew));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "NOPE"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("page", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("size", "51"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminSummaryJsonHasExpectedFieldsAndNoAuthorEmail() throws Exception {
        Cookie owner = registerAndLogin("adminsec_json", "adminsec_json@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Rejected summary idea");
        reject(admin, ideaId, "Not a good fit");

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "REJECTED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(ideaId))
                .andExpect(jsonPath("$.content[0].title").value("Rejected summary idea"))
                .andExpect(jsonPath("$.content[0].category").value("PROJECT"))
                .andExpect(jsonPath("$.content[0].status").value("REJECTED"))
                .andExpect(jsonPath("$.content[0].isFeatured").value(false))
                .andExpect(jsonPath("$.content[0].rejectionReason").value("Not a good fit"))
                .andExpect(jsonPath("$.content[0].author.username").value("adminsec_json"))
                .andExpect(jsonPath("$.content[0].author.email").doesNotExist())
                .andExpect(jsonPath("$.content[0].createdAt").isNotEmpty())
                .andExpect(jsonPath("$.content[0].publishedAt").isEmpty())
                .andExpect(jsonPath("$.content[0].updatedAt").isNotEmpty())
                .andExpect(jsonPath("$.content[0].voteCount").value(0))
                .andExpect(jsonPath("$.content[0].commentCount").value(0));
    }

    @Test
    void adminActionsOnMissingIdeasReturnNotFoundAndDoubleApproveConflicts() throws Exception {
        Cookie admin = login("admin", ADMIN_PASSWORD);

        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"reason": "Missing idea"}
                                """))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/unpin").contextPath("/api").cookie(admin))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/admin/ideas/" + MISSING_ID + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isNotFound());

        Cookie owner = registerAndLogin("adminsec_double", "adminsec_double@example.com");
        long ideaId = createIdea(owner, "Double approve idea");
        approve(admin, ideaId);

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isConflict());
    }

    @Test
    void myIdeasReturnsOnlyCallerIdeasEveryStatusNewestFirst() throws Exception {
        Cookie owner = registerAndLogin("adminsec_my", "adminsec_my@example.com");
        Cookie other = registerAndLogin("adminsec_other", "adminsec_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long pending = createIdea(owner, "My pending");
        Thread.sleep(15);
        long approved = createIdea(owner, "My approved");
        approve(admin, approved);
        Thread.sleep(15);
        long rejected = createIdea(owner, "My rejected");
        reject(admin, rejected, "Needs work");
        Thread.sleep(15);
        long archived = createIdea(owner, "My archived");
        approve(admin, archived);
        archive(admin, archived);

        long otherIdea = createIdea(other, "Someone else's idea");
        approve(admin, otherIdea);

        mockMvc.perform(get("/api/me/ideas").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(4))
                .andExpect(jsonPath("$.content[0].id").value(archived))
                .andExpect(jsonPath("$.content[0].status").value("ARCHIVED"))
                .andExpect(jsonPath("$.content[1].id").value(rejected))
                .andExpect(jsonPath("$.content[2].id").value(approved))
                .andExpect(jsonPath("$.content[3].id").value(pending))
                .andExpect(jsonPath("$.content[3].status").value("PENDING"));

        mockMvc.perform(get("/api/me/ideas").contextPath("/api").cookie(owner)
                        .param("status", "APPROVED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(approved));
        mockMvc.perform(get("/api/me/ideas").contextPath("/api").cookie(owner)
                        .param("status", "ARCHIVED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(archived));
    }

    @Test
    void rejectionReasonIsVisibleOnlyToOwnerAndAdmin() throws Exception {
        Cookie owner = registerAndLogin("adminsec_reason", "adminsec_reason@example.com");
        Cookie other = registerAndLogin("adminsec_reason_other", "adminsec_reason_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long rejected = createIdea(owner, "Rejected for a reason");
        reject(admin, rejected, "Please add more detail");

        mockMvc.perform(get("/api/ideas/" + rejected).contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rejectionReason").value("Please add more detail"));
        mockMvc.perform(get("/api/ideas/" + rejected).contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rejectionReason").value("Please add more detail"));
        mockMvc.perform(get("/api/ideas/" + rejected).contextPath("/api"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/ideas/" + rejected).contextPath("/api").cookie(other))
                .andExpect(status().isNotFound());

        long approved = createIdea(owner, "Approved without reason");
        approve(admin, approved);

        mockMvc.perform(get("/api/ideas/" + approved).contextPath("/api").cookie(other))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rejectionReason").isEmpty());
        mockMvc.perform(get("/api/ideas/" + approved).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rejectionReason").isEmpty());
    }

    @Test
    void registeringWithAdminRoleStillCreatesMember() throws Exception {
        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "adminsec_role",
                                  "email": "adminsec_role@example.com",
                                  "password": "%s",
                                  "role": "ADMIN"
                                }
                                """.formatted(MEMBER_PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("MEMBER"));

        Cookie member = login("adminsec_role", MEMBER_PASSWORD);
        mockMvc.perform(get("/api/auth/me").contextPath("/api").cookie(member))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("MEMBER"));
        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
    }

    @Test
    void acceptanceScenariosFiveAndSixEndToEnd() throws Exception {
        Cookie author = registerAndLogin("adminsec_accept", "adminsec_accept@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long submitted = createIdea(author, "Acceptance rejection");
        mockMvc.perform(post("/api/admin/ideas/" + submitted + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/admin/ideas/" + submitted + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"reason": "Explain the community benefit"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));
        mockMvc.perform(get("/api/me/ideas").contextPath("/api").cookie(author))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].status").value("REJECTED"))
                .andExpect(jsonPath("$.content[0].rejectionReason").value("Explain the community benefit"));

        long pinned = createIdea(author, "Pinned despite fewer votes");
        approve(admin, pinned);
        pin(admin, pinned);
        Thread.sleep(15);
        long regular = createIdea(author, "Regular with more votes");
        approve(admin, regular);

        registerAndLogin("adminsec_voter", "adminsec_voter@example.com");
        User voterUser = userRepository.findByUsernameIgnoreCase("adminsec_voter").orElseThrow();
        Idea regularIdea = ideaRepository.findById(regular).orElseThrow();
        voteRepository.save(new Vote(voterUser, regularIdea));

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(pinned))
                .andExpect(jsonPath("$.content[0].isFeatured").value(true))
                .andExpect(jsonPath("$.content[0].voteCount").value(0))
                .andExpect(jsonPath("$.content[1].id").value(regular))
                .andExpect(jsonPath("$.content[1].isFeatured").value(false))
                .andExpect(jsonPath("$.content[1].voteCount").value(1));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("sort", "popular"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(pinned));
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
                        .content(ideaJson(title, VALID_DESCRIPTION, "PROJECT")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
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

    private void pin(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void archive(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private static String ideaJson(String title, String description, String category) {
        return """
                {
                  "title": "%s",
                  "description": "%s",
                  "category": "%s"
                }
                """.formatted(title, description, category);
    }
}
