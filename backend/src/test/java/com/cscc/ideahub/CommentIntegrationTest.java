package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.not;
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
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class CommentIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String MEMBER_PASSWORD = "Password123!";
    private static final String VALID_DESCRIPTION = "A detailed description that satisfies the validation minimum length.";
    private static final long MISSING_ID = 999_999L;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanNonAdminUsers() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
    }

    @Test
    void visitorGetsUnauthorizedOnCommentWrites() throws Exception {
        mockMvc.perform(post("/api/ideas/" + MISSING_ID + "/comments").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Visitor")))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/comments/" + MISSING_ID).contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Visitor")))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/comments/" + MISSING_ID).contextPath("/api"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void visitorCanReadCommentsOfApprovedIdea() throws Exception {
        Cookie owner = registerAndLogin("comment_public", "comment_public@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Public comments idea");
        approve(admin, ideaId);
        createComment(owner, ideaId, "A public comment");

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].content").value("A public comment"));
    }

    @Test
    void memberPostsCommentAndItAppearsInListAndCount() throws Exception {
        Cookie owner = registerAndLogin("comment_post", "comment_post@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Comment count idea");
        approve(admin, ideaId);

        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("First comment")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.content").value("First comment"))
                .andExpect(jsonPath("$.author.username").value("comment_post"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].content").value("First comment"));
        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].commentCount").value(1));
    }

    @Test
    void commentsAreOldestFirstAndPaginated() throws Exception {
        Cookie owner = registerAndLogin("comment_paging", "comment_paging@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Paged comments idea");
        approve(admin, ideaId);

        long first = createComment(owner, ideaId, "Comment one");
        Thread.sleep(15);
        long second = createComment(owner, ideaId, "Comment two");
        Thread.sleep(15);
        long third = createComment(owner, ideaId, "Comment three");
        Thread.sleep(15);
        long fourth = createComment(owner, ideaId, "Comment four");
        Thread.sleep(15);
        long fifth = createComment(owner, ideaId, "Comment five");

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(5))
                .andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.content[1].id").value(second))
                .andExpect(jsonPath("$.content[2].id").value(third))
                .andExpect(jsonPath("$.content[3].id").value(fourth))
                .andExpect(jsonPath("$.content[4].id").value(fifth));

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api")
                        .param("page", "0").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.totalElements").value(5))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.content[0].id").value(first));
        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api")
                        .param("page", "1").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].id").value(third));

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api")
                        .param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api")
                        .param("size", "51"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api")
                        .param("page", "-1"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void commentContentIsValidatedAndTrimmed() throws Exception {
        Cookie owner = registerAndLogin("comment_validate", "comment_validate@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Validated comments idea");
        approve(admin, ideaId);

        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.content").isNotEmpty());
        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("   ")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.content").isNotEmpty());
        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("x".repeat(1001))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.content").isNotEmpty());

        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("  Trimmed comment  ")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("Trimmed comment"));
    }

    @Test
    void postingIsRejectedForHiddenAndArchivedIdeas() throws Exception {
        Cookie owner = registerAndLogin("comment_hidden", "comment_hidden@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long pending = createIdea(owner, "Pending comment idea");
        long rejected = createIdea(owner, "Rejected comment idea");
        reject(admin, rejected, "Not suitable");
        long archived = createIdea(owner, "Archived comment idea");
        approve(admin, archived);
        archive(admin, archived);

        mockMvc.perform(post("/api/ideas/" + pending + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Pending")))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/ideas/" + rejected + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Rejected")))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/ideas/" + MISSING_ID + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Missing")))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/ideas/" + archived + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Archived")))
                .andExpect(status().isConflict());
    }

    @Test
    void pendingIdeaCommentsFollowIdeaVisibility() throws Exception {
        Cookie owner = registerAndLogin("comment_visibility", "comment_visibility@example.com");
        Cookie other = registerAndLogin("comment_visibility_other", "comment_visibility_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Pending comments visibility");

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(other))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void onlyOwnerCanEditCommentAndUpdatedAtChanges() throws Exception {
        Cookie owner = registerAndLogin("comment_edit", "comment_edit@example.com");
        Cookie other = registerAndLogin("comment_edit_other", "comment_edit_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Editable comments idea");
        approve(admin, ideaId);

        MvcResult created = mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Original content")))
                .andExpect(status().isCreated())
                .andReturn();
        long commentId = ((Number) JsonPath.read(created.getResponse().getContentAsString(), "$.id")).longValue();
        String previousUpdatedAt = JsonPath.read(created.getResponse().getContentAsString(), "$.updatedAt");
        Thread.sleep(15);

        mockMvc.perform(put("/api/comments/" + commentId).contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Edited content")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(commentId))
                .andExpect(jsonPath("$.content").value("Edited content"))
                .andExpect(jsonPath("$.updatedAt").value(not(previousUpdatedAt)));

        mockMvc.perform(put("/api/comments/" + commentId).contextPath("/api").cookie(other)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Hijacked")))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/comments/" + commentId).contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Admin edit")))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/comments/" + MISSING_ID).contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Missing")))
                .andExpect(status().isNotFound());
    }

    @Test
    void ownerAndAdminCanDeleteCommentButOthersCannot() throws Exception {
        Cookie owner = registerAndLogin("comment_delete", "comment_delete@example.com");
        Cookie other = registerAndLogin("comment_delete_other", "comment_delete_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Deletable comments idea");
        approve(admin, ideaId);

        long ownersComment = createComment(owner, ideaId, "Owners comment");
        long othersComment = createComment(other, ideaId, "Others comment");

        mockMvc.perform(delete("/api/comments/" + ownersComment).contextPath("/api").cookie(owner))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/comments/" + othersComment).contextPath("/api").cookie(other))
                .andExpect(status().isNoContent());

        long remaining = createComment(other, ideaId, "Admin will delete this");
        mockMvc.perform(delete("/api/comments/" + remaining).contextPath("/api").cookie(owner))
                .andExpect(status().isForbidden());

        long adminsTarget = createComment(other, ideaId, "Admin deletes this");
        mockMvc.perform(delete("/api/comments/" + adminsTarget).contextPath("/api").cookie(admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/comments/" + MISSING_ID).contextPath("/api").cookie(admin))
                .andExpect(status().isNotFound());
    }

    @Test
    void archivedIdeaStillAllowsEditingAndDeletingExistingComments() throws Exception {
        Cookie owner = registerAndLogin("comment_archived", "comment_archived@example.com");
        Cookie other = registerAndLogin("comment_archived_other", "comment_archived_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Archived comments idea");
        approve(admin, ideaId);
        long ownersComment = createComment(owner, ideaId, "Owner comment before archive");
        long othersComment = createComment(other, ideaId, "Other comment before archive");
        archive(admin, ideaId);

        mockMvc.perform(put("/api/comments/" + ownersComment).contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Edited after archive")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("Edited after archive"));
        mockMvc.perform(delete("/api/comments/" + ownersComment).contextPath("/api").cookie(owner))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/comments/" + othersComment).contextPath("/api").cookie(admin))
                .andExpect(status().isNoContent());
    }

    @Test
    void commentJsonDoesNotExposeAuthorEmailOrPasswordHash() throws Exception {
        Cookie owner = registerAndLogin("comment_json", "comment_json@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Json safe comments idea");
        approve(admin, ideaId);

        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson("Safe content")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.author.username").value("comment_json"))
                .andExpect(jsonPath("$.author.email").doesNotExist())
                .andExpect(jsonPath("$.author.passwordHash").doesNotExist());
        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.email").doesNotExist())
                .andExpect(jsonPath("$.content[0].author.passwordHash").doesNotExist());
    }

    @Test
    void manyCommentsFromSeveralAuthorsAreReturnedCorrectly() throws Exception {
        Cookie first = registerAndLogin("comment_many_a", "comment_many_a@example.com");
        Cookie second = registerAndLogin("comment_many_b", "comment_many_b@example.com");
        Cookie third = registerAndLogin("comment_many_c", "comment_many_c@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(first, "Many comments idea");
        approve(admin, ideaId);

        Cookie[] authors = {first, second, third};
        String[] usernames = {"comment_many_a", "comment_many_b", "comment_many_c"};
        for (int i = 0; i < 20; i++) {
            createComment(authors[i % authors.length], ideaId, "Comment number " + i);
        }

        MvcResult result = mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api")
                        .param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(20))
                .andExpect(jsonPath("$.totalElements").value(20))
                .andReturn();

        List<String> returnedAuthors = JsonPath.read(
                result.getResponse().getContentAsString(), "$.content[*].author.username");
        assertThat(returnedAuthors).hasSize(20);
        for (int i = 0; i < returnedAuthors.size(); i++) {
            assertThat(returnedAuthors.get(i)).isEqualTo(usernames[i % usernames.length]);
        }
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

    private long createComment(Cookie author, long ideaId, String content) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(author)
                        .contentType(MediaType.APPLICATION_JSON).content(commentJson(content)))
                .andExpect(status().isCreated())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }

    private static String commentJson(String content) {
        return """
                {"content": "%s"}
                """.formatted(content);
    }
}
