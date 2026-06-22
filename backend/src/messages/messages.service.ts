// src/messages/messages.service.ts

import { Injectable, NotFoundException, ForbiddenException, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './message.entity';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectRepository(Message)
    private messageRepo: Repository<Message>,
  ) {}

  // ============================================
  // ENVOYER UN MESSAGE
  // ============================================
  async send(sender_id: number, dto: SendMessageDto) {
    const { receiver_id, contenu } = dto;
    if (sender_id === receiver_id) {
      throw new ForbiddenException("Vous ne pouvez pas vous envoyer un message à vous-même");
    }
    const msg = this.messageRepo.create({ sender_id, receiver_id, contenu });
    const saved = await this.messageRepo.save(msg);
    this.logger.log(`✅ Message envoyé de ${sender_id} à ${receiver_id} (id=${saved.id})`);
    return saved;
  }

  // ============================================
  // RÉCUPÉRER TOUS LES MESSAGES
  // ============================================
  async getMyMessages(userId: number) {
    const messages = await this.messageRepo.find({
      where: [{ sender_id: userId }, { receiver_id: userId }],
      relations: ['sender', 'receiver'],
      order: { createdAt: 'DESC' },
    });
    this.logger.log(`📦 getMyMessages: ${messages.length} messages pour l'utilisateur ${userId}`);
    return messages;
  }

  // ============================================
  // RÉCUPÉRER UNE CONVERSATION
  // ============================================
  async getConversation(user1_id: number, user2_id: number) {
    this.logger.log(`🔍 getConversation: user1=${user1_id}, user2=${user2_id}`);
    if (!user1_id || !user2_id) {
      throw new NotFoundException('IDs utilisateurs invalides');
    }
    const messages = await this.messageRepo.find({
      where: [
        { sender_id: user1_id, receiver_id: user2_id },
        { sender_id: user2_id, receiver_id: user1_id },
      ],
      relations: ['sender', 'receiver'],
      order: { createdAt: 'ASC' },
    });
    this.logger.log(`📦 ${messages.length} message(s) trouvé(s) entre ${user1_id} et ${user2_id}`);
    return messages;
  }

  // ============================================
  // MARQUER COMME LU
  // ============================================
  async markAsRead(userId: number, senderId: number) {
    const result = await this.messageRepo.update(
      { receiver_id: userId, sender_id: senderId, lu: false },
      { lu: true },
    );
    this.logger.log(`${result.affected} message(s) marqués lus de ${senderId} vers ${userId}`);
    return { message: 'Messages marqués comme lus' };
  }

  // ============================================
  // RÉCUPÉRER LES MESSAGES NON LUS
  // ============================================
  async getUnread(userId: number) {
    const count = await this.messageRepo.count({
      where: { receiver_id: userId, lu: false },
    });
    return { count };
  }

  // ============================================
  // ✅ MODIFIER UN MESSAGE (AJOUTER)
  // ============================================
  async updateMessage(messageId: number, userId: number, contenu: string) {
    this.logger.log(`🔧 Modification du message ${messageId} par user ${userId}`);

    // Vérifier que le message existe
    const message = await this.messageRepo.findOne({
      where: { id: messageId },
      relations: ['sender'],
    });

    if (!message) {
      throw new NotFoundException(`Message ${messageId} non trouvé`);
    }

    // Vérifier que l'utilisateur est bien l'expéditeur
    if (message.sender_id !== userId) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à modifier ce message');
    }

    // Mettre à jour
    const updateResult = await this.messageRepo.update(
      { id: messageId },
      { contenu: contenu }
    );

    if (updateResult.affected === 0) {
      throw new BadRequestException('Impossible de mettre à jour le message');
    }

    this.logger.log(`✅ Message ${messageId} modifié avec succès`);

    return this.messageRepo.findOne({
      where: { id: messageId },
      relations: ['sender', 'receiver'],
    });
  }

  // ============================================
  // ✅ SUPPRIMER UN MESSAGE
  // ============================================
  async deleteMessage(id: number, userId: number, isAdmin: boolean) {
    const message = await this.messageRepo.findOne({ where: { id } });
    if (!message) throw new NotFoundException('Message non trouvé');
    
    if (!isAdmin && message.sender_id !== userId) {
      throw new ForbiddenException('Vous ne pouvez supprimer que vos propres messages');
    }
    
    await this.messageRepo.delete(id);
    this.logger.log(`Message ${id} supprimé par ${isAdmin ? 'admin' : `utilisateur ${userId}`}`);
    return { success: true, message: 'Message supprimé avec succès' };
  }

  // ============================================
  // ✅ SUPPRIMER UNE CONVERSATION
  // ============================================
  async deleteConversation(userId: number, otherUserId: number) {
    this.logger.log(`🗑️ Suppression de la conversation entre ${userId} et ${otherUserId}`);

    const messages = await this.messageRepo.find({
      where: [
        { sender_id: userId, receiver_id: otherUserId },
        { sender_id: otherUserId, receiver_id: userId },
      ],
    });

    if (messages.length === 0) {
      throw new NotFoundException('Aucun message trouvé dans cette conversation');
    }

    const messageIds = messages.map(m => m.id);
    const deleteResult = await this.messageRepo.delete(messageIds);

    this.logger.log(`✅ ${deleteResult.affected} message(s) supprimés`);

    return { 
      success: true, 
      affected: deleteResult.affected,
      message: `${deleteResult.affected} message(s) supprimé(s)` 
    };
  }

  // ============================================
  // ✅ MARQUER TOUS COMME LUS
  // ============================================
  async markAllAsRead(userId: number) {
    const updateResult = await this.messageRepo.update(
      { receiver_id: userId, lu: false },
      { lu: true }
    );

    this.logger.log(`✅ ${updateResult.affected} message(s) marqué(s) comme lu(s)`);

    return { 
      success: true, 
      affected: updateResult.affected,
      message: `${updateResult.affected} message(s) marqué(s) comme lu(s)` 
    };
  }
}