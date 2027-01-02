package com.preppath.assessment;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.core.env.Environment;
import org.springframework.web.server.ResponseStatusException;

class SandboxTest {
  @Test
  void failsClosed() {
    var env = mock(Environment.class);
    when(env.getProperty("JUDGE_URL", "")).thenReturn("");
    var s = new Sandbox(env, new ObjectMapper());
    var e =
        assertThrows(
            ResponseStatusException.class,
            () -> s.run(new SandboxController.Code(1, "example", "Python", false), "CODE", "[]"));
    assertEquals(503, e.getStatusCode().value());
  }

  @Test
  void compareOutputs() throws Exception {
    var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    var mapper = new ObjectMapper();
    server.createContext(
        "/submissions",
        exchange -> {
          var body = mapper.readTree(exchange.getRequestBody());
          assertFalse(body.get("enable_network").asBoolean());
          assertEquals(71, body.get("language_id").asInt());
          var response =
              "{\"status\":{\"id\":3},\"stdout\":\"3\"}".getBytes(StandardCharsets.UTF_8);
          exchange.sendResponseHeaders(200, response.length);
          exchange.getResponseBody().write(response);
          exchange.close();
        });
    server.start();
    try {
      var env =
          new org.springframework.mock.env.MockEnvironment()
              .withProperty("JUDGE_URL", "http://127.0.0.1:" + server.getAddress().getPort());
      var s = new Sandbox(env, mapper);
      String tests =
          """
          [{"input":"1 2","expected":"3"},{"input":"2 4","expected":"6"}]
          """;
      var result = s.run(new SandboxController.Code(1, "test", "Python", true), "CODE", tests);
      assertEquals(1, result.passed());
      assertEquals(2, result.total());
    } finally {
      server.stop(0);
    }
  }
}
