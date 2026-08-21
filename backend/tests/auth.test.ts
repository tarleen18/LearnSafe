import request from 'supertest';
import app from '../src/app';
import prisma from '../src/utils/db';

describe('Auth API (Phase 2)', () => {
  beforeAll(async () => {
    await prisma.user.deleteMany();
    await prisma.refreshToken.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const testUser = {
    email: 'test@learnsafe.app',
    password: 'securepassword123',
    name: 'Test Setup User',
    role: 'STUDENT',
  };

  it('1. should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send(testUser);
    
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('User created');
  });

  it('2. should reject weak passwords if schema enforces it / invalid role', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'invalid',
        password: '123',
        name: 'Invalid',
        role: 'SUPERADMIN',
      });
    
    expect(res.status).toBe(400); 
  });

  it('3. should login successfully and set httpOnly cookies', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: testUser.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(testUser.email);
    expect(res.headers['set-cookie']).toBeDefined();
    
    // Check that cookies include HttpOnly
    const cookies = res.headers['set-cookie'].join(';');
    expect(cookies).toContain('HttpOnly');
    expect(cookies).toContain('accessToken');
    expect(cookies).toContain('refreshToken');
  });

  it('4. should lockout user after 5 failed login attempts', async () => {
    for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/auth/login')
          .send({ email: testUser.email, password: 'wrongpassword' });
    }

    // 6th attempt should be locked out
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: 'securepassword123' }); // Even correct password fails
    
    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Account is temporarily locked');
  });
});
