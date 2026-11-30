from django.db import transaction
from rest_framework import serializers

from core.models import (
    CV,
    AuditLog,
    BatchJob,
    ExpertAssignment,
    Extraction,
    JobProfile,
    JobSkill,
    Match,
    Participant,
    Skill,
    UnmatchedSkill,
    User,
)


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ["id", "name_en", "name_ar", "synonyms", "category"]

    def validate_synonyms(self, value):
        if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
            raise serializers.ValidationError("Synonyms must be a list of strings")
        return [v.strip() for v in value if v.strip()]


class JobSkillSerializer(serializers.ModelSerializer):
    skill_id = serializers.PrimaryKeyRelatedField(source="skill", queryset=Skill.objects.all())
    name_en = serializers.CharField(source="skill.name_en", read_only=True)
    name_ar = serializers.CharField(source="skill.name_ar", read_only=True)

    class Meta:
        model = JobSkill
        fields = ["skill_id", "name_en", "name_ar", "weight"]


class JobProfileSerializer(serializers.ModelSerializer):
    skills = JobSkillSerializer(source="job_skills", many=True, required=False)

    class Meta:
        model = JobProfile
        fields = ["id", "title_en", "title_ar", "sector", "source", "skills"]

    def _save_skills(self, job, skills):
        if skills is None:
            return
        job.job_skills.all().delete()
        seen = set()
        for s in skills:
            if s["skill"].id in seen:
                continue
            seen.add(s["skill"].id)
            JobSkill.objects.create(job=job, skill=s["skill"], weight=s.get("weight", 2))

    @transaction.atomic
    def create(self, validated_data):
        skills = validated_data.pop("job_skills", [])
        job = JobProfile.objects.create(**validated_data)
        self._save_skills(job, skills)
        return job

    @transaction.atomic
    def update(self, instance, validated_data):
        skills = validated_data.pop("job_skills", None)
        for k, v in validated_data.items():
            setattr(instance, k, v)
        instance.save()
        self._save_skills(instance, skills)
        return instance


class JobPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobProfile
        fields = ["id", "title_en", "title_ar", "sector"]


class ParticipantSerializer(serializers.ModelSerializer):
    target_job_ids = serializers.PrimaryKeyRelatedField(
        source="target_jobs", many=True, queryset=JobProfile.objects.all(), required=False
    )
    cv_status = serializers.SerializerMethodField()
    cv_id = serializers.SerializerMethodField()

    class Meta:
        model = Participant
        fields = [
            "id", "code", "group", "consent_at", "report_release_at", "gender", "field",
            "qualification", "preferred_language", "target_job_ids", "cv_status", "cv_id", "created_at",
        ]
        read_only_fields = ["code", "consent_at", "created_at"]

    def _latest(self, obj):
        cvs = list(obj.cvs.all())
        return cvs[0] if cvs else None

    def get_cv_status(self, obj):
        cv = self._latest(obj)
        return cv.status if cv else None

    def get_cv_id(self, obj):
        cv = self._latest(obj)
        return cv.id if cv else None


class ExtractionSerializer(serializers.ModelSerializer):
    skill_name = serializers.CharField(source="skill.name_en", default=None, read_only=True)
    skill_name_ar = serializers.CharField(source="skill.name_ar", default=None, read_only=True)

    class Meta:
        model = Extraction
        fields = ["id", "skill", "skill_name", "skill_name_ar", "raw_name", "evidence_text", "confidence", "match_method", "model_version"]


class MatchSerializer(serializers.ModelSerializer):
    job_title_en = serializers.CharField(source="job.title_en", read_only=True)
    job_title_ar = serializers.CharField(source="job.title_ar", read_only=True)

    class Meta:
        model = Match
        fields = ["job", "job_title_en", "job_title_ar", "score", "found_skills", "missing_skills", "priority_skills"]


class CVAdminSerializer(serializers.ModelSerializer):
    participant_code = serializers.CharField(source="participant.code", read_only=True)
    group = serializers.CharField(source="participant.group", read_only=True)

    class Meta:
        model = CV
        fields = [
            "id", "participant_code", "group", "language", "original_ext", "status", "current_step", "error",
            "used_ocr", "anonymisation_log", "model_version", "prompt_hash", "uploaded_at", "processed_at",
        ]


class CVAdminDetailSerializer(CVAdminSerializer):
    extractions = ExtractionSerializer(many=True, read_only=True)
    matches = MatchSerializer(many=True, read_only=True)

    class Meta(CVAdminSerializer.Meta):
        fields = CVAdminSerializer.Meta.fields + ["anon_text", "extractions", "matches"]


class BatchJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = BatchJob
        fields = ["id", "group", "status", "total", "done", "failed", "started_at", "finished_at"]


class UnmatchedSerializer(serializers.ModelSerializer):
    evidence = serializers.CharField(source="extraction.evidence_text", read_only=True)
    cv_id = serializers.IntegerField(source="extraction.cv_id", read_only=True)

    class Meta:
        model = UnmatchedSkill
        fields = ["id", "raw_name", "evidence", "cv_id", "resolved", "created_at"]


class ExpertSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=10)
    open_assignments = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "password", "is_active", "open_assignments"]

    def get_open_assignments(self, obj):
        return obj.assignments.filter(completed_at__isnull=True).count()

    def create(self, validated_data):
        return User.objects.create_user(role=User.Role.EXPERT, **validated_data)


class AssignmentAdminSerializer(serializers.ModelSerializer):
    expert_username = serializers.CharField(source="expert.username", read_only=True)
    participant_code = serializers.CharField(source="cv.participant.code", read_only=True)

    class Meta:
        model = ExpertAssignment
        fields = ["id", "expert", "expert_username", "cv", "participant_code", "round", "completed_at", "created_at"]


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = ["id", "username", "action", "target", "details", "timestamp"]
