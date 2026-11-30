"""Step 6: weighted coverage score per target job, and step 7 gap list.

Score_j = 100 * sum(w_s * f_s) / sum(w_s)   over skills s in job j
w_s = weight of skill s in job j (1-3); f_s = 1 if found in the CV, else 0.
Missing skills are sorted by weight (high first); the top 3 are priorities.
"""


def skill_dict(skill, weight):
    return {"id": skill.id, "name_en": skill.name_en, "name_ar": skill.name_ar, "weight": weight}


def score_job(job, found_skill_ids: set[int]) -> dict:
    found, missing = [], []
    total_w = got_w = 0
    for js in job.job_skills.select_related("skill").all():
        total_w += js.weight
        if js.skill_id in found_skill_ids:
            got_w += js.weight
            found.append(skill_dict(js.skill, js.weight))
        else:
            missing.append(skill_dict(js.skill, js.weight))
    missing.sort(key=lambda s: (-s["weight"], s["name_en"]))
    found.sort(key=lambda s: (-s["weight"], s["name_en"]))
    score = round(100 * got_w / total_w, 1) if total_w else 0.0
    return {"score": score, "found": found, "missing": missing, "priority": missing[:3]}
