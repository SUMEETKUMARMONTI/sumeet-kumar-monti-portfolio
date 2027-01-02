package com.preppath.auth;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.*;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class Security {
  @Bean
  BCryptPasswordEncoder passwords() {
    return new BCryptPasswordEncoder(11);
  }

  @Bean
  SecretKeySpec signing(@Value("${JWT_SECRET}") String key) {
    if (key.length() < 32)
      throw new IllegalStateException("Set JWT_SECRET to at least 32 random characters");
    return new SecretKeySpec(key.getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA256");
  }

  @Bean
  JwtEncoder encoder(SecretKeySpec key) {
    return new NimbusJwtEncoder(new ImmutableSecret<>(key));
  }

  @Bean
  JwtDecoder decoder(SecretKeySpec key, Accounts accounts) {
    var decoder = NimbusJwtDecoder.withSecretKey(key).build();
    return raw -> {
      var jwt = decoder.decode(raw);
      var a =
          accounts
              .findById(Long.valueOf(jwt.getSubject()))
              .orElseThrow(() -> new BadJwtException("Unknown user"));
      if (!a.enabled || !a.role.equals(jwt.getClaimAsString("role")))
        throw new BadJwtException("Account disabled");
      return jwt;
    };
  }

  @Bean
  SecurityFilterChain chain(HttpSecurity http) throws Exception {
    var roles = new JwtGrantedAuthoritiesConverter();
    roles.setAuthoritiesClaimName("role");
    roles.setAuthorityPrefix("ROLE_");
    var converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(roles);
    return http.csrf(c -> c.disable())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(
            r ->
                r.requestMatchers(
                        "/api/v1/auth/**",
                        "/api/v1/quick/questions",
                        "/api/v1/shared",
                        "/api/v1/quick/score",
                        "/api/v1/quick/report",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/v3/api-docs/**",
                        "/error")
                    .permitAll()
                    .requestMatchers("/api/v1/admin/**")
                    .hasRole("ADMIN")
                    .anyRequest()
                    .authenticated())
        .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(converter)))
        .build();
  }
}
