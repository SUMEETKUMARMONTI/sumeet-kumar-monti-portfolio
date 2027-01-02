package com.preppath.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class Interview {
  private final Coach coach;
  private final String prompt;
  private final Map<String, Cached> cache = new LinkedHashMap<>();

  record Cached(Feedback value, long until) {}

  static final Set<String> allowed =
      Set.of(
          "Java",
          "Python",
          "Spring Boot",
          "SQL",
          "PostgreSQL",
          "JavaScript",
          "React",
          "Docker",
          "Git",
          "REST",
          "Django",
          "FastAPI",
          "Machine learning",
          "E-commerce",
          "Chatbot",
          "Portfolio",
          "Placement",
          "Dashboard",
          "Android",
          "Node.js",
          "MongoDB",
          "AWS",
          "MySQL",
          "TypeScript",
          "Linux",
          "HTML",
          "CSS",
          "Kubernetes",
          "Redis",
          "DSA",
          "OOP",
          "DBMS",
          "Spring Security",
          "NoSQL",
          "Kafka",
          "Hibernate",
          "JUnit",
          "JPA",
          "C++",
          "Networking",
          "Pandas",
          "Excel",
          "TensorFlow",
          "Data analysis");

  record Turn(
      @NotNull @Size(max = 12) List<@NotBlank String> tags,
      boolean consent,
      @NotNull @jakarta.validation.constraints.Pattern(regexp = "HR|Technical") String mode,
      @NotNull @Size(max = 600) String question,
      @NotNull @Size(max = 3000) String answer,
      @NotNull @Size(max = 3000) String previous) {}

  record Feedback(
      @NotNull @Size(max = 1600) String feedback,
      @NotNull @Size(max = 1800) String betterAnswer,
      @NotBlank @Size(max = 600) String followUp) {}

  record Result(Feedback response, Integer structureScore, List<String> signals) {}

  Interview(Coach coach) throws java.io.IOException {
    this.coach = coach;
    prompt =
        new ClassPathResource("prompts/v1/interview.txt")
            .getContentAsString(StandardCharsets.UTF_8);
  }

  static String clean(String text) {
    return text.replaceAll(
            "(?im)^.*(?:@|https?://|\\b(?:address|name|phone|mobile|street|road|colony|sector|nagar|pincode|lane|flat|residence|linkedin)\\b|\\bmy"
                + " name is\\b|(?-i:\\bI am [A-Z][a-z]+ [A-Z][a-z]+)).*$",
            "")
        .replaceAll("(?:\\+?\\d[ .()\\-]*){6,}", "[removed]")
        .strip();
  }

  static List<String> signals(String text) {
    List<String> list = new ArrayList<>();
    if (matches(text, "problem|goal|task|requirement|challenge|needed|issue|bug"))
      list.add("Context");
    if (matches(text, "built|implemented|designed|fixed|created|wrote|developed|used|debugged"))
      list.add("Action");
    if (matches(text, "because|since|instead|trade-off|tradeoff|compared|so that"))
      list.add("Reasoning");
    if (matches(text, "tested|measured|verified|reduced|improved|result|passed|validated"))
      list.add("Evidence");
    return List.copyOf(list);
  }

  static boolean matches(String value, String tokens) {
    return Pattern.compile("(?i)\\b(?:" + tokens + ")\\b").matcher(value).find();
  }

  synchronized Feedback cached(String key) {
    Cached c = cache.get(key);
    if (c == null || c.until < System.currentTimeMillis()) return null;
    coach.providers.hit();
    return c.value;
  }

  synchronized void remember(String key, Feedback feedback) {
    int max = coach.env.getProperty("prep.ai.cache-size", Integer.class, 64);
    if (max <= 0) return;
    if (cache.size() >= max) cache.remove(cache.keySet().iterator().next());
    cache.put(
        key,
        new Cached(
            feedback,
            System.currentTimeMillis()
                + 60000L * coach.env.getProperty("prep.ai.cache-minutes", Integer.class, 60)));
  }

  @PostMapping("/ai/interview")
  Result ask(Principal user, @RequestBody @Valid Turn turn) {
    if (!turn.consent || !allowed.containsAll(turn.tags)) throw new IllegalArgumentException();
    boolean opening = turn.answer.isBlank();
    String question = clean(turn.question), answer = clean(turn.answer);
    if (opening && (!turn.question.isBlank() || turn.tags.isEmpty() || !turn.previous.isBlank())
        || !opening && (question.isBlank() || answer.isBlank()))
      throw new IllegalArgumentException();
    if (!coach.env.getProperty("AI_ENABLED", Boolean.class, false)) throw coach.unavailable();
    String key = turn.mode + new TreeSet<>(turn.tags);
    if (opening) {
      Feedback hit = cached(key);
      if (hit != null) return new Result(hit, null, List.of());
    }
    coach.quota(Long.parseLong(user.getName()), "interview");
    try {
      String payload =
          coach.mapper.writeValueAsString(
              Map.of(
                  "mode",
                  turn.mode,
                  "tags",
                  turn.tags,
                  "opening",
                  opening,
                  "question",
                  question,
                  "answer",
                  answer,
                  "previous",
                  clean(turn.previous)));
      Feedback reply =
          coach.providers.run(
              client -> {
                Feedback f =
                    client.prompt().system(prompt).user(payload).call().entity(Feedback.class);
                if (f == null
                    || !coach.validator.validate(f).isEmpty()
                    || !f.followUp.strip().endsWith("?")
                    || (!opening && (f.feedback.isBlank() || f.betterAnswer.isBlank())))
                  throw new IllegalArgumentException();
                return opening ? new Feedback("", "", f.followUp) : f;
              });
      if (opening) remember(key, reply);
      var criteria = signals(answer);
      return new Result(reply, opening ? null : criteria.size() * 25, criteria);
    } catch (Exception e) {
      if (e instanceof InterruptedException) Thread.currentThread().interrupt();
      throw coach.unavailable();
    }
  }

  @GetMapping("/admin/ai-metrics")
  Object metrics() {
    return coach.providers.metrics();
  }

  @PostMapping({"/ai/interview/report", "/ai/report"})
  void report() {
    coach.providers.report();
  }
}
