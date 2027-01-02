package com.preppath;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.*;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.*;

@Testcontainers
@SpringBootTest(
    properties = {"JWT_SECRET=integration-test-only-key-must-be-long", "AI_ENABLED=false"})
@AutoConfigureMockMvc
class IntegrationTest {
  @Container static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:17-alpine");

  @DynamicPropertySource
  static void db(DynamicPropertyRegistry r) {
    r.add("DB_PASSWORD", pg::getPassword);
    r.add("DB_USER", pg::getUsername);
    r.add("DB_URL", pg::getJdbcUrl);
  }

  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;

  String register(String email) throws Exception {
    var res =
        mvc.perform(
                post("/api/v1/auth/register")
                    .contentType("application/json")
                    .content(
                        "{\"email\":\""
                            + email
                            + "\",\"name\":\"Test\",\"password\":\"testsecret42\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse();
    return "Bearer " + json.readTree(res.getContentAsString()).get("token").asText();
  }

  @Test
  void journey() throws Exception {
    String auth = register("first@example.com"), other = register("next@example.com");
    mvc.perform(get("/api/v1/consent").header("Authorization", auth))
        .andExpect(content().string("false"));
    mvc.perform(put("/api/v1/consent?enabled=true").header("Authorization", auth))
        .andExpect(content().string("true"));
    mvc.perform(post("/api/v1/visit").header("Authorization", auth)).andExpect(status().isOk());
    mvc.perform(get("/api/v1/admin/metrics").header("Authorization", auth))
        .andExpect(status().isForbidden());
    mvc.perform(get("/api/v1/profile")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/v1/admin/overview").header("Authorization", auth))
        .andExpect(status().isForbidden());
    mvc.perform(
            put("/api/v1/profile")
                .header("Authorization", auth)
                .contentType("application/json")
                .content("{\"name\":\"Test\",\"target\":1,\"hours\":10}"))
        .andExpect(status().isOk());
    String path = "/api/v1/attempts";
    var a =
        json.readTree(
            mvc.perform(post(path).header("Authorization", auth))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString());
    assertTrue(a.get("items").get(0).get("answer").isNull());
    String attempt = path + "/" + a.get("id");
    mvc.perform(get(attempt).header("Authorization", other)).andExpect(status().isBadRequest());
    for (int i = 0; i < 2; i++)
      mvc.perform(post(attempt + "/submit").header("Authorization", auth))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.report.score").value(0));
    mvc.perform(
            get("/api/v1/admin/metrics")
                .with(
                    org.springframework.security.test.web.servlet.request
                        .SecurityMockMvcRequestPostProcessors.user("9")
                        .roles("ADMIN")))
        .andExpect(jsonPath("$.completed").value(1));
    mvc.perform(put("/api/v1/consent?enabled=false").header("Authorization", auth))
        .andExpect(content().string("false"));
    String share = "/api/v1/shares/" + a.get("id");
    mvc.perform(post(share).header("Authorization", other)).andExpect(status().isBadRequest());
    var published =
        mvc.perform(post(share).header("Authorization", auth))
            .andExpect(status().isOk())
            .andReturn();
    var token =
        json.readTree(published.getResponse().getContentAsString()).get(0).get("token").asText();
    mvc.perform(get("/api/v1/shared").param("token", token))
        .andExpect(jsonPath("$[0].role").exists())
        .andExpect(jsonPath("$[0].email").doesNotExist());
    mvc.perform(delete(share).header("Authorization", auth)).andExpect(status().isOk());
    mvc.perform(get("/api/v1/shared").param("token", token)).andExpect(jsonPath("$").isEmpty());
    mvc.perform(post("/api/v1/roadmap").header("Authorization", auth)).andExpect(status().isOk());
    mvc.perform(
            post("/api/v1/ai/mentor")
                .header("Authorization", auth)
                .contentType("application/json")
                .content("{\"text\":\"help\"}"))
        .andExpect(status().isServiceUnavailable());
  }

  @Test
  @org.springframework.security.test.context.support.WithMockUser(roles = "ADMIN")
  void adminCanReadOptions() throws Exception {
    mvc.perform(get("/api/v1/admin/questions"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].choices").isArray());
  }

  @Test
  void codeDraftRoundTrip() throws Exception {
    String auth = register("coder@example.org");
    mvc.perform(
            put("/api/v1/profile")
                .header("Authorization", auth)
                .contentType("application/json")
                .content("{\"name\":\"Test\",\"target\":1,\"hours\":10}"))
        .andExpect(status().isOk());
    String path = "/api/v1/attempts";
    var a =
        json.readTree(
            mvc.perform(post(path + "?skill=DSA&kind=CODE").header("Authorization", auth))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString());
    var q = a.get("items").get(0).get("id").asLong();
    String url = path + "/" + a.get("id") + "/drafts";
    mvc.perform(
            put(url)
                .header("Authorization", auth)
                .contentType("application/json")
                .content(
                    "{\"question\":"
                        + q
                        + ",\"language\":\"Python\",\"source\":\"draft\",\"submit\":false}"))
        .andExpect(status().isOk());
    mvc.perform(get(url + "/" + q).header("Authorization", auth))
        .andExpect(jsonPath("$[0].source").value("draft"));
  }

  @Test
  void guestQuickCheck() throws Exception {
    String path = "/api/v1/quick/";
    String request =
"""
{"company":"Mass hiring","role":"SDE","answers":[1,0,2,1,0,2,1,0,0,2]}
""";
    mvc.perform(get(path + "questions").param("company", "Mass hiring").param("role", "SDE"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].correct").doesNotExist());
    mvc.perform(post(path + "score").contentType("application/json").content(request))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.estimate").value(100));
    mvc.perform(get(path + "saved")).andExpect(status().isUnauthorized());
    var token = register("check@example.com");
    mvc.perform(
            put(path + "saved")
                .header("Authorization", token)
                .contentType("application/json")
                .content(request))
        .andExpect(status().isOk());
    mvc.perform(get(path + "saved").header("Authorization", token))
        .andExpect(jsonPath("$.result.estimate").value(100));
    mvc.perform(
            post(path + "report")
                .contentType("application/json")
                .content("{\"id\":1001,\"reason\":\"Unclear wording\"}"))
        .andExpect(status().isOk());
    mvc.perform(
            post(path + "report")
                .contentType("application/json")
                .content("{\"id\":1037,\"reason\":\"Other\"}"))
        .andExpect(status().isBadRequest());
    mvc.perform(get(path + "saved").header("Authorization", register("private@example.com")))
        .andExpect(jsonPath("$.submission").doesNotExist());
    mvc.perform(
            post(path + "report")
                .contentType("application/json")
                .content(
"""
{"id":1,"reason":"Unclear wording"}
"""))
        .andExpect(status().isOk());
    mvc.perform(get("/api/v1/admin/quick").header("Authorization", token))
        .andExpect(status().isForbidden());
  }

  @Test
  @org.springframework.security.test.context.support.WithMockUser(roles = "ADMIN")
  void resolveReportedQuestion() throws Exception {
    String report =
        """
        {"id":2,"reason":"Incorrect answer"}
        """;
    mvc.perform(post("/api/v1/quick/report").contentType("application/json").content(report))
        .andExpect(status().isOk());
    mvc.perform(get("/api/v1/admin/quick"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.issues[?(@.question_id==2)]").isNotEmpty());
    mvc.perform(put("/api/v1/admin/quick").contentType("application/json").content(report))
        .andExpect(status().isOk());
    mvc.perform(get("/api/v1/admin/quick"))
        .andExpect(jsonPath("$.issues[?(@.question_id==2)]").isEmpty());
  }

  @Test
  @org.springframework.security.test.context.support.WithMockUser(roles = "ADMIN")
  void experiencesNeedApproval() throws Exception {
    var auth = register("poster@example.org");
    var postData =
        """
        {"company":"Startup","role":"SDE","date":"2025-01-01","advice":"I rehearsed my project and explained the database design.","safe":true}
        """;
    mvc.perform(
            post("/api/v1/experiences")
                .header("Authorization", auth)
                .contentType("application/json")
                .content(postData.replace("project", "leaked answer key")))
        .andExpect(status().isBadRequest());
    mvc.perform(
            post("/api/v1/experiences")
                .header("Authorization", auth)
                .contentType("application/json")
                .content(postData))
        .andExpect(status().isOk());
    mvc.perform(get("/api/v1/experiences")).andExpect(jsonPath("$").isEmpty());
    var id =
        json.readTree(
                mvc.perform(get("/api/v1/admin/experiences"))
                    .andReturn()
                    .getResponse()
                    .getContentAsString())
            .get(0)
            .get("id")
            .asText();
    mvc.perform(put("/api/v1/admin/experiences/" + id).param("approve", "true"))
        .andExpect(status().isOk());
    mvc.perform(get("/api/v1/experiences"))
        .andExpect(jsonPath("$[0].role").value("SDE"))
        .andExpect(jsonPath("$[0].uid").doesNotExist());
  }

  @Test
  void peerAccess() throws Exception {
    String a = register("peer_a@example.org"),
        b = register("peer_b@example.org"),
        c = register("peer_c@example.org");
    String path = "/api/v1/peers";
    var created =
        mvc.perform(post(path).header("Authorization", a)).andExpect(status().isOk()).andReturn();
    path += "/" + json.readTree(created.getResponse().getContentAsString()).get("code").asText();
    mvc.perform(post(path + "/join").header("Authorization", b))
        .andExpect(jsonPath("$.paired").value(true));
    mvc.perform(post(path + "/join").header("Authorization", c)).andExpect(status().isBadRequest());
    mvc.perform(get(path).header("Authorization", c)).andExpect(status().isBadRequest());
    int i = 0;
    for (String who : java.util.List.of(a, b, a, b, a, b)) {
      String body = "{\"step\":" + i++ + ",\"message\":\"Sample\"}";
      mvc.perform(
              post(path)
                  .header("Authorization", who.equals(a) ? b : a)
                  .contentType("application/json")
                  .content(body))
          .andExpect(status().isBadRequest());
      mvc.perform(
              post(path).header("Authorization", who).contentType("application/json").content(body))
          .andExpect(status().isOk());
    }
    mvc.perform(delete(path).header("Authorization", b)).andExpect(status().isOk());
    mvc.perform(get(path).header("Authorization", a)).andExpect(status().isBadRequest());
  }
}
