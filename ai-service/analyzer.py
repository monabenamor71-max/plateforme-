import re
from typing import List, Dict, Any
from config_manager import load_config

MARKETING_SKILLS = [
    "seo", "sem", "google ads", "facebook ads", "content marketing",
    "email marketing", "copywriting", "social media", "analytics",
    "branding", "communication", "growth hacking", "a/b testing",
    "crm", "hubspot", "salesforce", "inbound", "influencer marketing",
    "référencement", "publicité", "stratégie digitale", "marketing digital",
    "community management", "réseaux sociaux", "e-commerce", "storytelling",
    "brand identity", "market research", "digital strategy", "paid media",
    "power bi", "business intelligence", "python", "sql", "excel",
    "tableau", "data", "reporting", "dashboard", "gestion de projet",
    "analyse", "base de données", "machine learning", "informatique"
]

SKILLS_SYNONYMS = {
    "seo": ["seo", "référencement", "optimisation", "moteur", "recherche"],
    "social media": ["réseaux", "sociaux", "facebook", "instagram", "linkedin", "twitter"],
    "analytics": ["analytics", "données", "statistiques", "kpi", "reporting", "tableau de bord", "data", "analyse"],
    "content marketing": ["contenu", "rédaction", "blog", "articles", "copywriting"],
    "email marketing": ["emailing", "newsletter", "campagne", "mailing"],
    "community management": ["communauté", "modération", "animation", "community"],
    "paid media": ["publicité", "ads", "campagne", "media payant"],
    "branding": ["marque", "identité", "brand", "image"],
    "growth hacking": ["croissance", "acquisition", "growth", "funnel"],
    "crm": ["crm", "hubspot", "salesforce", "relation client"],
    "power bi": ["power bi", "powerbi", "bi", "business intelligence", "tableau", "dashboard", "reporting"],
    "python": ["python", "programmation", "développement", "script"],
    "sql": ["sql", "base de données", "mysql", "postgresql", "requête"],
    "data": ["data", "données", "dataset", "dataframe", "analyse de données"],
    "gestion de projet": ["gestion", "projet", "management", "organisation", "planification"],
}

OFFRE_IDEALE = """
Expert en marketing digital avec compétences en SEO, SEM, réseaux sociaux,
analytics, content marketing, community management, email marketing,
stratégie digitale, publicité, branding, growth hacking, CRM.
Minimum 3 ans d expérience. Diplôme en marketing ou informatique.
Maîtrise des outils : Google Analytics, HubSpot, Salesforce, Power BI, Python, SQL.
Business Intelligence, data analyse, reporting, dashboard, gestion de projet.
"""

# -------- SPACY --------
try:
    import spacy
    nlp = spacy.load("fr_core_news_md")
except Exception:
    nlp = None

# -------- SENTENCE TRANSFORMERS --------
try:
    from sentence_transformers import SentenceTransformer, util
    st_model = SentenceTransformer('all-MiniLM-L6-v2')
except Exception:
    st_model = None

# ==================== SPACY ====================
def extract_skills_spacy(cv_text: str) -> List[str]:
    if nlp is None:
        return []
    doc = nlp(cv_text.lower())
    lemmas = [token.lemma_ for token in doc if not token.is_stop and not token.is_punct]
    found = []
    for skill, synonyms in SKILLS_SYNONYMS.items():
        if any(syn in lemmas or syn in cv_text.lower() for syn in synonyms):
            if skill not in found:
                found.append(skill)
    return found

def compute_score_spacy(skills: List[str], cv_text: str, expert_info: Dict[str, Any] = {}) -> int:
    config = load_config()
    score = 0
    score += min(len(skills) * config.get("poids_competences", 8), 60)
    years = re.findall(r'(\d+)\s*(?:an|year|ans|année|années)', cv_text.lower())
    if years:
        max_years = max(int(y) for y in years)
        score += min(max_years * config.get("poids_experience", 5), 25)
    if any(kw in cv_text.lower() for kw in ["master", "mba", "licence", "bachelor", "ingénieur"]):
        score += config.get("bonus_diplome", 15)
    return min(score, 100)

# ==================== SENTENCE TRANSFORMERS ====================
def extract_skills_st(cv_text: str) -> List[str]:
    if st_model is None:
        return []
    found = []
    try:
        emb_cv = st_model.encode(cv_text[:1000], convert_to_tensor=True)
        for skill, synonyms in SKILLS_SYNONYMS.items():
            skill_text = skill + " " + " ".join(synonyms[:2])
            emb_skill = st_model.encode(skill_text, convert_to_tensor=True)
            score = float(util.cos_sim(emb_cv, emb_skill))
            if score > 0.30:
                if skill not in found:
                    found.append(skill)
    except Exception:
        return []
    return found

def compute_score_st(skills: List[str], cv_text: str, expert_info: Dict[str, Any] = {}) -> int:
    if st_model is None:
        return 0
    config = load_config()
    score = 0
    try:
        emb_cv = st_model.encode(cv_text[:1000], convert_to_tensor=True)
        emb_offre = st_model.encode(OFFRE_IDEALE, convert_to_tensor=True)
        similarite = float(util.cos_sim(emb_cv, emb_offre))
        score += int(similarite * 60)
    except Exception:
        score += min(len(skills) * config.get("poids_competences", 8), 50)
    years = re.findall(r'(\d+)\s*(?:an|year|ans|année|années)', cv_text.lower())
    if years:
        max_years = max(int(y) for y in years)
        score += min(max_years * config.get("poids_experience", 5), 25)
    if any(kw in cv_text.lower() for kw in ["master", "mba", "licence", "bachelor", "ingénieur"]):
        score += config.get("bonus_diplome", 15)
    return min(score, 100)

# ==================== DÉCISION ====================
def make_decision(score: int) -> str:
    config = load_config()
    if score >= config.get("seuil_accepte", 70):
        return "accepted"
    elif score >= config.get("seuil_pending", 40):
        return "pending"
    else:
        return "rejected"