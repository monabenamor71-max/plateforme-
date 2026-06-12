from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import tempfile
import os

from models import ModelResult, CompareResponse
from pdf_extractor import extract_text_from_pdf
from analyzer import (
    extract_skills_spacy, compute_score_spacy,
    extract_skills_st, compute_score_st,
    make_decision
)

app = FastAPI(title="CV Scoring API", description="Comparaison spaCy vs Sentence Transformers")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "Comparez spaCy et Sentence Transformers sur vos CV", "docs": "/docs"}

# Endpoint qui compare les deux modèles
@app.post("/compare")
async def compare_cv(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Le fichier doit être un PDF")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name
    
    try:
        cv_text = extract_text_from_pdf(tmp_path)
        if not cv_text:
            raise HTTPException(status_code=422, detail="Impossible d'extraire le texte du PDF")
        
        # spaCy
        skills_sp = extract_skills_spacy(cv_text)
        score_sp = compute_score_spacy(skills_sp, cv_text)
        
        # Sentence Transformers
        skills_st = extract_skills_st(cv_text)
        score_st = compute_score_st(skills_st, cv_text)
        
        # Recommandation
        recommended = "spacy" if score_sp >= score_st else "sentence-transformers"
        
        return CompareResponse(
            model_spacy=ModelResult(
                score=score_sp,
                decision=make_decision(score_sp),
                nb_skills=len(skills_sp),
                skills=skills_sp
            ),
            model_st=ModelResult(
                score=score_st,
                decision=make_decision(score_st),
                nb_skills=len(skills_st),
                skills=skills_st
            ),
            recommended=recommended
        )
    finally:
        os.unlink(tmp_path)

# Endpoint pour tester uniquement spaCy
@app.post("/analyze/spacy")
async def analyze_spacy(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Le fichier doit être un PDF")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name
    
    try:
        cv_text = extract_text_from_pdf(tmp_path)
        if not cv_text:
            raise HTTPException(status_code=422, detail="Impossible d'extraire le texte du PDF")
        
        skills = extract_skills_spacy(cv_text)
        score = compute_score_spacy(skills, cv_text)
        
        return {
            "model": "spacy",
            "score": score,
            "decision": make_decision(score),
            "nb_skills": len(skills),
            "skills": skills
        }
    finally:
        os.unlink(tmp_path)

# Endpoint pour tester uniquement Sentence Transformers
@app.post("/analyze/st")
async def analyze_st(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Le fichier doit être un PDF")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name
    
    try:
        cv_text = extract_text_from_pdf(tmp_path)
        if not cv_text:
            raise HTTPException(status_code=422, detail="Impossible d'extraire le texte du PDF")
        
        skills = extract_skills_st(cv_text)
        score = compute_score_st(skills, cv_text)
        
        return {
            "model": "sentence-transformers",
            "score": score,
            "decision": make_decision(score),
            "nb_skills": len(skills),
            "skills": skills
        }
    finally:
        os.unlink(tmp_path)