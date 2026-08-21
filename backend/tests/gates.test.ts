import request from 'supertest';
import app from '../src/app';
import prisma from '../src/utils/db';
import jwt from 'jsonwebtoken';

describe('Phase 3 & 4: Consent & Verification Gates', () => {

  const secret = process.env.JWT_SECRET || 'fallback-secret-for-tests';

  let studentId = '';
  let teacherId = '';
  let studentToken = '';
  let teacherToken = '';

  beforeAll(async () => {
    // Setup test users & profiles
    const student = await prisma.user.create({ data: { email: 's@test.com', name: 'S', passwordHash: 'hash', role: 'STUDENT' }});
    studentId = student.id;
    await prisma.studentProfile.create({ data: { userId: student.id, consentStatus: 'PENDING' }});
    studentToken = jwt.sign({ userId: student.id, role: 'STUDENT' }, secret, { expiresIn: '5m' });

    const teacher = await prisma.user.create({ data: { email: 't@test.com', name: 'T', passwordHash: 'hash', role: 'TEACHER' }});
    teacherId = teacher.id;
    await prisma.teacherProfile.create({ data: { userId: teacher.id, verificationState: 'PENDING' }});
    teacherToken = jwt.sign({ userId: teacher.id, role: 'TEACHER' }, secret, { expiresIn: '5m' });

    const receiver = await prisma.user.create({ data: { email: 'r@test.com', name: 'R', passwordHash: 'hash', role: 'STUDENT' }});
  });

  afterAll(async () => {
    await prisma.message.deleteMany();
    await prisma.studentProfile.deleteMany();
    await prisma.teacherProfile.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('P3: Should block STUDENT from messaging if consent is PENDING', async () => {
    const res = await request(app)
      .post('/api/messages')
      .set('Cookie', [`accessToken=${studentToken}`])
      .send({ receiverId: 'any', content: 'hello' });
    
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Parental consent required.');
  });

  it('P4: Should block TEACHER from messaging if verification is PENDING', async () => {
    const res = await request(app)
      .post('/api/messages')
      .set('Cookie', [`accessToken=${teacherToken}`])
      .send({ receiverId: 'any', content: 'hello' });
    
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Teacher unverified.');
  });

  it('P5: Auto-flagging system works for unsafe content', async () => {
    // Manually grant consent to test messaging
    await prisma.studentProfile.update({ where: { userId: studentId }, data: { consentStatus: 'GRANTED' } });

    // Target a valid receiver
    const receiver = await prisma.user.findFirst({ where: { email: 'r@test.com' }});

    const res = await request(app)
      .post('/api/messages')
      .set('Cookie', [`accessToken=${studentToken}`])
      .send({ receiverId: receiver!.id, content: 'Hey, let us converse on Whatsapp!' });
    
    expect(res.status).toBe(201);
    expect(res.body.flagged).toBe(true);
  });
});
