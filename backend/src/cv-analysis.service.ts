import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CvAnalysisService {
  private readonly AI_URL = 'http://localhost:5000';

  constructor(private readonly httpService: HttpService) {}

  async analyzeCV(expertId: number, cvText: string) {
    try {
      const { data } = await firstValueFrom(
        this.httpService.post(`${this.AI_URL}/analyze-cv`, {
          expert_id: expertId,
          cv_text: cvText,
        })
      );
      return data;
    } catch (error) {
      throw new HttpException('Service IA non disponible', 503);
    }
  }
}