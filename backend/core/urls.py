from django.urls import include, path
from rest_framework.routers import DefaultRouter

from core.api import views_admin as a
from core.api import views_auth as auth
from core.api import views_expert as e
from core.api import views_participant as p

router = DefaultRouter()
router.register("skills", a.SkillViewSet, basename="skill")
router.register("jobs", a.JobProfileViewSet, basename="job")
router.register("participants", a.ParticipantViewSet, basename="participant")
router.register("cvs", a.CVViewSet, basename="cv")
router.register("batches", a.BatchViewSet, basename="batch")
router.register("unmatched", a.UnmatchedViewSet, basename="unmatched")
router.register("experts", a.ExpertViewSet, basename="expert")
router.register("assignments", a.AssignmentViewSet, basename="assignment")
router.register("audit", a.AuditLogViewSet, basename="audit")

urlpatterns = [
    # Auth
    path("auth/participant-login/", auth.participant_login),
    path("auth/staff-login/", auth.staff_login),
    path("auth/logout/", auth.logout),
    path("auth/me/", auth.me),
    # Participant
    path("p/me/", p.me),
    path("p/consent/", p.consent),
    path("p/jobs/", p.jobs),
    path("p/target-jobs/", p.target_jobs),
    path("p/cv/", p.upload_cv),
    path("p/report/", p.report),
    path("p/report.pdf", p.report_pdf),
    # Expert
    path("expert/assignments/", e.assignments),
    path("expert/assignments/<int:pk>/", e.assignment_detail),
    path("expert/assignments/<int:pk>/submit/", e.submit),
    path("expert/skills/", e.skills),
    # Admin / research
    path("admin/stats/", a.stats),
    path("admin/study/", a.study),
    path("admin/disagreements/", a.disagreements),
    path("admin/export/<str:kind>.csv", a.export),
    path("admin/", include(router.urls)),
]
