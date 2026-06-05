# extract_cv.py (version complète)

import re
import pdfplumber
from datetime import datetime

SKILLS_LIST = [
    "python", "java", "javascript", "sql", "excel", "powerpoint", "word",
    "machine learning", "deep learning", "tensorflow", "pytorch", "keras",
    "pandas", "numpy", "scikit-learn", "r", "tableau", "power bi",
    "php", "html", "css", "react", "angular", "vue", "django", "flask",
    "node", "git", "docker", "kubernetes", "aws", "azure", "linux",
    "marketing", "seo", "google ads", "facebook ads", "crm", "erp",
    "comptabilité", "finance", "gestion", "management", "communication",
    "english", "french", "arabic", "german", "spanish"
]

VILLES_TUNISIE = [
    "tunis", "sfax", "sousse", "kairouan", "bizerte", "gabes",
    "ariana", "gafsa", "monastir", "nabeul", "manouba", "zaghouan",
    "ben arous", "la marsa", "carthage", "hammamet", "mahdia"
]

PRENOMS_FEMMES = [
    "fatma", "amira", "sana", "ines", "rania", "nour", "yasmine",
    "manar", "rim", "sirine", "salma", "mariem", "amal", "hana",
    "leila", "hela", "wafa", "asma", "hajer", "ghofrane", "emna"
]

PRENOMS_HOMMES = [
    "ahmed", "mohamed", "ali", "omar", "youssef", "bilal", "adam",
    "amine", "mehdi", "sami", "karim", "rami", "tarek", "hedi",
    "anis", "nizar", "malek", "wissem", "aymen", "oussama", "bassem"
]

def extraire_email(texte: str) -> str | None:
    match = re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', texte)
    return match.group(0) if match else None

def extraire_telephone(texte: str) -> str | None:
    match = re.search(r'(\+216\s?)?\d{2}[.\s]?\d{3}[.\s]?\d{3}[.\s]?\d{2}', texte)
    if not match:
        match = re.search(r'\b\d{8}\b', texte)
    return match.group(0) if match else None

def extraire_infos_cv(chemin_pdf: str) -> dict:
    texte = ""
    try:
        with pdfplumber.open(chemin_pdf) as pdf:
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    texte += t + "\n"
    except Exception as e:
        print(f"Erreur lecture PDF {chemin_pdf} : {e}")
        return {
            "ville": None, "age": None, "experience": 0, "skills": [],
            "sexe": None, "email": None, "telephone": None, "texte_brut": ""
        }

    if not texte.strip():
        return {
            "ville": None, "age": None, "experience": 0, "skills": [],
            "sexe": None, "email": None, "telephone": None, "texte_brut": ""
        }

    texte_lower = texte.lower()

    # Ville
    ville = None
    for v in VILLES_TUNISIE:
        if re.search(rf'\b{re.escape(v)}\b', texte_lower):
            ville = v.capitalize()
            break

    # Âge
    age = None
    match_age = re.search(r'(?:âge|age)\s*[:\-]?\s*(\d{1,3})', texte_lower)
    if match_age:
        age = int(match_age.group(1))
    else:
        match_ans = re.search(r'(\d{1,2})\s*ans', texte_lower)
        if match_ans:
            age = int(match_ans.group(1))
        else:
            match_naissance = re.search(r'n[eé]\s*[eé]?\s*en\s*(\d{4})', texte_lower)
            if match_naissance:
                annee_naissance = int(match_naissance.group(1))
                age = datetime.now().year - annee_naissance
    if age is not None and (age < 18 or age > 70):
        age = None

    # Expérience
    experience = 0
    match_exp = re.search(r'(\d+)\s*ans?\s*(?:d\'expérience|expérience)?', texte_lower)
    if match_exp:
        experience = int(match_exp.group(1))
    else:
        match_exp2 = re.search(r'expérience\s*[:\-]?\s*(\d+)', texte_lower)
        if match_exp2:
            experience = int(match_exp2.group(1))

    # Compétences
    skills = []
    for skill in SKILLS_LIST:
        if re.search(rf'\b{re.escape(skill)}\b', texte_lower):
            skills.append(skill)

    # Sexe
    sexe = None
    debut_texte = texte[:1000] if len(texte) > 1000 else texte
    match_prenom = re.search(r'Pr[eé]nom\s*[:\-]?\s*([A-Za-zÀ-ÖØ-öø-ÿ]+)', debut_texte, re.I)
    if match_prenom:
        prenom = match_prenom.group(1).lower()
        if prenom in PRENOMS_FEMMES:
            sexe = "femme"
        elif prenom in PRENOMS_HOMMES:
            sexe = "homme"
    if not sexe:
        if re.search(r'\b(mme|madame|femme)\b', texte_lower):
            sexe = "femme"
        elif re.search(r'\b(m\.|monsieur|homme)\b', texte_lower):
            sexe = "homme"

    # Email et téléphone
    email = extraire_email(texte)
    telephone = extraire_telephone(texte)

    return {
        "ville": ville,
        "age": age,
        "experience": experience,
        "skills": skills,
        "sexe": sexe,
        "email": email,
        "telephone": telephone,
        "texte_brut": texte
    }