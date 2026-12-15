import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Set TRUST_PROXY to the number of reverse proxies in front of the API so rate limiting sees client IPs.
  const trustProxy = Number(config.get('TRUST_PROXY') ?? 0);
  if (trustProxy > 0) app.set('trust proxy', trustProxy);

  app.use(helmet());
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableCors({ origin: config.get<string>('FRONTEND_URL') || 'http://localhost:4200' });
  app.enableShutdownHooks();

  await app.listen(config.get<number>('PORT') ?? 3000);
}
void bootstrap();
