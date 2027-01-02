package com.preppath.auth;

import jakarta.persistence.*;
import org.springframework.data.jpa.repository.JpaRepository;

@Entity
@Table(name = "users")
class Account {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  String email, passwordHash, name, role = "STUDENT";
  boolean enabled = true;
  Integer target, hours = 10;
}

interface Accounts extends JpaRepository<Account, Long> {
  Account findByEmail(String email);
}
