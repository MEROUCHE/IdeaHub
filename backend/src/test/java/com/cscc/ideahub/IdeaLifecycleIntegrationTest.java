package com.cscc.ideahub;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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

class IdeaLifecycleIntegrationTest extends AbstractIntegrationTest {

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
    void memberCreatesPendingIdea() throws Exception {
        Cookie owner = registerAndLogin("lc_create", "lc_create@example.com");

        mockMvc.perform(post("/api/ideas").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ideaJson("Community workshop", VALID_DESCRIPTION, "PROJECT")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.title").value("Community workshop"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.category").value("PROJECT"))
                .andExpect(jsonPath("$.author.username").value("lc_create"))
                .andExpect(jsonPath("$.isFeatured").value(false))
                .andExpect(jsonPath("$.publishedAt").isEmpty());
    }

    @Test
    void adminApprovesPendingIdeaAndSetsPublishedAt() throws Exception {
        Cookie owner = registerAndLogin("lc_approve", "lc_approve@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Approve this idea");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.publishedAt").isNotEmpty());

        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.publishedAt").isNotEmpty());
    }

    @Test
    void adminRejectsIdeaWithReasonVisibleToOwner() throws Exception {
        Cookie owner = registerAndLogin("lc_reject", "lc_reject@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Reject this idea");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "Off-topic for this community"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.rejectionReason").value("Off-topic for this community"));

        mockMvc.perform(get("/api/me/ideas").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(ideaId))
                .andExpect(jsonPath("$.content[0].status").value("REJECTED"))
                .andExpect(jsonPath("$.content[0].rejectionReason").value("Off-topic for this community"));
    }

    @Test
    void rejectWithBlankOrMissingReasonReturnsBadRequest() throws Exception {
        Cookie owner = registerAndLogin("lc_reject_blank", "lc_reject_blank@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Reject me twice");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "   "}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.reason").isNotEmpty());

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.reason").isNotEmpty());
    }

    @Test
    void ownerEditOfRejectedIdeaResubmitsAsPendingAndClearsReason() throws Exception {
        Cookie owner = registerAndLogin("lc_resubmit", "lc_resubmit@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Original title");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "Needs more detail"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/ideas/" + ideaId).contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ideaJson("Improved title", "Now with a much clearer and longer description.", "EVENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.rejectionReason").isEmpty());
    }

    @Test
    void ownerEditOfApprovedIdeaResubmitsAsPendingAndUnfeaturesIt() throws Exception {
        Cookie owner = registerAndLogin("lc_edit_approved", "lc_edit_approved@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Approved then edited");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isFeatured").value(true));

        mockMvc.perform(put("/api/ideas/" + ideaId).contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ideaJson("Edited after approval", VALID_DESCRIPTION, "EDUCATION")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.isFeatured").value(false));
    }

    @Test
    void pinAndUnpinFollowApprovalRules() throws Exception {
        Cookie owner = registerAndLogin("lc_pin", "lc_pin@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Pin lifecycle");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isFeatured").value(true));
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isFeatured").value(true));

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/unpin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isFeatured").value(false));
    }

    @Test
    void archiveRequiresApprovedIdea() throws Exception {
        Cookie owner = registerAndLogin("lc_archive", "lc_archive@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long pendingId = createIdea(owner, "Pending archive");
        long approvedId = createIdea(owner, "Approved archive");

        mockMvc.perform(post("/api/admin/ideas/" + pendingId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/admin/ideas/" + approvedId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/admin/ideas/" + approvedId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARCHIVED"))
                .andExpect(jsonPath("$.isFeatured").value(false));
    }

    @Test
    void ownerCannotEditArchivedIdea() throws Exception {
        Cookie owner = registerAndLogin("lc_edit_archived", "lc_edit_archived@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Archived edit");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/ideas/" + ideaId).contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ideaJson("Cannot change", VALID_DESCRIPTION, "OTHER")))
                .andExpect(status().isConflict());
    }

    @Test
    void ownerDeletingPendingIdeaRemovesIt() throws Exception {
        Cookie owner = registerAndLogin("lc_delete_pending", "lc_delete_pending@example.com");
        long ideaId = createIdea(owner, "Delete pending");

        mockMvc.perform(delete("/api/ideas/" + ideaId).contextPath("/api").cookie(owner))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/me/ideas").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.content").isEmpty());
        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api").cookie(owner))
                .andExpect(status().isNotFound());
    }

    @Test
    void ownerDeletingApprovedIdeaArchivesIt() throws Exception {
        Cookie owner = registerAndLogin("lc_delete_approved", "lc_delete_approved@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Delete approved");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/ideas/" + ideaId).contextPath("/api").cookie(owner))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/me/ideas").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(ideaId))
                .andExpect(jsonPath("$.content[0].status").value("ARCHIVED"));
        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isNotFound());
    }

    @Test
    void ownerDeletingArchivedIdeaFailsWithConflict() throws Exception {
        Cookie owner = registerAndLogin("lc_delete_archived", "lc_delete_archived@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Delete archived");

        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/ideas/" + ideaId).contextPath("/api").cookie(owner))
                .andExpect(status().isConflict());
    }

    @Test
    void nonOwnerEditPermissionsDistinguishForbiddenFromNotFound() throws Exception {
        Cookie owner = registerAndLogin("lc_owner", "lc_owner@example.com");
        Cookie other = registerAndLogin("lc_other", "lc_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long approvedId = createIdea(owner, "Approved permissions");
        long pendingId = createIdea(owner, "Pending permissions");

        mockMvc.perform(post("/api/admin/ideas/" + approvedId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/ideas/" + approvedId).contextPath("/api").cookie(other)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ideaJson("Hijacked title", VALID_DESCRIPTION, "OTHER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/ideas/" + pendingId).contextPath("/api").cookie(other)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ideaJson("Hidden title", VALID_DESCRIPTION, "OTHER")))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/ideas/" + approvedId).contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ideaJson("Admin title", VALID_DESCRIPTION, "OTHER")))
                .andExpect(status().isForbidden());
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
