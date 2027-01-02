package com.preppath.auth;

import java.security.*;
import java.time.*;
import java.util.*;
import org.springframework.boot.*;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
class AuthService implements ApplicationRunner {
  final Accounts users;
  final BCryptPasswordEncoder bcrypt;
  final JwtEncoder encoder;
  final JdbcTemplate db;
  final Environment env;

  boolean secure() {
    return env.getProperty("COOKIE_SECURE", Boolean.class, true);
  }

  AuthService(
      Accounts users,
      BCryptPasswordEncoder bcrypt,
      JwtEncoder encoder,
      JdbcTemplate db,
      Environment env) {
    this.users = users;
    this.bcrypt = bcrypt;
    this.encoder = encoder;
    this.db = db;
    this.env = env;
  }

  record Profile(long id, String name, String email, String role, Integer target, int hours) {}

  record Login(String token, Profile profile) {}

  record Session(String refresh, Login result) {}

  public void run(ApplicationArguments args) {
    for (String type : List.of("DEMO", "ADMIN")) {
      String pwd = env.getProperty(type + "_PASSWORD", "");
      String mail = type.toLowerCase(Locale.ROOT) + "@preppath.test";
      if (pwd.length() >= 10 && users.findByEmail(mail) == null) {
        var u = create(type.equals("DEMO") ? "Demo student" : "Administrator", mail, pwd);
        if (type.equals("ADMIN")) u.role = type;
        else u.target = 26;
        users.save(u);
      }
    }
  }

  Account create(String name, String email, String password) {
    var u = new Account();
    u.name = name.trim();
    u.email = email.toLowerCase(Locale.ROOT);
    if (password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      throw new IllegalArgumentException();
    u.passwordHash = bcrypt.encode(password);
    return users.save(u);
  }

  Profile profile(Account a) {
    return new Profile(a.id, a.name, a.email, a.role, a.target, a.hours);
  }

  Account get(String id) {
    return users.findById(Long.valueOf(id)).orElseThrow();
  }

  private String hash(String s) {
    try {
      return HexFormat.of()
          .formatHex(
              MessageDigest.getInstance("SHA-256")
                  .digest(s.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  ResponseStatusException denied() {
    return new ResponseStatusException(
        HttpStatus.UNAUTHORIZED, "Sign in again or check credentials.");
  }

  Session login(String email, String password) {
    var u = users.findByEmail(email.toLowerCase(Locale.ROOT));
    if (u == null || !u.enabled || !bcrypt.matches(password, u.passwordHash)) throw denied();
    return issue(u);
  }

  Session issue(Account a) {
    if (!a.enabled) throw denied();
    var now = Instant.now();
    var claims =
        JwtClaimsSet.builder()
            .issuedAt(now)
            .subject(a.id.toString())
            .expiresAt(now.plusSeconds(900))
            .claim("role", a.role)
            .build();
    var jwt =
        encoder.encode(
            JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims));
    String token = UUID.randomUUID().toString() + UUID.randomUUID();
    db.update("insert into sessions values(?,?,now()+interval '7 days')", hash(token), a.id);
    return new Session(token, new Login(jwt.getTokenValue(), profile(a)));
  }

  Session refresh(String token) {
    var ids =
        db.queryForList(
            "delete from sessions where token=? and expires>now() returning uid",
            Long.class,
            hash(token));
    if (ids.isEmpty()) throw denied();
    return issue(get(ids.getFirst().toString()));
  }

  void logout(String token) {
    db.update("delete from sessions where token=? or expires<=now()", hash(token));
  }

  Profile update(String id, String name, Integer target, int hours) {
    var a = get(id);
    a.name = name.trim();
    a.target = target;
    a.hours = hours;
    return profile(users.save(a));
  }
}
