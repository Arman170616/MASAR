"""Step 5: normalisation to the taxonomy.

Order: the taxonomy ID chosen by the model (checked) -> exact name match ->
synonym match -> fuzzy match (>= 0.85 similarity). Anything unmatched goes to
the admin review list.

The plan names embedding similarity for the last step. The Claude API has no
embeddings endpoint, so fuzzy string similarity (RapidFuzz) is used here with
the same 0.85 threshold; swap in an embedding model later if needed.
"""
import re
import unicodedata

from rapidfuzz import fuzz, process

FUZZY_THRESHOLD = 85


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKC", s).lower().strip()
    s = re.sub(r"[ً-ْـ]", "", s)  # Arabic diacritics + tatweel
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ة", "ه").replace("ى", "ي")
    return re.sub(r"[\s\-_/.]+", " ", s)


class Normaliser:
    def __init__(self, skills):
        self.by_id = {s.id: s for s in skills}
        self.lookup = {}
        for s in skills:
            for name in [s.name_en, s.name_ar]:
                if name:
                    self.lookup.setdefault(norm(name), (s, "exact"))
        for s in skills:
            for syn in s.synonyms or []:
                self.lookup.setdefault(norm(syn), (s, "synonym"))
        self.choices = list(self.lookup.keys())

    def match(self, name: str, taxonomy_id=None):
        """Returns (skill or None, method)."""
        key = norm(name)
        if taxonomy_id and taxonomy_id in self.by_id:
            skill = self.by_id[taxonomy_id]
            # Trust the model's ID only when it is plausibly the same skill
            if key in self.lookup and self.lookup[key][0].id != skill.id:
                return self.lookup[key][0], self.lookup[key][1]
            return skill, "llm_id"
        if key in self.lookup:
            return self.lookup[key]
        if self.choices:
            best = process.extractOne(key, self.choices, scorer=fuzz.token_sort_ratio)
            if best and best[1] >= FUZZY_THRESHOLD:
                return self.lookup[best[0]][0], "fuzzy"
        return None, "none"
