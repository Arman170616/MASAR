"""Masar data model. No personal details (name, phone, email) are stored for
participants: they are identified only by their invite code."""
from django.contrib.auth.models import AbstractUser
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "admin", "Admin / researcher"
        EXPERT = "expert", "Expert rater"
        PARTICIPANT = "participant", "Participant"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.PARTICIPANT)


class StudyConfig(models.Model):
    """Singleton row. Once frozen, prompt/model/taxonomy/job profiles are locked."""

    frozen = models.BooleanField(default=False)
    frozen_at = models.DateTimeField(null=True, blank=True)
    frozen_model = models.CharField(max_length=100, blank=True)
    frozen_prompt_hash = models.CharField(max_length=64, blank=True)
    disagreement_threshold = models.PositiveSmallIntegerField(
        default=2, help_text="Match-rating gap (1-5 scale) that triggers adjudication"
    )

    @classmethod
    def get(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class Skill(models.Model):
    name_en = models.CharField(max_length=200, unique=True)
    name_ar = models.CharField(max_length=200, blank=True)
    synonyms = models.JSONField(default=list, blank=True)
    category = models.CharField(max_length=100, blank=True)

    class Meta:
        ordering = ["category", "name_en"]

    def __str__(self):
        return self.name_en


class JobProfile(models.Model):
    title_en = models.CharField(max_length=200)
    title_ar = models.CharField(max_length=200, blank=True)
    sector = models.CharField(max_length=100, blank=True)
    source = models.CharField(max_length=500, blank=True, help_text="Job ad URL or occupational standard")
    skills = models.ManyToManyField(Skill, through="JobSkill", related_name="jobs")

    class Meta:
        ordering = ["title_en"]

    def __str__(self):
        return self.title_en


class JobSkill(models.Model):
    job = models.ForeignKey(JobProfile, on_delete=models.CASCADE, related_name="job_skills")
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE)
    weight = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(3)], default=2)

    class Meta:
        unique_together = ("job", "skill")


class Participant(models.Model):
    class Group(models.TextChoices):
        A = "A", "Group A (immediate report)"
        B = "B", "Group B (delayed report)"

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="participant")
    code = models.CharField(max_length=20, unique=True)
    group = models.CharField(max_length=1, choices=Group.choices, default=Group.A)
    consent_at = models.DateTimeField(null=True, blank=True)
    report_release_at = models.DateTimeField(null=True, blank=True)
    gender = models.CharField(max_length=20, blank=True)
    field = models.CharField(max_length=100, blank=True)
    qualification = models.CharField(max_length=100, blank=True)
    preferred_language = models.CharField(max_length=2, default="ar")
    target_jobs = models.ManyToManyField(JobProfile, blank=True, related_name="participants")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["code"]

    def __str__(self):
        return self.code

    @property
    def report_released(self):
        if self.group == self.Group.A:
            return True
        return bool(self.report_release_at and timezone.now() >= self.report_release_at)


class CV(models.Model):
    class Status(models.TextChoices):
        UPLOADED = "uploaded"
        QUEUED = "queued"
        PROCESSING = "processing"
        DONE = "done"
        ERROR = "error"

    participant = models.ForeignKey(Participant, on_delete=models.CASCADE, related_name="cvs")
    language = models.CharField(max_length=10, blank=True)
    original_ext = models.CharField(max_length=10)
    file_path = models.CharField(max_length=500, help_text="Encrypted file, relative to PRIVATE_MEDIA_ROOT")
    anon_text = models.TextField(blank=True)
    anonymisation_log = models.JSONField(default=dict, blank=True, help_text="Counts per category, never values")
    used_ocr = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.UPLOADED)
    current_step = models.CharField(max_length=50, blank=True)
    error = models.TextField(blank=True)
    model_version = models.CharField(max_length=100, blank=True)
    prompt_hash = models.CharField(max_length=64, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-uploaded_at"]


class Extraction(models.Model):
    cv = models.ForeignKey(CV, on_delete=models.CASCADE, related_name="extractions")
    skill = models.ForeignKey(Skill, on_delete=models.PROTECT, null=True, blank=True)
    raw_name = models.CharField(max_length=300)
    evidence_text = models.TextField(blank=True)
    confidence = models.FloatField(default=0)
    match_method = models.CharField(max_length=20, blank=True)  # llm_id / exact / synonym / fuzzy / none
    model_version = models.CharField(max_length=100)


class UnmatchedSkill(models.Model):
    """Skills the model found that could not be mapped to the taxonomy: admin review list."""

    raw_name = models.CharField(max_length=300)
    extraction = models.OneToOneField(Extraction, on_delete=models.CASCADE, related_name="unmatched")
    resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class Match(models.Model):
    cv = models.ForeignKey(CV, on_delete=models.CASCADE, related_name="matches")
    job = models.ForeignKey(JobProfile, on_delete=models.CASCADE)
    score = models.FloatField()
    found_skills = models.JSONField(default=list)
    missing_skills = models.JSONField(default=list)
    priority_skills = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("cv", "job")


class ExpertAssignment(models.Model):
    expert = models.ForeignKey(User, on_delete=models.CASCADE, related_name="assignments")
    cv = models.ForeignKey(CV, on_delete=models.CASCADE, related_name="assignments")
    round = models.PositiveSmallIntegerField(default=1, help_text="1 = blind rating, 2 = adjudication")
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("expert", "cv", "round")


class ExpertRating(models.Model):
    assignment = models.ForeignKey(ExpertAssignment, on_delete=models.CASCADE, related_name="ratings")
    expert = models.ForeignKey(User, on_delete=models.CASCADE)
    cv = models.ForeignKey(CV, on_delete=models.CASCADE, related_name="expert_ratings")
    job = models.ForeignKey(JobProfile, on_delete=models.CASCADE)
    skills = models.ManyToManyField(Skill, blank=True)
    match_rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    round = models.PositiveSmallIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("expert", "cv", "job", "round")


class BatchJob(models.Model):
    class Status(models.TextChoices):
        RUNNING = "running"
        DONE = "done"

    group = models.CharField(max_length=1, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.RUNNING)
    cv_ids = models.JSONField(default=list)
    total = models.PositiveIntegerField(default=0)
    done = models.PositiveIntegerField(default=0)
    failed = models.PositiveIntegerField(default=0)
    started_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-started_at"]


class AuditLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    username = models.CharField(max_length=150, blank=True)
    action = models.CharField(max_length=100)
    target = models.CharField(max_length=300, blank=True)
    details = models.JSONField(default=dict, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-timestamp"]
