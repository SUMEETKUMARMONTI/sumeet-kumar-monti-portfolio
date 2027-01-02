package com.preppath.assessment;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.net.*;
import java.net.http.*;
import java.security.Principal;
import java.time.*;
import java.util.*;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/attempts")
class SandboxController {
  final Sandbox sandbox;
  final AssessmentService service;
  final Attempts store;

  SandboxController(Sandbox sandbox, AssessmentService service, Attempts store) {
    this.sandbox = sandbox;
    this.service = service;
    this.store = store;
  }

  record Code(
      long question,
      @NotBlank @Size(max = 20000) String source,
      @NotBlank String language,
      boolean submit) {}

  @GetMapping("/{id}/drafts/{qid}")
  Object draft(Principal p, @PathVariable long id, @PathVariable long qid) {
    return store.draft(Long.parseLong(p.getName()), id, qid);
  }

  @PutMapping("/{id}/drafts")
  void autosave(Principal p, @PathVariable long id, @Valid @RequestBody Code code) {
    var a = store.load(Long.parseLong(p.getName()), id);
    if (a.report() != null
        || Instant.now().isAfter(a.expires())
        || a.items().stream()
            .noneMatch(q -> q.id() == code.question() && AssessmentService.executable(q)))
      throw new IllegalArgumentException();
    store.saveDraft(id, code.question(), code.language(), code.source());
  }

  @PostMapping("/{id}/execute")
  Object execute(Principal p, @PathVariable long id, @Valid @RequestBody Code code) {
    long uid = Long.parseLong(p.getName());
    var a = store.load(uid, id);
    var q =
        a.items().stream()
            .filter(x -> x.id() == code.question())
            .findFirst()
            .orElseThrow(IllegalArgumentException::new);
    if (!AssessmentService.executable(q)
        || a.report() != null
        || Instant.now().isAfter(a.expires())) throw new IllegalArgumentException();
    var result = sandbox.run(code, q.kind(), q.tests());
    if (code.submit())
      service.submitCode(
          uid, id, q.id(), result.passed() == result.total(), code.language(), code.source());
    return result;
  }
}

@Service
class Sandbox {
  final Environment env;
  final ObjectMapper mapper;
  final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();

  Sandbox(Environment env, ObjectMapper mapper) {
    this.env = env;
    this.mapper = mapper;
  }

  record Case(String input, String expected) {}

  record Outcome(int passed, int total, String feedback) {}

  Outcome run(SandboxController.Code code, String kind, String raw) {
    String endpoint = env.getProperty("JUDGE_URL", "");
    if (endpoint.isBlank()) throw offline();
    int language =
        switch (code.language()) {
          case "Java" -> 62;
          case "Python" -> 71;
          case "SQL" -> 82;
          default -> throw new IllegalArgumentException();
        };
    if ((language == 82) != kind.equals("SQL")) throw new IllegalArgumentException();
    try {
      var tests = mapper.readValue(raw, Case[].class);
      int size = code.submit() ? tests.length : 1, passed = 0;
      String feedback = "";
      for (int i = 0; i < size; i++) {
        var t = tests[i];
        var data =
            Map.of(
                "source_code",
                language == 82 ? t.input() + "\n" + code.source() : code.source(),
                "language_id",
                language,
                "stdin",
                language == 82 ? "" : t.input() + "\n",
                "cpu_time_limit",
                2,
                "wall_time_limit",
                5,
                "enable_network",
                false,
                "max_file_size",
                256);
        var request =
            HttpRequest.newBuilder(
                    URI.create(endpoint + "/submissions?wait=true&base64_encoded=false"))
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "application/json");
        String token = env.getProperty("JUDGE_TOKEN", "");
        if (!token.isBlank()) request.header("X-Auth-Token", token);
        var response =
            client.send(
                request
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(data)))
                    .build(),
                HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() / 100 != 2) throw offline();
        var result = mapper.readTree(response.body());
        var status = result.path("status");
        int value = status.path("id").asInt();
        if (value < 3 || value == 13) throw offline();
        String output = result.path("stdout").asText("").strip().replace("\r", "");
        if (value == 3 && output.equals(t.expected().strip())) passed++;
        if (i == 0)
          feedback =
              value == 3
                  ? "Sample output · " + output.substring(0, Math.min(output.length(), 500))
                  : status.path("description").asText();
      }
      return new Outcome(passed, size, feedback);
    } catch (Exception e) {
      throw offline();
    }
  }

  ResponseStatusException offline() {
    return new ResponseStatusException(
        HttpStatus.SERVICE_UNAVAILABLE,
        "Judge0 unavailable. Save your draft and retry with a configured sandbox.");
  }
}
