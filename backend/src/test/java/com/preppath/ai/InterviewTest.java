package com.preppath.ai;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import jakarta.validation.Validation;
import java.net.InetSocketAddress;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.core.env.*;
import org.springframework.web.server.ResponseStatusException;

class InterviewTest {
  final ObjectMapper json = new ObjectMapper();
  HttpServer server;
  StudyHelp help;
  volatile String custom;
  final List<String> paths = Collections.synchronizedList(new ArrayList<>());
  final List<String> bodies = Collections.synchronizedList(new ArrayList<>());
  Interview interview;
  Providers router;
  int quota;
  volatile int status = 200;
  volatile boolean malformed = false;

  @BeforeEach
  void setup() throws Exception {
    var env = new StandardEnvironment();
    env.getPropertySources()
        .addFirst(
            new MapPropertySource(
                "test",
                Map.of(
                    "AI_ENABLED",
                    "true",
                    "prep.ai.gemini-model",
                    "primary",
                    "prep.ai.groq-model",
                    "backup")));
    server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    server.createContext(
        "/",
        exchange -> {
          try (exchange) {
            String path = exchange.getRequestURI().getPath();
            paths.add(path);
            bodies.add(
                new String(
                    exchange.getRequestBody().readAllBytes(),
                    java.nio.charset.StandardCharsets.UTF_8));
            boolean first = path.startsWith("/v1beta");
            int code = first ? status : 200;
            String reply =
                custom != null
                    ? custom
                    : first && malformed
                        ? "{}"
                        : json.writeValueAsString(
                            Map.of(
                                "feedback",
                                "Explain the test",
                                "betterAnswer",
                                "I tested the API.",
                                "followUp",
                                "What failed?"));
            byte[] bytes =
                json.writeValueAsBytes(
                    Map.of(
                        "id",
                        "mock",
                        "model",
                        "mock",
                        "object",
                        "chat.completion",
                        "created",
                        1,
                        "choices",
                        List.of(
                            Map.of(
                                "index",
                                0,
                                "finish_reason",
                                "stop",
                                "message",
                                Map.of("role", "assistant", "content", reply)))));
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            if ("stream".equals(custom) && code == 200) {
              exchange.getResponseHeaders().set("Content-Type", "text/event-stream");
              bytes =
                  "data: {\"id\":\"1\",\"object\":\"chat.completion.chunk\",\"model\":\"mock\",\"created\":1,\"choices\":[{\"index\":0,\"delta\":{\"role\":\"assistant\",\"content\":\"Practice SQL\"}}]}\n\ndata: [DONE]\n\n"
                      .getBytes();
            }
            exchange.sendResponseHeaders(code, bytes.length);
            exchange.getResponseBody().write(bytes);
          }
        });
    server.start();
    String host = "http://127.0.0.1:" + server.getAddress().getPort();
    router =
        new Providers(
            List.of(
                Providers.endpoint(env, "gemini", "fake", host),
                Providers.endpoint(env, "groq", "fake", host)),
            10000,
            60000);
    Coach coach =
        new Coach(
            router,
            null,
            null,
            null,
            env,
            Validation.buildDefaultValidatorFactory().getValidator(),
            json,
            null) {
          @Override
          void quota(long uid, String feature) {
            quota++;
          }
        };
    help = new StudyHelp(coach);
    interview = new Interview(coach);
  }

  @AfterEach
  void stop() {
    server.stop(0);
  }

  Interview.Turn turn(boolean consent) {
    return new Interview.Turn(
        List.of("Java"),
        consent,
        "Technical",
        "What did you build?",
        "I built a tool because of a problem. I tested it.\n"
            + "Name: Someone\n"
            + "Phone: 1234567890\n"
            + "Address: Main Street\n"
            + "abc@example.com",
        "");
  }

  @Test
  void noConsentOrUntrustedTags() {
    assertThrows(IllegalArgumentException.class, () -> interview.ask(() -> "1", turn(false)));
    assertThrows(
        IllegalArgumentException.class,
        () ->
            interview.ask(
                () -> "1", new Interview.Turn(List.of("a@b.com"), true, "HR", "", "", "")));
    assertEquals(0, quota);
    assertTrue(paths.isEmpty());
  }

