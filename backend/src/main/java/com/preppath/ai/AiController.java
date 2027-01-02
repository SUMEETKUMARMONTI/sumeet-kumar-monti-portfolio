package com.preppath.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class AiController {
  final Coach coach;
  final JdbcTemplate db;

  AiController(Coach coach, JdbcTemplate db) {
    this.coach = coach;
    this.db = db;
  }

  record Input(@NotBlank @Size(max = 16000) String text) {}

  @PostMapping("/ai/{feature}")
  Object ask(Principal p, @PathVariable String feature, @RequestBody @Valid Input input) {
    if (feature.equals("generate")) throw new IllegalArgumentException();
    return coach.ask(Long.parseLong(p.getName()), feature, input.text);
  }

  @PostMapping("/admin/generate")
  Object generate(Principal p, @RequestBody @Valid Input input) {
    return coach.ask(Long.parseLong(p.getName()), "generate", input.text);
  }

  @GetMapping("/interviews")
  Object interviews() {
    return db.queryForList(
        "select skill,prompt,answer,explanation from questions where kind='INTERVIEW' and"
            + " status='ACTIVE' order by id");
  }

  @PostMapping(value = "/ai/mentor/stream", produces = "application/x-ndjson")
  void stream(
      Principal p,
      @RequestBody @Valid Input input,
      jakarta.servlet.http.HttpServletResponse response)
      throws Exception {
    long uid = Long.parseLong(p.getName());
    coach.quota(uid, "mentor");
    var context = coach.mapper.createObjectNode();
    context.put("conversation", input.text.substring(Math.max(0, input.text.length() - 4000)));
    String raw = coach.learning.latest(uid);
    if (!raw.isBlank()) {
      var report = coach.mapper.readTree(raw);
      context.set("priorities", report.path("priorities"));
      context.set("score", report.path("score"));
    }
    context.putPOJO(
        "tasks",
        db.queryForList(
            "select title,due from entries where uid=? and kind='Roadmap' and done=false order by"
                + " id limit 3",
            uid));
    response.setHeader("X-Accel-Buffering", "no");
    response.setContentType("application/x-ndjson");
    send(context.toString(), response.getOutputStream());
  }

  void send(String context, java.io.OutputStream out) throws Exception {
    var prompt =
        new org.springframework.core.io.ClassPathResource("prompts/v1/mentor.txt")
            .getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    var count = new java.util.concurrent.atomic.AtomicInteger();
    try {
      coach.providers.run(
          client -> {
            try (var chunks =
                client.prompt().system(prompt).user(context).stream().content().toStream(1)) {
              var it = chunks.iterator();
              while (it.hasNext()) {
                String chunk = it.next();
                if (chunk.isEmpty()) continue;
                if (count.addAndGet(chunk.length()) > 6000) throw new IllegalStateException();
                frame(out, "delta", chunk);
              }
              if (count.get() == 0) throw new IllegalStateException();
              return true;
            } catch (java.io.IOException e) {
              throw new java.io.UncheckedIOException(e);
            }
          },
          () -> count.get() == 0);
      frame(out, "done", true);
    } catch (Exception e) {
      if (e instanceof InterruptedException) Thread.currentThread().interrupt();
      frame(out, "error", "Mentor unavailable. Use your saved report and roadmap.");
    }
  }

  private void frame(java.io.OutputStream out, String key, Object value)
      throws java.io.IOException {
    out.write(coach.mapper.writeValueAsBytes(java.util.Map.of(key, value)));
    out.write(10);
    out.flush();
  }
}
