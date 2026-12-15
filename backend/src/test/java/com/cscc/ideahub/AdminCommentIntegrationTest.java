package com.cscc.ideahub;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

class AdminCommentIntegrationTest extends AbstractIntegrationTest {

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
    void visitorGetsUnauthorizedMemberForbiddenAdminOk() throws Exception {
        Cookie member = registerAndLogin("admincomment_security", "admincomment_security@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        mockMvc.perform(get("/api/admin/comments").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(member))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    @Test
    void commentsAreNewestFirstPaginatedAndInvalidParamsRejected() throws Exception {
        Cookie owner = registerAndLogin("admincomment_paging", "admincomment_paging@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Paging comment idea");
        approve(admin, ideaId);

        long first = createComment(owner, ideaId, "First comment");
        Thread.sleep(15);
        long second = createComment(owner, ideaId, "Second comment");
        Thread.sleep(15);
        long third = createComment(owner, ideaId, "Third comment");

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[0].id").value(third))
                .andExpect(jsonPath("$.content[1].id").value(second))
                .andExpect(jsonPath("$.content[2].id").value(first));

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin)
                        .param("page", "0").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content[0].id").value(third))
                .andExpect(jsonPath("$.content[1].id").value(second));
        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin)
                        .param("page", "1").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].id").value(first));

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin)
                        .param("page", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin)
                        .param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin)
                        .param("size", "51"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void itemsExposeIdeaAndAuthorWithoutEmail() throws Exception {
        Cookie owner = registerAndLogin("admincomment_fields", "admincomment_fields@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Field shape comment idea");
        approve(admin, ideaId);
        createComment(owner, ideaId, "Field shape comment");

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").isNumber())
                .andExpect(jsonPath("$.content[0].content").value("Field shape comment"))
                .andExpect(jsonPath("$.content[0].author.id").isNumber())
                .andExpect(jsonPath("$.content[0].author.username").value("admincomment_fields"))
                .andExpect(jsonPath("$.content[0].author.email").doesNotExist())
                .andExpect(jsonPath("$.content[0].author.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.content[0].ideaId").value(ideaId))
                .andExpect(jsonPath("$.content[0].ideaTitle").value("Field shape comment idea"))
                .andExpect(jsonPath("$.content[0].ideaStatus").value("APPROVED"))
                .andExpect(jsonPath("$.content[0].createdAt").isNotEmpty())
                .andExpect(jsonPath("$.content[0].updatedAt").isNotEmpty());
    }

    @Test
    void archivedAndApprovedIdeaCommentsBothAppear() throws Exception {
        Cookie owner = registerAndLogin("admincomment_status", "admincomment_status@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long approvedIdea = createIdea(owner, "Approved comment idea");
        approve(admin, approvedIdea);
        long archivedIdea = createIdea(owner, "Archived comment idea");
        approve(admin, archivedIdea);

        long approvedComment = createComment(owner, approvedIdea, "Comment on approved idea");
        Thread.sleep(15);
        long archivedComment = createComment(owner, archivedIdea, "Comment on archived idea");
        archive(admin, archivedIdea);

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(archivedComment))
                .andExpect(jsonPath("$.content[0].ideaId").value(archivedIdea))
                .andExpect(jsonPath("$.content[0].ideaStatus").value("ARCHIVED"))
                .andExpect(jsonPath("$.content[1].id").value(approvedComment))
                .andExpect(jsonPath("$.content[1].ideaId").value(approvedIdea))
                .andExpect(jsonPath("$.content[1].ideaStatus").value("APPROVED"));
    }

    @Test
    void deletedCommentDisappearsFromAdminList() throws Exception {
        Cookie owner = registerAndLogin("admincomment_delete", "admincomment_delete@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Deletion comment idea");
        approve(admin, ideaId);
        long kept = createComment(owner, ideaId, "Kept comment");
        Thread.sleep(15);
        long removed = createComment(owner, ideaId, "Removed comment");

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(removed));

        mockMvc.perform(delete("/api/comments/" + removed).contextPath("/api").cookie(admin))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(kept));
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

    private void archive(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private long createComment(Cookie author, long ideaId, String content) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(author)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "%s"}
                                """.formatted(content)))
                .andExpect(status().isCreated())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }
}
