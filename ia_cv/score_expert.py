# score_expert.py
# Calcule un score expert selon les critères définis par l'admin

def calculer_score(infos: dict, criteres: dict) -> dict:
    """
    infos    : dict retourné par extraire_infos_cv()
    criteres : dict avec ville, age_min, age_max, exp_min, sexe

    Retourne : dict avec score_final (0-100), détails, decision
    """
    score = 0
    details = {}

    # ── Critère Ville (25 points) ─────────────────────────
    ville_cv = (infos.get("ville") or "").lower()
    ville_souhaitee = (criteres.get("ville") or "").lower()

    if ville_souhaitee and ville_cv == ville_souhaitee:
        score += 25
        details["ville"] = {"ok": True, "points": 25}
    elif not ville_souhaitee:
        score += 25  # pas de filtre ville → accordé
        details["ville"] = {"ok": True, "points": 25, "note": "aucun filtre"}
    else:
        details["ville"] = {"ok": False, "points": 0}

    # ── Critère Âge (20 points) ──────────────────────────
    age = infos.get("age") or 0
    age_min = criteres.get("age_min", 0)
    age_max = criteres.get("age_max", 99)

    if age_min <= age <= age_max:
        score += 20
        details["age"] = {"ok": True, "points": 20, "age": age}
    elif age == 0:
        score += 10  # âge inconnu → score partiel
        details["age"] = {"ok": None, "points": 10, "note": "âge non trouvé"}
    else:
        details["age"] = {"ok": False, "points": 0, "age": age}

    # ── Critère Expérience (30 points) ───────────────────
    exp = infos.get("experience") or 0
    exp_min = criteres.get("exp_min", 0)

    if exp >= exp_min:
        # Bonus si beaucoup d'expérience
        bonus = min(10, (exp - exp_min) * 2)
        pts = min(30, 20 + bonus)
        score += pts
        details["experience"] = {"ok": True, "points": pts, "annees": exp}
    else:
        details["experience"] = {"ok": False, "points": 0, "annees": exp}

    # ── Critère Skills (15 points) ───────────────────────
    nb_skills = len(infos.get("skills") or [])
    pts_skills = min(15, nb_skills * 3)
    score += pts_skills
    details["skills"] = {
        "ok": nb_skills > 0,
        "points": pts_skills,
        "nombre": nb_skills,
        "liste": infos.get("skills", [])
    }

    # ── Critère Sexe (10 points) ─────────────────────────
    sexe_cv = infos.get("sexe", "inconnu")
    sexe_critere = criteres.get("sexe", "tous")

    if sexe_critere == "tous" or sexe_cv == sexe_critere:
        score += 10
        details["sexe"] = {"ok": True, "points": 10}
    else:
        details["sexe"] = {"ok": False, "points": 0}

    score_final = min(100, round(score))
    decision = "ACCEPTER" if score_final >= 70 else "REFUSER"

    return {
        "score_final": score_final,
        "decision": decision,
        "details": details
    }
