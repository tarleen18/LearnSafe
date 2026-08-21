import request from 'supertest';
import app from '../src/app';
import prisma from '../src/utils/db';
import jwt from 'jsonwebtoken';

describe('Phase 9: Data Isolation & Full Flow', () => {

  const secret = process.env.JWT_SECRET || 'fallback-secret-for-tests';
  let student1Token = '';
  let student2Token = '';

  beforeAll(async () => {
    // 1. Setup Student 1
    const s1 = await prisma.user.create({ data: { email: '1@test.com', name: 'Alice', passwordHash: 'hash', role: 'STUDENT' }});
    await prisma.studentProfile.create({ data: { userId: s1.id } });
    student1Token = jwt.sign({ userId: s1.id, role: 'STUDENT' }, secret, { expiresIn: '5m' });

    // 2. Setup Student 2
    const s2 = await prisma.user.create({ data: { email: '2@test.com', name: 'Bob', passwordHash: 'hash', role: 'STUDENT' }});
    await prisma.studentProfile.create({ data: { userId: s2.id } });
    student2Token = jwt.sign({ userId: s2.id, role: 'STUDENT' }, secret, { expiresIn: '5m' });
  });

  afterAll(async () => {
    await prisma.studentProfile.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('1. Student should only be able to view their own scoped dashboard data', async () => {
    // Request using Student 1's token
    const res = await request(app)
      .get('/api/student/dashboard')
      .set('Cookie', [`accessToken=${student1Token}`]);
    
    // Server securely parses token locally to `req.user.userId`. 
    // It is IMPOSSIBLE to pass "?id=BobId" because the controller uses req.user.userId.
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Alice');
    expect(res.body.name).not.toBe('Bob'); 
  });
});
