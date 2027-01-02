package com.preppath.learning;

import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
class LinkChecker {
  final JdbcTemplate db;
  final Set<String> allowed =
      Set.of(
          "www.youtube.com",
          "takeuforward.org",
          "www.geeksforgeeks.org",
          "www.indiabix.com",
          "prepinsta.com",
          "www.freecodecamp.org",
          "neetcode.io",
          "www.baeldung.com",
          "spring.io",
          "dev.java",
          "realpython.com",
          "developer.mozilla.org",
          "sqlbolt.com",
          "roadmap.sh",
          "leetcode.com",
          "www.hackerrank.com",
          "fastapi.tiangolo.com",
          "git-scm.com");

  LinkChecker(JdbcTemplate db) {
    this.db = db;
  }

  @PostMapping("/api/v1/admin/resources/{id}/check")
  String check(@PathVariable long id) {
    String status = "Unverified";
    var uri =
        URI.create(db.queryForObject("select url from resources where id=?", String.class, id));
    if (!"https".equals(uri.getScheme())
        || uri.getUserInfo() != null
        || uri.getPort() != -1
        || !allowed.contains(uri.getHost())) throw new IllegalArgumentException();
    try (var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()) {
      var response =
          client.send(
              HttpRequest.newBuilder(uri)
                  .timeout(Duration.ofSeconds(6))
                  .method("HEAD", HttpRequest.BodyPublishers.noBody())
                  .build(),
              HttpResponse.BodyHandlers.discarding());
      int c = response.statusCode();
      status =
          c == 404 || c == 410
              ? "Broken"
              : c >= 400 ? "Blocked" : c >= 300 ? "Redirected" : "Working";
    } catch (Exception ignored) {
    }
    db.update("update resources set status=?,checked=now() where id=?", status, id);
    return status;
  }
}
