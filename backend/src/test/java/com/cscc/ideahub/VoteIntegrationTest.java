package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import com.cscc.ideahub.vote.repository.VoteRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class VoteIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String MEMBER_PASSWORD = "Password123!";
    private static final String VALID_DESCRIPTION = "A detailed description that satisfies the validation minimum length.";
    private static final long MISSING_ID = 999_999L;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VoteRepository voteRepository;

    @BeforeEach
    void cleanNonAdminUsers() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
    }

    @Test
    void visitorGetsUnauthorizedOnVoteEndpoints() throws Exception {
        mockMvc.perform(put("/api/ideas/" + MISSING_ID + "/vote").contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/ideas/" + MISSING_ID + "/vote").contextPath("/api"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void memberVotesOnApprovedIdea() throws Exception {
        Cookie owner = registerAndLogin("vote_basic", "vote_basic@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Approved vote target");
        approve(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ideaId").value(ideaId))
                .andExpect(jsonPath("$.voteCount").value(1))
                .andExpect(jsonPath("$.hasVoted").value(true));
    }

    @Test
    void votingTwiceKeepsOneVote() throws Exception {
        Cookie owner = registerAndLogin("vote_twice", "vote_twice@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Double vote target");
        approve(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(1))
                .andExpect(jsonPath("$.hasVoted").value(true));
        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(1))
                .andExpect(jsonPath("$.hasVoted").value(true));

        assertThat(voteRepository.countByIdeaId(ideaId)).isEqualTo(1);
    }

    @Test
    void twoDifferentMembersProduceTwoVotes() throws Exception {
        Cookie owner = registerAndLogin("vote_two_a", "vote_two_a@example.com");
        Cookie second = registerAndLogin("vote_two_b", "vote_two_b@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Two voter target");
        approve(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(1));
        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(second))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(2))
                .andExpect(jsonPath("$.hasVoted").value(true));
    }

    @Test
    void withdrawingVoteIsIdempotent() throws Exception {
        Cookie owner = registerAndLogin("vote_withdraw", "vote_withdraw@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Withdraw vote target");
        approve(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(1));

        mockMvc.perform(delete("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(0))
                .andExpect(jsonPath("$.hasVoted").value(false));
        mockMvc.perform(delete("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(0))
                .andExpect(jsonPath("$.hasVoted").value(false));
    }

    @Test
    void authorCanVoteOnOwnIdea() throws Exception {
        Cookie owner = registerAndLogin("vote_author", "vote_author@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Author votes here");
        approve(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(1))
                .andExpect(jsonPath("$.hasVoted").value(true));
    }

    @Test
    void votingOnHiddenOrMissingIdeaReturnsNotFound() throws Exception {
        Cookie owner = registerAndLogin("vote_hidden", "vote_hidden@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long pending = createIdea(owner, "Pending cannot be voted");
        long rejected = createIdea(owner, "Rejected cannot be voted");
        reject(admin, rejected, "Not suitable");

        mockMvc.perform(put("/api/ideas/" + pending + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/ideas/" + rejected + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/ideas/" + MISSING_ID + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isNotFound());
    }

    @Test
    void archivedIdeaRejectsNewVotesButAllowsWithdrawal() throws Exception {
        Cookie owner = registerAndLogin("vote_archived", "vote_archived@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Archived vote target");
        approve(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(1));
        archive(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isConflict());
        mockMvc.perform(delete("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(0))
                .andExpect(jsonPath("$.hasVoted").value(false));
    }

    @Test
    void concurrentVotesFromSameMemberCreateExactlyOneRow() throws Exception {
        Cookie owner = registerAndLogin("vote_concurrent", "vote_concurrent@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Concurrent vote target");
        approve(admin, ideaId);

        int requests = 10;
        ExecutorService executor = Executors.newFixedThreadPool(requests);
        CountDownLatch ready = new CountDownLatch(requests);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();
        try {
            for (int i = 0; i < requests; i++) {
                futures.add(executor.submit(() -> {
                    ready.countDown();
                    start.await();
                    return mockMvc.perform(put("/api/ideas/" + ideaId + "/vote")
                                    .contextPath("/api").cookie(owner))
                            .andReturn().getResponse().getStatus();
                }));
            }
            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            for (Future<Integer> future : futures) {
                assertThat(future.get(30, TimeUnit.SECONDS)).isEqualTo(200);
            }
        } finally {
            executor.shutdown();
        }

        assertThat(voteRepository.countByIdeaId(ideaId)).isEqualTo(1);
    }

    @Test
    void feedReflectsVoteCountAndHasVotedPerViewer() throws Exception {
        Cookie owner = registerAndLogin("vote_feed_owner", "vote_feed_owner@example.com");
        Cookie other = registerAndLogin("vote_feed_other", "vote_feed_other@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Feed vote visibility");
        approve(admin, ideaId);

        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(owner))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/ideas").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(ideaId))
                .andExpect(jsonPath("$.content[0].voteCount").value(1))
                .andExpect(jsonPath("$.content[0].hasVoted").value(true));
        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].voteCount").value(1))
                .andExpect(jsonPath("$.content[0].hasVoted").value(false));
        mockMvc.perform(get("/api/ideas").contextPath("/api").cookie(other))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].voteCount").value(1))
                .andExpect(jsonPath("$.content[0].hasVoted").value(false));
    }

    @Test
    void popularSortOrdersByVotesThenPublishedAtWithFeaturedFirst() throws Exception {
        Cookie owner = registerAndLogin("vote_popular", "vote_popular@example.com");
        Cookie second = registerAndLogin("vote_popular_second", "vote_popular_second@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long twoVotesOlder = createIdea(owner, "Two votes older");
        approve(admin, twoVotesOlder);
        vote(owner, twoVotesOlder);
        vote(second, twoVotesOlder);
        Thread.sleep(20);

        long twoVotesNewer = createIdea(owner, "Two votes newer");
        approve(admin, twoVotesNewer);
        vote(owner, twoVotesNewer);
        vote(second, twoVotesNewer);
        Thread.sleep(20);

        long oneVote = createIdea(owner, "One vote only");
        approve(admin, oneVote);
        vote(owner, oneVote);
        Thread.sleep(20);

        long featured = createIdea(owner, "Featured no votes");
        approve(admin, featured);
        pin(admin, featured);

        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("sort", "popular").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(featured))
                .andExpect(jsonPath("$.content[0].isFeatured").value(true))
                .andExpect(jsonPath("$.content[0].voteCount").value(0))
                .andExpect(jsonPath("$.content[1].id").value(twoVotesNewer))
                .andExpect(jsonPath("$.content[1].voteCount").value(2))
                .andExpect(jsonPath("$.content[2].id").value(twoVotesOlder))
                .andExpect(jsonPath("$.content[2].voteCount").value(2))
                .andExpect(jsonPath("$.content[3].id").value(oneVote))
                .andExpect(jsonPath("$.content[3].voteCount").value(1));
    }

    @Test
    void deletingPendingIdeaWithNoVotesWorksAndArchivingKeepsVotes() throws Exception {
        Cookie owner = registerAndLogin("vote_delete", "vote_delete@example.com");
        Cookie voter = registerAndLogin("vote_delete_voter", "vote_delete_voter@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long pending = createIdea(owner, "Pending with no votes");
        mockMvc.perform(delete("/api/ideas/" + pending).contextPath("/api").cookie(owner))
                .andExpect(status().isNoContent());
        assertThat(voteRepository.countByIdeaId(pending)).isZero();

        long withVotes = createIdea(owner, "Archived keeps votes");
        approve(admin, withVotes);
        vote(voter, withVotes);
        archive(admin, withVotes);

        assertThat(voteRepository.countByIdeaId(withVotes)).isEqualTo(1);
        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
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

    private void pin(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void archive(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void vote(Cookie member, long ideaId) throws Exception {
        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(member))
                .andExpect(status().isOk());
    }
}
