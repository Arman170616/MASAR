from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from . import models

admin.site.register(models.User, UserAdmin)
UserAdmin.fieldsets += (("Masar", {"fields": ("role",)}),)
for m in (models.Skill, models.JobProfile, models.JobSkill, models.Participant, models.CV, models.Extraction,
          models.Match, models.ExpertAssignment, models.ExpertRating, models.BatchJob, models.AuditLog,
          models.StudyConfig, models.UnmatchedSkill):
    admin.site.register(m)
