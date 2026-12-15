import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { RagModule } from '../rag/rag.module';

@Module({ imports: [AuthModule, RagModule], controllers: [DocumentsController], providers: [DocumentsService] })
export class DocumentsModule {}
