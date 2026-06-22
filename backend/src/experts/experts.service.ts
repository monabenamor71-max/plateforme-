import { Injectable, NotFoundException, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import FormData from 'form-data';
import { Expert } from '../user/expert.entity';
import { User } from '../user/user.entity';
import { MailService } from '../mail/mail.service';
import { UpdateProfilDto } from './dto/update-profil.dto';

@Injectable()
export class ExpertsService {
  private readonly logger = new Logger(ExpertsService.name);

  constructor(
    @InjectRepository(Expert) private expertRepo: Repository<Expert>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private mailService: MailService,
    private httpService: HttpService,
  ) {}

  async getMoi(userId: number) {
    const expert = await this.expertRepo.findOne({
      where: { user_id: userId },
      relations: ['user'],
    });
    if (!expert) return null;
    return {
      ...expert,
      nom: expert.user.nom,
      prenom: expert.user.prenom,
      email: expert.user.email,
      telephone: expert.user.telephone,
      valide: expert.statut === 'valide',
    };
  }

  async getListe() {
    return this.expertRepo.find({
      where: { statut: 'valide' },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllForAdmin() {
    return this.expertRepo.find({
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByDomaines(domaines: string[]) {
    if (!domaines || domaines.length === 0) return [];
    return this.expertRepo.find({
      where: {
        domaine: In(domaines),
        statut: 'valide',
      },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

async analyzeCv(expertId: number) {
  const expert = await this.expertRepo.findOne({ where: { id: expertId } });
  if (!expert) throw new NotFoundException(`Expert ${expertId} non trouvé`);
  if (!expert.cv) throw new BadRequestException('Aucun CV uploadé.');

  try {
    // 1. Récupérer le PDF en buffer
    const cvUrl = `http://localhost:3001/uploads/cv/${expert.cv}`;
    const cvResponse = await firstValueFrom(
      this.httpService.get(cvUrl, { responseType: 'arraybuffer' })
    );
    const cvBuffer = Buffer.from(cvResponse.data);

    // 2. Appel à /analyze-cv (FastAPI) – retourne les infos complètes (ville, age, skills, langues, domaine par mots-clés, etc.)
    const formDataAnalyze = new FormData();
    formDataAnalyze.append('file', cvBuffer, { filename: expert.cv, contentType: 'application/pdf' });
    formDataAnalyze.append('ville', '');
    formDataAnalyze.append('age_min', '18');
    formDataAnalyze.append('age_max', '70');
    formDataAnalyze.append('exp_min', '0');
    formDataAnalyze.append('sexe', 'tous');

    const analyzeRes = await firstValueFrom(
      this.httpService.post('http://localhost:8001/analyze-cv', formDataAnalyze, {
        headers: formDataAnalyze.getHeaders(),
      })
    );
    const analyzeData = analyzeRes.data;
    const infos = analyzeData.infos;        // toutes les infos extraites (dont domaine par mots-clés)
    // On ignore analyzeData.categorie (modèle ML) car mal entraîné

    // 3. Calcul du score via /score-ml (indicateurs neutres)
    const ville_ok = 1;
    const age = infos.age || 0;
    const age_ok = (age >= 18 && age <= 70) ? 1 : 0;
    const exp_ok = 1;
    const nb_skills = (infos.skills || []).length;
    const sexe_ok = 1;

    const scoreFormData = new FormData();
    scoreFormData.append('ville_ok', String(ville_ok));
    scoreFormData.append('age_ok', String(age_ok));
    scoreFormData.append('exp_ok', String(exp_ok));
    scoreFormData.append('nb_skills', String(nb_skills));
    scoreFormData.append('sexe_ok', String(sexe_ok));

    const scoreRes = await firstValueFrom(
      this.httpService.post('http://localhost:8001/score-ml', scoreFormData, {
        headers: scoreFormData.getHeaders(),
      })
    );
    const scoreData = scoreRes.data;

    // 4. Sauvegarde en base (optionnelle)
    await this.expertRepo.update(expertId, {
      cv_analysis_score: scoreData.score,
      cv_analysis_decision: scoreData.decision,
      cv_analysis_skills: JSON.stringify(infos.skills || []),
      cv_analysis_explanation: `Score IA : ${scoreData.score}/100 - ${scoreData.decision}`,
    });

    // 5. Retourner toutes les données, en utilisant le domaine extrait par mots-clés
    return {
      expertId,
      score: scoreData.score,
      decision: scoreData.decision,
      skills: infos.skills || [],
      ville: infos.ville,
      age: infos.age,
      experience: infos.experience,
      sexe: infos.sexe,
      email: infos.email,
      telephone: infos.telephone,
      domaine: infos.domaine || "Non détecté",   // ← extraction par mots-clés
      langues: infos.langues || [],
      certifications: infos.certifications || [],
      experiences: infos.experiences || [],
      formations: infos.formations || [],
      soft_skills: infos.soft_skills || [],
      centres_interet: infos.centres_interet || []
    };
  } catch (error) {
    this.logger.error(`Erreur analyse CV pour expert ${expertId} : ${error.message}`);
    throw new BadRequestException('Le service d’analyse de CV est temporairement indisponible');
  }
}
  // === Les autres méthodes (updateProfil, validerModification, etc.) inchangées ===
  async updateProfil(userId: number, body: any) {
    const expert = await this.expertRepo.findOne({
      where: { user_id: userId },
      relations: ['user'],
    });
    if (!expert) throw new NotFoundException('Expert non trouvé');

    const modifications: any = {};
    if (body.domaine !== undefined && body.domaine !== '') modifications.domaine = body.domaine;
    if (body.description !== undefined) modifications.description = body.description;
    if (body.localisation !== undefined && body.localisation !== '') modifications.localisation = body.localisation;
    if (body.experience !== undefined && body.experience !== '') modifications.experience = body.experience;
    if (body.telephone !== undefined && body.telephone !== '') modifications.telephone = body.telephone;
    if (body.annee_debut_experience !== undefined && body.annee_debut_experience !== '') {
      modifications.annee_debut_experience = String(body.annee_debut_experience);
    }

    if (Object.keys(modifications).length === 0) {
      return { message: 'Aucune modification à enregistrer' };
    }

    const updateResult = await this.expertRepo.update({ user_id: userId }, {
      modifications_en_attente: JSON.stringify(modifications),
      modification_demandee: true,
    });
    if (updateResult.affected === 0) {
      throw new BadRequestException('Impossible d’enregistrer la demande de modification');
    }

    this.logger.log(`Expert ${userId} a demandé une modification de profil`);

    try {
      await this.mailService.sendAdminNotification(
        expert.user.nom,
        'Modification profil expert',
        expert.user.email,
      );
    } catch(e) {
      this.logger.error(`Erreur envoi email admin pour expert ${userId}: ${e.message}`);
    }

    return { message: 'Modification envoyée à l’admin pour validation' };
  }

  async validerModification(expertId: number) {
    const expert = await this.expertRepo.findOne({ where: { id: expertId }, relations: ['user'] });
    if (!expert) throw new NotFoundException(`Expert ${expertId} non trouvé`);
    if (!expert.modifications_en_attente) {
      return { message: 'Aucune modification en attente' };
    }

    const modifications = JSON.parse(expert.modifications_en_attente);

    const expertUpdate: any = {};
    if (modifications.domaine !== undefined) expertUpdate.domaine = modifications.domaine;
    if (modifications.description !== undefined) expertUpdate.description = modifications.description;
    if (modifications.localisation !== undefined) expertUpdate.localisation = modifications.localisation;
    if (modifications.experience !== undefined) expertUpdate.experience = modifications.experience;
    if (modifications.annee_debut_experience !== undefined) {
      const annee = parseInt(modifications.annee_debut_experience, 10);
      if (!isNaN(annee)) expertUpdate.annee_debut_experience = annee;
    }

    const updateResult = await this.expertRepo.update(expertId, {
      ...expertUpdate,
      modifications_en_attente: '',
      modification_demandee: false,
    });
    if (updateResult.affected === 0) {
      throw new BadRequestException('Impossible de valider la modification');
    }

    if (modifications.telephone) {
      const userUpdateResult = await this.userRepo.update(expert.user_id, {
        telephone: modifications.telephone,
      });
      if (userUpdateResult.affected === 0) {
        throw new BadRequestException('Impossible de mettre à jour le téléphone');
      }
    }

    this.logger.log(`Modification validée pour expert ${expertId}`);
    return { message: 'Modification validée' };
  }

  async refuserModification(expertId: number) {
    const expert = await this.expertRepo.findOne({ where: { id: expertId } });
    if (!expert) throw new NotFoundException(`Expert ${expertId} non trouvé`);
    const updateResult = await this.expertRepo.update(expertId, {
      modifications_en_attente: '',
      modification_demandee: false,
    });
    if (updateResult.affected === 0) {
      throw new BadRequestException('Impossible de refuser la modification');
    }
    this.logger.log(`Modification refusée pour expert ${expertId}`);
    return { message: 'Modification refusée' };
  }

  async updateExpertDirectly(expertId: number, dto: UpdateProfilDto) {
    const expert = await this.expertRepo.findOne({ where: { id: expertId }, relations: ['user'] });
    if (!expert) throw new NotFoundException('Expert non trouvé');

    const expertUpdate: any = {};
    if (dto.domaine !== undefined) expertUpdate.domaine = dto.domaine;
    if (dto.description !== undefined) expertUpdate.description = dto.description;
    if (dto.localisation !== undefined) expertUpdate.localisation = dto.localisation;
    if (dto.experience !== undefined) expertUpdate.experience = dto.experience;
    if (dto.annee_debut_experience !== undefined && dto.annee_debut_experience !== null) {
      expertUpdate.annee_debut_experience = dto.annee_debut_experience;
    }

    const updateExpertResult = await this.expertRepo.update(expertId, expertUpdate);
    if (updateExpertResult.affected === 0) {
      throw new BadRequestException('Impossible de mettre à jour le profil expert');
    }

    if (dto.telephone !== undefined && dto.telephone !== '') {
      const updateUserResult = await this.userRepo.update(expert.user_id, { telephone: dto.telephone });
      if (updateUserResult.affected === 0) {
        throw new BadRequestException('Impossible de mettre à jour le téléphone');
      }
    }

    const resetResult = await this.expertRepo.update(expertId, {
      modifications_en_attente: '',
      modification_demandee: false,
    });
    if (resetResult.affected === 0) {
      throw new BadRequestException('Impossible de réinitialiser la demande de modification');
    }

    this.logger.log(`Admin a modifié directement l'expert ${expertId}`);
    return { message: 'Profil mis à jour directement' };
  }

  async updatePhoto(userId: number, filename: string) {
    const expert = await this.expertRepo.findOne({ where: { user_id: userId } });
    if (!expert) throw new NotFoundException(`Expert pour user ${userId} non trouvé`);
    const updateResult = await this.expertRepo.update({ user_id: userId }, { photo: filename });
    if (updateResult.affected === 0) {
      throw new BadRequestException('Impossible de mettre à jour la photo');
    }
    this.logger.log(`Photo mise à jour pour expert ${userId}`);
    return { message: 'Photo mise à jour' };
  }
async updateCvScore(expertId: number, score: number) {
  const expert = await this.expertRepo.findOne({ where: { id: expertId } });
  if (!expert) throw new NotFoundException(`Expert ${expertId} non trouvé`);
  
  const result = await this.expertRepo.update(expertId, { 
    cv_analysis_score: score,
    cv_analysis_explanation: `Score IA : ${score}/100 - ${score >= 70 ? 'ACCEPTER' : 'REFUSER'}`,
    cv_analysis_decision: score >= 70 ? 'ACCEPTER' : 'REFUSER'
  });
  
  if (result.affected === 0) {
    throw new BadRequestException('Impossible de mettre à jour le score');
  }
  
  this.logger.log(`Score mis à jour pour l'expert ${expertId}: ${score}`);
  return { message: 'Score mis à jour', score };
}

}
