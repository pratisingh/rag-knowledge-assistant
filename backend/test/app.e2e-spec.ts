import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/health (GET) is public', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });

  it('/documents (GET) requires a bearer token', () => {
    return request(app.getHttpServer()).get('/documents').expect(401);
  });

  it('/rag/query (POST) requires a bearer token', () => {
    return request(app.getHttpServer()).post('/rag/query').send({ question: 'hi' }).expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
