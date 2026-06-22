// src/messages/messages.controller.ts

import {
  Controller,
  Get,
  Post,
  Put, // ✅ AJOUTER PUT
  Delete,
  Patch, // ✅ AJOUTER PATCH
  Body,
  Param,
  Request,
  UseGuards,
  ValidationPipe,
  ParseIntPipe,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SendMessageDto } from './dto/send-message.dto';
import type { Request as ExpressRequest } from 'express';

interface RequestWithUser extends ExpressRequest {
  user: {
    id: number;
    role?: string;
  };
}

@Controller('messages')
export class MessagesController {
  private readonly logger = new Logger(MessagesController.name);

  constructor(private messagesService: MessagesService) {}

  // ============================================
  // ENVOYER UN MESSAGE
  // ============================================
  @Post()
  @UseGuards(JwtAuthGuard)
  async send(@Body(ValidationPipe) dto: SendMessageDto, @Request() req: RequestWithUser) {
    this.logger.log(`📨 POST /messages - sender=${req.user.id}, receiver=${dto.receiver_id}`);
    return this.messagesService.send(req.user.id, dto);
  }

  // ============================================
  // RÉCUPÉRER TOUS LES MESSAGES DE L'UTILISATEUR
  // ============================================
  @Get('mes-messages')
  @UseGuards(JwtAuthGuard)
  async getMyMessages(@Request() req: RequestWithUser) {
    this.logger.log(`📞 GET /messages/mes-messages - user=${req.user.id}`);
    return this.messagesService.getMyMessages(req.user.id);
  }

  // ============================================
  // RÉCUPÉRER UNE CONVERSATION
  // ============================================
  @Get('conversation/:userId')
  @UseGuards(JwtAuthGuard)
  async getConversation(@Request() req: RequestWithUser, @Param('userId', ParseIntPipe) userId: number) {
    this.logger.log(`📞 GET /messages/conversation/${userId} - currentUser=${req.user.id}`);
    return this.messagesService.getConversation(req.user.id, userId);
  }

  // ============================================
  // RÉCUPÉRER LES MESSAGES NON LUS
  // ============================================
  @Get('non-lus')
  @UseGuards(JwtAuthGuard)
  getUnread(@Request() req: RequestWithUser) {
    return this.messagesService.getUnread(req.user.id);
  }

  // ============================================
  // MARQUER COMME LU
  // ============================================
  @Post('lire/:senderId')
  @UseGuards(JwtAuthGuard)
  markAsRead(@Request() req: RequestWithUser, @Param('senderId', ParseIntPipe) senderId: number) {
    return this.messagesService.markAsRead(req.user.id, senderId);
  }

  // ============================================
  // ✅ MODIFIER UN MESSAGE (À AJOUTER)
  // ============================================
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async updateMessage(
    @Param('id', ParseIntPipe) id: number,
    @Body('contenu') contenu: string,
    @Request() req: RequestWithUser,
  ) {
    if (!contenu || contenu.trim() === '') {
      throw new BadRequestException('Le contenu du message ne peut pas être vide');
    }
    
    this.logger.log(`✏️ PUT /messages/${id} - user=${req.user.id}`);
    return this.messagesService.updateMessage(id, req.user.id, contenu.trim());
  }

  // ============================================
  // ✅ SUPPRIMER UN MESSAGE
  // ============================================
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteMessage(@Param('id', ParseIntPipe) id: number, @Request() req: RequestWithUser) {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    this.logger.log(`🗑️ DELETE /messages/${id} - user=${userId}, isAdmin=${isAdmin}`);
    return this.messagesService.deleteMessage(id, userId, isAdmin);
  }

  // ============================================
  // ✅ SUPPRIMER UNE CONVERSATION ENTIÈRE
  // ============================================
  @Delete('conversation/:userId')
  @UseGuards(JwtAuthGuard)
  async deleteConversation(
    @Param('userId', ParseIntPipe) userId: number,
    @Request() req: RequestWithUser,
  ) {
    this.logger.log(`🗑️ DELETE /messages/conversation/${userId} - user=${req.user.id}`);
    return this.messagesService.deleteConversation(req.user.id, userId);
  }

  // ============================================
  // ✅ MARQUER TOUS COMME LUS
  // ============================================
  @Patch('mark-all-read')
  @UseGuards(JwtAuthGuard)
  async markAllAsRead(@Request() req: RequestWithUser) {
    this.logger.log(`📖 PATCH /messages/mark-all-read - user=${req.user.id}`);
    return this.messagesService.markAllAsRead(req.user.id);
  }
}