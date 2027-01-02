package com.preppath.ai;

import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Function;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.*;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.retry.support.RetryTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;

@Component
final class Providers {
  record Endpoint(String name, ChatClient client, AtomicLong resumeAt) {
    Endpoint(String name, ChatClient client) {
      this(name, client, new AtomicLong());
    }
  }

  private final List<Endpoint> routes;
  private final long timeout, backoff;
  private final AtomicLong calls = new AtomicLong(),
      errors = new AtomicLong(),
      fallbacks = new AtomicLong(),
      elapsed = new AtomicLong(),
      limited = new AtomicLong(),
      hits = new AtomicLong(),
      reports = new AtomicLong();

  @Autowired
  Providers(Environment env, ChatClient.Builder builder) {
    this(
        configure(env, builder),
        env.getProperty("AI_TIMEOUT", Integer.class, 20) * 1000L,
        env.getProperty("prep.ai.backoff-ms", Long.class, 30000L));
  }

  Providers(List<Endpoint> routes, long timeout, long backoff) {
    this.routes = routes;
    this.timeout = Math.max(1, timeout);
    this.backoff = Math.max(1, backoff);
  }

  private static List<Endpoint> configure(Environment e, ChatClient.Builder b) {
    String provider = e.getProperty("AI_PROVIDER", "cloud");
    if (Set.of("ollama", "hosted").contains(provider))
      return List.of(new Endpoint(provider, b.build()));
    if (!provider.equals("cloud")) throw new IllegalArgumentException("Unsupported AI_PROVIDER");
    List<Endpoint> list = new ArrayList<>();
    for (String name : List.of("gemini", "groq")) {
      String key = e.getProperty(name.toUpperCase(Locale.ROOT) + "_API_KEY", "");
      if (key.isBlank()) continue;
      boolean google = name.equals("gemini");
      list.add(
          endpoint(
              e,
              name,
              key,
              google ? "https://generativelanguage.googleapis.com" : "https://api.groq.com"));
    }
    return List.copyOf(list);
  }

  static Endpoint endpoint(Environment e, String name, String key, String host) {
    boolean google = name.equals("gemini");
    var api =
        OpenAiApi.builder()
            .baseUrl(host)
            .completionsPath(
                google ? "/v1beta/openai/chat/completions" : "/openai/v1/chat/completions")
            .responseErrorHandler(new DefaultResponseErrorHandler())
            .apiKey(key)
            .build();
    var options =
        OpenAiChatOptions.builder()
            .model(e.getRequiredProperty("prep.ai." + name + "-model"))
            .maxTokens(e.getProperty("prep.ai.tokens", Integer.class, 1100))
            .build();
    var model =
        OpenAiChatModel.builder()
            .openAiApi(api)
            .defaultOptions(options)
            .retryTemplate(RetryTemplate.builder().maxAttempts(1).build())
            .build();
    return new Endpoint(name, ChatClient.create(model));
  }

  boolean available() {
    return !routes.isEmpty();
  }

  void hit() {
    hits.incrementAndGet();
  }

  void report() {
    reports.incrementAndGet();
  }

  Map<String, Object> metrics() {
    return Map.of(
        "calls",
        calls.get(),
        "errors",
        errors.get(),
        "fallbacks",
        fallbacks.get(),
        "cacheHits",
        hits.get(),
        "reports",
        reports.get(),
        "limited",
        limited.get(),
        "meanMs",
        elapsed.get() / Math.max(1, calls.get()),
        "providers",
        routes.stream().map(Endpoint::name).toList());
  }

  // One attempt per provider. A 429 opens a cooldown instead of blocking request threads.
  <T> T run(Function<ChatClient, T> request) throws InterruptedException {
    return run(request, () -> true);
  }

  <T> T run(Function<ChatClient, T> request, java.util.function.BooleanSupplier canRetry)
      throws InterruptedException {
    for (int i = 0; i < routes.size() && canRetry.getAsBoolean(); i++) {
      Endpoint route = routes.get(i);
      if (route.resumeAt.get() > System.currentTimeMillis()) continue;
      long start = System.nanoTime();
      calls.incrementAndGet();
      if (i > 0) fallbacks.incrementAndGet();
      var task = new FutureTask<T>(() -> Objects.requireNonNull(request.apply(route.client)));
      Thread.startVirtualThread(task);
      try {
        return task.get(timeout, TimeUnit.MILLISECONDS);
      } catch (TimeoutException | ExecutionException e) {
        errors.incrementAndGet();
        for (Throwable cause = e; cause != null; cause = cause.getCause()) {
          org.springframework.http.HttpHeaders headers;
          if (cause
                  instanceof
                  org.springframework.web.reactive.function.client.WebClientResponseException web
              && web.getStatusCode().value() == 429) headers = web.getHeaders();
          else if (cause instanceof RestClientResponseException ex
              && ex.getStatusCode().value() == 429) headers = ex.getResponseHeaders();
          else continue;
          limited.incrementAndGet();
          long delay = backoff;
          if (headers != null) {
            try {
              delay =
                  Math.max(
                      delay,
                      1000L * Math.min(3600, Integer.parseInt(headers.getFirst("Retry-After"))));
            } catch (NumberFormatException ignored) {
            }
          }
          route.resumeAt.accumulateAndGet(System.currentTimeMillis() + delay, Math::max);
          break;
        }
      } finally {
        task.cancel(true);
        elapsed.addAndGet((System.nanoTime() - start) / 1000000);
      }
    }
    throw new IllegalStateException("No AI provider available");
  }
}
