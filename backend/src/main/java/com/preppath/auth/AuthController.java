package com.preppath.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class AuthController {
  final AuthService service;

  AuthController(AuthService service) {
    this.service = service;
  }

  record Signup(
      @NotBlank @Size(max = 60) String name,
      @Email @NotBlank @Size(max = 254) String email,
      @Size(min = 10, max = 72) @NotBlank String password) {}

  record Login(@Email @NotBlank String email, @NotBlank @Size(max = 72) String password) {}

  record Edit(
      @NotBlank @Size(max = 60) String name,
      @Min(1) @Max(36) Integer target,
      @Min(1) @Max(100) int hours) {}

  String cookie(String value, int seconds) {
    return ResponseCookie.from("refresh", value)
        .httpOnly(true)
        .secure(service.secure())
        .sameSite("Strict")
        .path("/api/v1/auth")
        .maxAge(seconds)
        .build()
        .toString();
  }

  ResponseEntity<?> response(AuthService.Session s) {
    return ResponseEntity.ok().header("Set-Cookie", cookie(s.refresh(), 604800)).body(s.result());
  }

  @PostMapping("/auth/register")
  ResponseEntity<?> register(@Valid @RequestBody Signup s) {
    if (s.email.toLowerCase(java.util.Locale.ROOT).endsWith("@preppath.test"))
      throw new IllegalArgumentException();
    return response(service.issue(service.create(s.name, s.email, s.password)));
  }

  @PostMapping("/auth/login")
  ResponseEntity<?> login(@Valid @RequestBody Login s) {
    return response(service.login(s.email, s.password));
  }

  @PostMapping(value = "/auth/refresh", headers = "X-PrepPath=1")
  ResponseEntity<?> refresh(@CookieValue(defaultValue = "") String refresh) {
    return response(service.refresh(refresh));
  }

  @PostMapping(value = "/auth/logout", headers = "X-PrepPath=1")
  ResponseEntity<?> logout(@CookieValue(defaultValue = "") String refresh) {
    service.logout(refresh);
    return ResponseEntity.ok().header("Set-Cookie", cookie("", 0)).build();
  }

  @GetMapping("/profile")
  Object me(Principal p) {
    return service.profile(service.get(p.getName()));
  }

  @PutMapping("/profile")
  Object edit(Principal p, @Valid @RequestBody Edit e) {
    return service.update(p.getName(), e.name, e.target, e.hours);
  }
}
