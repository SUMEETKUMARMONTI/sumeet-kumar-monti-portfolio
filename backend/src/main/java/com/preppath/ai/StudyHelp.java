package com.preppath.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
class StudyHelp {
  final Coach coach;

  StudyHelp(Coach coach) {
    this.coach = coach;
  }

  record Advice(
      @NotBlank @Size(max = 1400) String first,
      @NotBlank @Size(max = 1400) String second,
      @NotBlank @Size(max = 1400) String third) {}

  record Request(long attempt, long question, boolean consent, String language) {}

  @PostMapping("/review")
  Advice review(Principal p, @RequestBody Request r) {
    if (!r.consent) throw new IllegalArgumentException();
    long uid = Long.parseLong(p.getName());
    var rows =
        coach.db.queryForList(
            "select d.language,d.source,q->>'prompt' as problem from submitted_code d join attempts"
                + " a on a.id=d.attempt cross join lateral jsonb_array_elements(a.items::jsonb) q"
                + " where a.uid=? and a.id=? and a.report is not null and d.question=? and"
                + " (q->>'id')::bigint=d.question",
            uid,
            r.attempt,
            r.question);
    if (rows.size() != 1) throw new IllegalArgumentException();
    return generate(uid, "review", rows.getFirst());
  }

  Advice generate(long uid, String feature, Object data) {
    coach.quota(uid, feature);
    try {
      String prompt =
          new ClassPathResource("prompts/v1/" + feature + ".txt")
              .getContentAsString(StandardCharsets.UTF_8);
      String payload = coach.mapper.writeValueAsString(data);
      return coach.providers.run(
          client -> {
            Advice value = client.prompt().system(prompt).user(payload).call().entity(Advice.class);
            if (value == null || !coach.validator.validate(value).isEmpty())
              throw new IllegalArgumentException();
            return value;
          });
    } catch (Exception e) {
      if (e instanceof InterruptedException) Thread.currentThread().interrupt();
      throw coach.unavailable();
    }
  }

  @PostMapping("/hints")
  Advice hints(Principal p, @RequestBody Request r) {
    return study(p, r, "hints");
  }

  @PostMapping("/simple")
  Advice simple(Principal p, @RequestBody Request r) {
    if (!"English".equals(r.language) && !"Hinglish".equals(r.language))
      throw new IllegalArgumentException();
    return study(p, r, "simple");
  }

  private Advice study(Principal p, Request r, String feature) {
    long uid = Long.parseLong(p.getName());
    var rows =
        coach.db.queryForList(
            "select q->>'prompt' as question,q->>'topic' as topic,q->>'answer' as"
                + " answer,q->>'explanation' as explanation from attempts a cross join lateral"
                + " jsonb_array_elements(a.items::jsonb) q where a.uid=? and a.id=? and a.report is"
                + " not null and (q->>'id')::bigint=?",
            uid,
            r.attempt,
            r.question);
    if (rows.size() != 1) throw new IllegalArgumentException();
    var data = new TreeMap<>(rows.getFirst());
    if (feature.equals("hints")) {
      data.remove("answer");
      data.remove("explanation");
    } else data.put("language", r.language);
    return reusable(uid, feature, data);
  }

  record Cached(Advice advice, long until) {}

  final LinkedHashMap<Object, Cached> cache = new LinkedHashMap<>();

  Advice reusable(long uid, String feature, Map<String, Object> data) {
    var key = List.of(feature, data);
    synchronized (cache) {
      Cached c = cache.get(key);
      if (c != null && c.until > System.currentTimeMillis()) {
        coach.providers.hit();
        return c.advice;
      }
    }
    var result = generate(uid, feature, data);
    int max = coach.env.getProperty("prep.ai.cache-size", Integer.class, 64);
    synchronized (cache) {
      if (max > 0) {
        if (cache.size() >= max) cache.pollFirstEntry();
        cache.put(
            key,
            new Cached(
                result,
                System.currentTimeMillis()
                    + 60000L * coach.env.getProperty("prep.ai.cache-minutes", Integer.class, 60)));
      }
    }
    return result;
  }

  record Match(
      @NotEmpty @Size(max = 12) List<@NotBlank String> resume,
      @NotEmpty @Size(max = 12) List<@NotBlank String> job,
      boolean consent) {}

  record Plan(List<String> matched, List<String> missing, Advice plan) {}

  @PostMapping("/resume")
  Plan plan(Principal p, @Valid @RequestBody Match input) {
    if (!input.consent
        || !Interview.allowed.containsAll(input.resume)
        || !Interview.allowed.containsAll(input.job)) throw new IllegalArgumentException();
    var matched = input.job.stream().distinct().filter(input.resume::contains).toList();
    var missing = input.job.stream().distinct().filter(s -> !input.resume.contains(s)).toList();
    return new Plan(
        matched,
        missing,
        generate(
            Long.parseLong(p.getName()), "resume", Map.of("matched", matched, "missing", missing)));
  }
}
