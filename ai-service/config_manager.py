import json
import os

CONFIG_PATH = "config.json"

DEFAULT_CONFIG = {
    "poids_competences": 8,
    "poids_experience": 5,
    "bonus_diplome": 15,
    "seuil_accepte": 70,
    "seuil_pending": 40,
    "age_min": 18,
    "age_max": 60,
    "sexe_prefere": "tous",
    "localisations_acceptees": ["Toute la Tunisie"],
    "experience_min_ans": 0,
    "poids_localisation": 10
}

def load_config() -> dict:
    if not os.path.exists(CONFIG_PATH):
        save_config(DEFAULT_CONFIG)
        return DEFAULT_CONFIG.copy()
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_config(config: dict) -> None:
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(config, f, indent=2, ensure_ascii=False)