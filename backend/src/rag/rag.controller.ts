import { Body, Controller, Post } from '@nestjs/common';
import { RagService } from './rag.service';

@Controller('rag')
export class RagController {
  constructor(private readonly rag: RagService) {}

  @Post('query')
  query(@Body() body: { question: string }) {
    return this.rag.answer(body.question || '');
  }
}