  @Test
  void primaryAndPrivacy() {
    var r = interview.ask(() -> "1", turn(true));
    assertEquals(100, r.structureScore());
    assertEquals("What failed?", r.response().followUp());
    assertEquals(List.of("/v1beta/openai/chat/completions"), paths);
    for (String s : List.of("Someone", "1234567890", "Main Street", "abc@example"))
      assertFalse(bodies.getFirst().contains(s));
    assertTrue(bodies.getFirst().contains("primary"));
  }

  @Test
  void throttling() {
    status = 429;
    interview.ask(() -> "1", turn(true));
    interview.ask(() -> "2", turn(true));
    assertEquals(
        List.of(
            "/v1beta/openai/chat/completions",
            "/openai/v1/chat/completions",
            "/openai/v1/chat/completions"),
        paths);
    assertEquals(1L, router.metrics().get("limited"));
    assertEquals(2L, router.metrics().get("fallbacks"));
  }

  @Test
  void validateBeforeFallback() {
    malformed = true;
    interview.ask(() -> "1", turn(true));
    assertEquals(2, paths.size());
  }

  @Test
  void genericOnlyCache() {
    var t = new Interview.Turn(List.of("Python"), true, "HR", "", "", "");
    assertNull(interview.ask(() -> "1", t).structureScore());
    interview.ask(() -> "2", t);
    assertEquals(1, quota);
    assertEquals(1, paths.size());
    assertEquals(1L, router.metrics().get("cacheHits"));
  }

  @Test
  void unavailable() {
    server.stop(0);
    assertThrows(ResponseStatusException.class, () -> interview.ask(() -> "1", turn(true)));
    assertEquals(2L, router.metrics().get("errors"));
  }

  @Test
  void review() {
    custom = "{\"first\":\"edge\",\"second\":\"linear\",\"third\":\"test\"}";
    assertEquals("linear", help.generate(1, "review", Map.of("source", "print(42)")).second());
    assertThrows(
        IllegalArgumentException.class,
        () -> help.review(() -> "1", new StudyHelp.Request(1, 2, false, null)));
    assertEquals(1, paths.size());
  }

  @Test
  void hintsCache() {
    custom = "{\"first\":\"concept\",\"second\":\"approach\",\"third\":\"check\"}";
    for (long id : List.of(1L, 2L))
      assertEquals("check", help.reusable(id, "hints", Map.of("question", "arrays")).third());
    assertEquals(1, paths.size());
  }

  @Test
  void separateLanguages() {
    custom = "{\"first\":\"idea\",\"second\":\"example\",\"third\":\"cue\"}";
    for (String language : List.of("English", "Hinglish", "English"))
      help.reusable(1, "simple", Map.of("language", language));
    assertEquals(2, paths.size());
    assertThrows(
        IllegalArgumentException.class,
        () -> help.simple(() -> "1", new StudyHelp.Request(1, 1, false, "bad")));
  }

  @Test
  void matchOnlyTags() {
    custom = "{\"first\":\"exercise\",\"second\":\"project\",\"third\":\"test\"}";
    var job = List.of("Java", "SQL");
    assertThrows(
        IllegalArgumentException.class,
        () -> help.plan(() -> "1", new StudyHelp.Match(job, job, false)));
    assertThrows(
        IllegalArgumentException.class,
        () -> help.plan(() -> "1", new StudyHelp.Match(List.of("personal name"), job, true)));
    var plan = help.plan(() -> "1", new StudyHelp.Match(List.of("Java", "Docker"), job, true));
    assertEquals(List.of("SQL"), plan.missing());
    assertFalse(bodies.getFirst().contains("Docker"));
  }

  @Test
  void stream() throws Exception {
    custom = "stream";
    status = 429;
    var out = new java.io.ByteArrayOutputStream();
    new AiController(help.coach, null).send("coach", out);
    assertTrue(out.toString().contains("Practice SQL"), out.toString());
    assertTrue(out.toString().contains("done"));
    assertEquals(2, paths.size());
  }
}
