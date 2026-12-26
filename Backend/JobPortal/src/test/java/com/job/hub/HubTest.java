package com.job.hub;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.job.entity.Application;
import com.job.entity.CompanyTenant;
import com.job.entity.Employer;
import com.job.entity.Job;
import com.job.entity.JobSeeker;
import com.job.enums.JobType;
import com.job.enums.Role;
import com.job.enums.WorkMode;
import com.job.exception.BadRequestException;
import com.job.repository.ApplicationRepository;
import com.job.repository.CompanyTenantRepository;
import com.job.repository.EmployerRepository;
import com.job.repository.JobRepository;
import com.job.repository.JobSeekerRepository;
import com.job.security.JwtUtil;
import com.job.service.interfaces.EmailService;
import com.job.service.interfaces.FileStorageService;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class HubTest {

  @org.springframework.boot.test.web.server.LocalServerPort
  int port;

  @Test
  void liveStompHandshakeAndPrivateNotification() throws Exception {
    var user = jobSeekerRepository.findAll().get(0);
    String token = jwtUtil.generateToken(user.getUsername());
    var received = new java.util.concurrent.LinkedBlockingQueue<String>();
    var client = java.net.http.HttpClient.newHttpClient();
    var ws = client
      .newWebSocketBuilder()
      .subprotocols("v12.stomp", "jwt." + token)
      .buildAsync(
        java.net.URI.create("ws://localhost:" + port + "/ws-chat"),
        new java.net.http.WebSocket.Listener() {
          public java.util.concurrent.CompletionStage<?> onText(
            java.net.http.WebSocket socket,
            CharSequence msg,
            boolean last
          ) {
            received.add(msg.toString());
            socket.request(1);
            return null;
          }
        }
      )
      .join();
    try {
      ws.sendText("CONNECT\naccept-version:1.2\nhost:localhost\n\n\0", true).join();
      assertTrue(received.poll(5, java.util.concurrent.TimeUnit.SECONDS).startsWith("CONNECTED"));
      ws.sendText("SUBSCRIBE\nid:0\ndestination:/user/queue/events\n\n\0", true).join();
      org.awaitility.Awaitility.await().untilAsserted(() -> {
        broker.convertAndSendToUser(user.getId().toString(), "/queue/events", "refresh");
        assertTrue(received.stream().anyMatch(m -> m.contains("refresh")));
      });
    } finally {
      ws.abort();
    }
  }

  @Autowired
  org.springframework.messaging.simp.SimpMessagingTemplate broker;

  @MockitoBean
  JavaMailSender mail;

  @MockitoBean
  FileStorageService files;

  @MockitoBean
  EmailService emailService;

  @Autowired
  ApplicationRepository apps;

  @Autowired
  com.fasterxml.jackson.databind.ObjectMapper json;

  @Test
  void rejectFreeMail() {
    for (String d : List.of("gmail.com", "OUTLOOK.COM", "yahoo.co.uk", "hotmail.com", "mailinator.com"))
      assertThrows(BadRequestException.class, () -> WorkEmail.domain("test@" + d));
  }

  @Test
  void detectSkills() {
    assertEquals(java.util.Set.of("Java", "Node.js", "SQL"), SkillMatchService.detect("JAVA nodejs sql"));
    assertFalse(SkillMatchService.detect("Javascript").contains("Java"));
  }

  @Test
  void unrelatedUserCannotAccessRoom() {
    var room = new ChatRoom();
    room.seekerId = 1L;
    room.employerId = 2L;
    var stranger = new JobSeeker();
    stranger.setId(3L);
    assertFalse(new Chat(null, null).allowed(room, stranger));
  }

  @Test
  void coachProvidesLocalGuidanceWithoutProvider() {
    var provider = mock(com.job.service.impl.MockInterviewService.class);
    var user = new JobSeeker();
    user.setExtractedResumeText("Private resume");
    var result = new CandidateCoach(provider).answer(
      user,
      new CandidateCoach.Question("Java SQL", "java", "Next step?", "", false)
    );
    assertTrue(result.get("answer").contains("SQL"));
    verify(provider).coach(org.mockito.ArgumentMatchers.argThat(input -> !input.contains("Private resume")));
  }

  @Test
  void rejectMisleadingSubdomain() {
    var user = new JobSeeker();
    user.setVerifiedEmployee(true);
    user.setVerifiedDomain("acme.example.org");
    assertFalse(WorkEmail.verified(user, "Acme"));
  }

  @Test
  void missingJwtCannotUpgrade() throws Exception {
    mockMvc.perform(get("/ws-chat")).andExpect(status().isUnauthorized());
  }

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private JwtUtil jwtUtil;

  @Autowired
  private CompanyTenantRepository tenantRepository;

  @Autowired
  private EmployerRepository employerRepository;

  @Autowired
  private JobRepository jobRepository;

  @Autowired
  private JobSeekerRepository jobSeekerRepository;

  @Test
  void recruitingFlow() throws Exception {
    String suffix = UUID.randomUUID().toString().substring(0, 8);
    CompanyTenant tenant = tenantRepository.save(new CompanyTenant("MatchCo " + suffix));

    Employer employer = new Employer();
    employer.setName("Match Employer");
    employer.setUsername("emp_match_" + suffix);
    employer.setEmail("emp_match_" + suffix + "@example.com");
    employer.setPassword("encoded");
    employer.setRole(Role.EMPLOYER);
    employer.setCompanyName("MatchCo " + suffix);
    employer.setIndustry("Software");
    employer.setTenant(tenant);
    employer = employerRepository.save(employer);

    Job job = new Job();
    job.setTitle("Backend Engineer");
    job.setDescription("Build APIs");
    job.setLocation("Remote");
    job.setType(JobType.FULL_TIME);
    job.setWorkMode(WorkMode.REMOTE);
    job.setRequiredSkills(List.of("Java", "PostgreSQL", "Docker", "Kubernetes"));
    job.setPostedAt(LocalDateTime.now());
    job.setEmployer(employer);
    job.setTenant(tenant);
    job = jobRepository.save(job);

    JobSeeker seeker = new JobSeeker();
    seeker.setName("Match Seeker");
    seeker.setUsername("seeker_match_" + suffix);
    seeker.setEmail("seeker_match_" + suffix + "@example.com");
    seeker.setPassword("encoded");
    seeker.setRole(Role.JOB_SEEKER);
    seeker.setDob(LocalDate.of(1997, 3, 20));
    seeker.setResumeUrl("https://files.example.test/resume.pdf");
    seeker.setExtractedResumeText("Java backend developer experienced with Postgres and Docker.");
    seeker = jobSeekerRepository.save(seeker);

    String token = jwtUtil.generateToken(seeker.getUsername());

    String candidate = "Bearer " + token,
      owner = "Bearer " + jwtUtil.generateToken(employer.getUsername());
    mockMvc
      .perform(get("/jobs/" + job.getId()).header("Authorization", candidate))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.matchPercentage").value(75));
    mockMvc.perform(get("/jobs/" + job.getId())).andExpect(jsonPath("$.matchPercentage").doesNotExist());
    mockMvc
      .perform(
        post("/api/reviews")
          .header("Authorization", candidate)
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            """
            {"companyName":"Acme","overallRating":4,"cultureRating":3,"salaryGrowthRating":5,"pros":"Flexible","cons":"Busy","interviewDifficulty":"HARD"}
            """
          )
      )
      .andExpect(status().isOk());
    mockMvc
      .perform(get("/api/reviews?companyName=Acme"))
      .andExpect(jsonPath("$.overall").value(4))
      .andExpect(jsonPath("$.reviews[0].isVerifiedEmployee").value(false));
    mockMvc
      .perform(
        post("/api/company/verify-email")
          .header("Authorization", candidate)
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            """
            {"email":"test@acme.com"}
            """
          )
      )
      .andExpect(status().isOk());
    var sent = org.mockito.ArgumentCaptor.forClass(org.springframework.mail.SimpleMailMessage.class);
    verify(mail).send(sent.capture());
    String code = sent.getValue().getText().split(" ")[3].substring(0, 6);
    mockMvc
      .perform(
        post("/api/company/verify-email/confirm")
          .header("Authorization", candidate)
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            """
            {"email":"test@acme.com","code":"%s"}
            """.formatted(code)
          )
      )
      .andExpect(status().isOk());
    mockMvc
      .perform(get("/api/reviews?companyName=Acme"))
      .andExpect(jsonPath("$.reviews[0].isVerifiedEmployee").value(true));
    mockMvc
      .perform(
        post("/api/discussions")
          .header("Authorization", owner)
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            """
            {"companyName":"Acme","content":"How is onboarding?"}
            """
          )
      )
      .andExpect(status().isOk());
    var qs = mockMvc.perform(get("/api/discussions?companyName=Acme")).andReturn();
    var qid = json.readTree(qs.getResponse().getContentAsString()).get(0).get("id");
    mockMvc
      .perform(
        post("/api/discussions")
          .header("Authorization", candidate)
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            """
            {"companyName":"Acme","content":"One week","parentId":%s}
            """.formatted(qid)
          )
      )
      .andExpect(status().isOk());
    mockMvc
      .perform(get("/api/discussions?companyName=Acme"))
      .andExpect(jsonPath("$[0].isVerifiedEmployee").value(true));
    var a = new Application();
    a.setTenant(tenant);
    a.setJob(job);
    a.setJobSeeker(seeker);
    a.setAppliedAt(LocalDateTime.now());
    a.setResumeUrl(seeker.getResumeUrl());
    a = apps.save(a);
    when(files.getDownloadUrl(anyString())).thenReturn(seeker.getResumeUrl());
    mockMvc
      .perform(get("/api/employer/applications/" + a.getId() + "/resume").header("Authorization", owner))
      .andExpect(status().isOk());
    assertNotNull(apps.findById(a.getId()).orElseThrow().getResumeViewedAt());
    mockMvc
      .perform(
        patch("/api/employer/applications/bulk-status")
          .header("Authorization", owner)
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            """
            {"applicationIds":[%d],"status":"INTERVIEW"}
            """.formatted(a.getId())
          )
      )
      .andExpect(status().isOk());
    mockMvc
      .perform(get("/api/employer/analytics").header("Authorization", owner))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$[0].averageMatch").value(75))
      .andExpect(jsonPath("$[0].funnel.INTERVIEW").value(1));
    var rooms = mockMvc
      .perform(get("/api/chat/rooms").header("Authorization", candidate))
      .andExpect(status().isOk())
      .andReturn();
    String path =
      "/api/chat/rooms/" +
      json.readTree(rooms.getResponse().getContentAsString()).get(0).get("id") +
      "/messages";
    mockMvc
      .perform(
        post(path)
          .header("Authorization", candidate)
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            """
            {"content":"Hello"}
            """
          )
      )
      .andExpect(status().isOk());
    mockMvc
      .perform(get(path).header("Authorization", owner))
      .andExpect(jsonPath("$[0].content").value("Hello"));
    org.awaitility.Awaitility.await().untilAsserted(() ->
      mockMvc
        .perform(get("/api/notifications/unread-count").header("Authorization", owner))
        .andExpect(jsonPath("$").value(2))
    );
    mockMvc
      .perform(patch("/api/notifications/read-all").header("Authorization", owner))
      .andExpect(status().isOk());
    mockMvc
      .perform(get("/api/notifications/unread-count").header("Authorization", owner))
      .andExpect(jsonPath("$").value(0));
  }
}
