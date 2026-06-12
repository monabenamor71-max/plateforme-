from pydantic import BaseModel
from typing import List

# Classes pour l'API de comparaison (spaCy vs Sentence Transformers)
class ModelResult(BaseModel):
    score: int
    decision: str
    nb_skills: int
    skills: List[str]

class CompareResponse(BaseModel):
    model_spacy: ModelResult
    model_st: ModelResult
    recommended: str   # "spacy" ou "sentence-transformers"

# Les classes suivantes sont conservées si elles sont utilisées ailleurs dans votre projet
# (par exemple pour la configuration ou d'autres endpoints)
class CVRequest(BaseModel):
    expert_id: int
    cv_text: str

class CVResponse(BaseModel):
    expert_id: int
    score: int
    decision: str
    skills: List[str]
    explanation: str

class CVPDFResponse(BaseModel):
    message: str
    score: int
    decision: str
    skills_found: List[str]

class ScoreConfig(BaseModel):
    poids_competences: int = 8
    poids_experience: int = 5
    bonus_diplome: int = 15
    seuil_accepte: int = 70
    seuil_pending: int = 40
    age_min: int = 18
    age_max: int = 60
    sexe_prefere: str = "tous"
    localisations_acceptees: List[str] = ["Toute la Tunisie"]
    experience_min_ans: int = 0
    poids_localisation: int = 10

class ScoreConfigResponse(BaseModel):
    message: str
    config: ScoreConfig