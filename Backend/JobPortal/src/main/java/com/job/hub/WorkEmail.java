package com.job.hub;

import com.github.benmanes.caffeine.cache.*;
import com.job.entity.User;
import com.job.exception.BadRequestException;
import jakarta.persistence.EntityManager;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.mail.*;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@lombok.RequiredArgsConstructor
public class WorkEmail {

  private final JavaMailSender mail;
  private final EntityManager em;

  @Value("${app.email.from}")
  String from;

  record Challenge(String email, String code, int attempts, long expires) {}

  private final SecureRandom rng = new SecureRandom();
  private final Cache<Long, Challenge> codes = Caffeine.newBuilder()
    .maximumSize(10000)
    .expireAfterWrite(Duration.ofMinutes(5))
    .build();
  private static final Set<String> free = Set.of(
    "gmail",
    "googlemail",
    "hotmail",
    "yahoo",
    "outlook",
    "live",
    "msn",
    "icloud",
    "proton",
    "protonmail",
    "aol",
    "gmx",
    "yandex",
    "zoho",
    "mailinator",
    "tempmail"
  );

  static String domain(String email) {
    String d = email.substring(email.lastIndexOf('@') + 1).toLowerCase(Locale.ROOT);
    if (
      !d.matches("[a-z0-9-]+(\\.[a-z0-9-]+)*\\.[a-z]{2,}") ||
      Arrays.stream(d.split("\\.")).anyMatch(free::contains)
    ) throw new BadRequestException("Use a company email address.");
    return d;
  }

  public void request(User u, String email) {
    domain(email);
    String code = String.format(Locale.ROOT, "%06d", rng.nextInt(1000000));
    var msg = new SimpleMailMessage();
    msg.setTo(email);
    msg.setFrom(from);
    msg.setSubject("Verify your work email for HireHub");
    msg.setText("Your code is " + code + ". It expires in five minutes.");
    mail.send(msg);
    codes.put(u.getId(), new Challenge(email, code, 0, System.currentTimeMillis() + 300000L));
  }

  @Transactional
  @CacheEvict(value = "companyReviews", allEntries = true)
  public void confirm(User u, String email, String code) {
    String d = domain(email);
    var challenge = codes.asMap().remove(u.getId());
    if (
      challenge == null ||
      System.currentTimeMillis() >= challenge.expires ||
      !challenge.email.equalsIgnoreCase(email) ||
      !challenge.code.equals(code)
    ) {
      if (challenge != null && challenge.attempts < 4) codes
        .asMap()
        .putIfAbsent(
          u.getId(),
          new Challenge(challenge.email, challenge.code, challenge.attempts + 1, challenge.expires)
        );
      throw new BadRequestException("Incorrect or expired code.");
    }
    var profile = em.find(User.class, u.getId());
    profile.setVerifiedEmployee(true);
    profile.setVerifiedDomain(d);
    for (var review : em
      .createQuery("from CompanyReview where reviewer=:u", CompanyReview.class)
      .setParameter("u", u)
      .getResultList())
      review.isVerifiedEmployee = verified(profile, review.companyName);
  }

  static boolean verified(User u, String company) {
    if (!u.isVerifiedEmployee() || u.getVerifiedDomain() == null) return false;
    String label = company.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    String[] parts = u.getVerifiedDomain().split("\\.");
    int index = parts.length - 2;
    if (
      index > 0 &&
      parts[index + 1].length() == 2 &&
      Set.of("co", "com", "org", "net", "ac", "edu").contains(parts[index])
    ) index--;
    return parts[index].replace("-", "").equals(label);
  }
}
