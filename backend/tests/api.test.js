import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'os';
import path from 'path';
import fs from 'fs';

// ---- test environment must be set BEFORE the app is imported ----
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ems-uploads-'));
Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGO_URI: process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/ems_test',
  JWT_ACCESS_SECRET: 'test_access_secret_test_access_secret_123456',
  JWT_REFRESH_SECRET: 'test_refresh_secret_test_refresh_secret_123456',
  CLIENT_URL: 'http://localhost:5173',
  UPLOAD_DIR: uploadDir,
});

const { default: request } = await import('supertest');
const { default: mongoose } = await import('mongoose');
const { default: app } = await import('../src/app.js');
const { connectDB } = await import('../src/config/db.js');
const { default: User } = await import('../src/models/User.js');
const { default: Employee } = await import('../src/models/Employee.js');
const { default: Leave } = await import('../src/models/Leave.js');
const { default: LeaveBalance } = await import('../src/models/LeaveBalance.js');

const PW = 'Passw0rd!';
const api = () => request(app);
const auth = (t) => ({ Authorization: `Bearer ${t}` });

// Next Monday + n weeks, as YYYY-MM-DD (Mon–Wed ranges never touch a weekend)
const monday = (weeksAhead) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7) + weeksAhead * 7);
  return d;
};
const iso = (d) => d.toISOString().slice(0, 10);
const range = (week, days = 2) => {
  const s = monday(week);
  const e = new Date(s);
  e.setUTCDate(e.getUTCDate() + days);
  return { startDate: iso(s), endDate: iso(e) };
};
// Fixed year for balance assertions (balances are per calendar year of the leave)
const Y = 2099;
const yMonday = (n) => {
  const d = new Date(Date.UTC(Y, 0, 1));
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7) + n * 7);
  return d;
};
const yRange = (n, days = 2) => {
  const s = yMonday(n);
  const e = new Date(s);
  e.setUTCDate(e.getUTCDate() + days);
  return { startDate: iso(s), endDate: iso(e) };
};
const future = (h = 48) => new Date(Date.now() + h * 3_600_000).toISOString();

const tok = {}; // name → access token
const emp = {}; // name → employee _id
let weekCursor = 3;
const nextRange = (days = 2) => range(weekCursor++, days);

const login = async (email, password = PW) => {
  const r = await api().post('/api/auth/login').send({ email, password });
  assert.equal(r.status, 200, `login ${email}: ${JSON.stringify(r.body)}`);
  return r.body.accessToken;
};

const createEmp = async (name, role, employeeId, teamLead) => {
  const r = await api()
    .post('/api/employees')
    .set(auth(tok.admin))
    .send({
      email: `${name}@t.com`,
      password: PW,
      role,
      employeeId,
      firstName: name,
      lastName: 'Test',
      ...(teamLead && { teamLeadId: emp[teamLead] }),
    });
  assert.equal(r.status, 201, `create ${name}: ${JSON.stringify(r.body)}`);
  emp[name] = r.body.data._id;
  tok[name] = await login(`${name}@t.com`);
};

const newTask = (as, to, extra = {}) =>
  api()
    .post('/api/tasks')
    .set(auth(tok[as]))
    .send({ title: 'Some task', description: 'Do the thing', assignedTo: emp[to], deadline: future(), ...extra });

const work = async (as, id, submit = true) => {
  await api().patch(`/api/tasks/${id}/status`).set(auth(tok[as])).send({ status: 'in-progress' }).expect(200);
  if (submit) return api().patch(`/api/tasks/${id}/status`).set(auth(tok[as])).send({ status: 'submitted' });
};

before(async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();
  await Promise.all(mongoose.modelNames().map((m) => mongoose.model(m).syncIndexes().catch(() => {})));

  // bootstrap the first admin directly (there is no public signup)
  const u = await User.create({ email: 'admin@t.com', password: PW, role: 'admin' });
  const e = await Employee.create({ userId: u._id, employeeId: 'A1', firstName: 'Admin', lastName: 'Test', email: 'admin@t.com' });
  emp.admin = String(e._id);
  tok.admin = await login('admin@t.com');

  // Admin ▸ leadA (emp1, emp2) · leadB (emp4) · orphan (no lead)
  await createEmp('leadA', 'team_lead', 'LA');
  await createEmp('leadB', 'team_lead', 'LB');
  await createEmp('emp1', 'employee', 'E1', 'leadA');
  await createEmp('emp2', 'employee', 'E2', 'leadA');
  await createEmp('emp4', 'employee', 'E4', 'leadB');
  await createEmp('orphan', 'employee', 'E0');
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  fs.rmSync(uploadDir, { recursive: true, force: true });
});

/* ============================================================== */
describe('Validation middleware actually runs (was a silent no-op)', () => {
  it('rejects a too-short task title', async () => {
    const r = await newTask('admin', 'emp1', { title: 'x' });
    assert.equal(r.status, 400);
  });
  it('rejects limit above the max', async () => {
    const r = await api().get('/api/tasks?limit=5000').set(auth(tok.admin));
    assert.equal(r.status, 400);
  });
  it('applies defaults + coercion to list queries', async () => {
    const r = await api().get('/api/employees?page=1').set(auth(tok.admin));
    assert.equal(r.status, 200);
    assert.equal(r.body.pagination.limit, 10);
  });
  it('blocks operator injection in login', async () => {
    const r = await api().post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    assert.equal(r.status, 400);
  });
});

/* ============================================================== */
describe('Auth', () => {
  it('401 without token', async () => {
    assert.equal((await api().get('/api/auth/me')).status, 401);
  });
  it('rejects wrong password', async () => {
    const r = await api().post('/api/auth/login').send({ email: 'emp1@t.com', password: 'wrong-pass1' });
    assert.equal(r.status, 401);
  });
  it('refresh token rotates and the old one is dead', async () => {
    const login = await api().post('/api/auth/login').send({ email: 'emp1@t.com', password: PW }).expect(200);
    const oldCookie = login.headers['set-cookie'][0].split(';')[0];
    const first = await api().post('/api/auth/refresh').set('Cookie', oldCookie).expect(200);
    assert.ok(first.body.accessToken);
    const newCookie = first.headers['set-cookie'][0].split(';')[0];
    assert.notEqual(newCookie, oldCookie);
    assert.equal((await api().post('/api/auth/refresh').set('Cookie', oldCookie)).status, 401); // replay
    assert.equal((await api().post('/api/auth/refresh').set('Cookie', newCookie)).status, 200);
  });
  // Needs a real MongoDB (atomic findOneAndDelete). Run with TEST_REAL_MONGO=1
  it('two parallel refreshes with the same token: exactly one wins', { skip: !process.env.TEST_REAL_MONGO }, async () => {
    const login = await api().post('/api/auth/login').send({ email: 'emp2@t.com', password: PW }).expect(200);
    const c = login.headers['set-cookie'][0].split(';')[0];
    const rs = await Promise.all([api().post('/api/auth/refresh').set('Cookie', c), api().post('/api/auth/refresh').set('Cookie', c)]);
    assert.deepEqual(rs.map((r) => r.status).sort(), [200, 401]);
  });
  it('logout kills the session', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: 'emp2@t.com', password: PW }).expect(200);
    await agent.post('/api/auth/logout').expect(200);
    await agent.post('/api/auth/refresh').expect(401);
  });
  it('change-password: wrong current rejected, weak rejected, success invalidates old token', async () => {
    await createEmp('pwuser', 'employee', 'PW1');
    const t = tok.pwuser;
    await api().patch('/api/auth/change-password').set(auth(t)).send({ currentPassword: 'nope1234', newPassword: 'Another1pw' }).expect(400);
    await api().patch('/api/auth/change-password').set(auth(t)).send({ currentPassword: PW, newPassword: 'short' }).expect(400);
    await new Promise((r) => setTimeout(r, 1100));
    await api().patch('/api/auth/change-password').set(auth(t)).send({ currentPassword: PW, newPassword: 'Another1pw' }).expect(200);
    assert.equal((await api().get('/api/auth/me').set(auth(t))).status, 401); // old token dead
    await login('pwuser@t.com', 'Another1pw');
  });
  it('deactivated user cannot log in or use existing token', async () => {
    await createEmp('gone', 'employee', 'G1');
    await api().patch(`/api/employees/${emp.gone}/status`).set(auth(tok.admin)).send({ isActive: false }).expect(200);
    assert.equal((await api().get('/api/auth/me').set(auth(tok.gone))).status, 401);
    const r = await api().post('/api/auth/login').send({ email: 'gone@t.com', password: PW });
    assert.equal(r.status, 403);
  });
  it('cross-site Origin on a state-changing request is rejected', async () => {
    const r = await api().post('/api/auth/logout').set('Origin', 'https://evil.example');
    assert.equal(r.status, 403);
  });
});

/* ============================================================== */
describe('TASK ASSIGNMENT matrix (HTTP)', () => {
  it('Admin → anyone (Lead A, Lead B, Emp1, Emp4, self)', async () => {
    for (const to of ['leadA', 'leadB', 'emp1', 'emp4', 'admin']) {
      const r = await newTask('admin', to);
      assert.equal(r.status, 201, `admin→${to}: ${JSON.stringify(r.body)}`);
    }
  });
  it('Lead A → Emp1 ✅, Emp2 ✅, self ✅', async () => {
    for (const to of ['emp1', 'emp2', 'leadA']) {
      assert.equal((await newTask('leadA', to)).status, 201, `leadA→${to}`);
    }
  });
  it('Lead A → Emp4 / Lead B / Admin ❌', async () => {
    for (const to of ['emp4', 'leadB', 'admin', 'orphan']) {
      assert.equal((await newTask('leadA', to)).status, 403, `leadA→${to}`);
    }
  });
  it('Lead B → Emp4 ✅ / Emp1 ❌', async () => {
    assert.equal((await newTask('leadB', 'emp4')).status, 201);
    assert.equal((await newTask('leadB', 'emp1')).status, 403);
  });
  it('Employee cannot assign at all', async () => {
    assert.equal((await newTask('emp1', 'emp1')).status, 403);
    assert.equal((await newTask('emp1', 'emp2')).status, 403);
  });
  it('cannot assign to an inactive employee', async () => {
    assert.equal((await newTask('admin', 'gone')).status, 400);
  });
  it('rejects past deadlines', async () => {
    assert.equal((await newTask('admin', 'emp1', { deadline: new Date(Date.now() - 1000).toISOString() })).status, 400);
  });
  it('Lead A cannot re-assign their task to Lead A’s outsider', async () => {
    const t = (await newTask('leadA', 'emp1')).body.data;
    const r = await api().put(`/api/tasks/${t._id}`).set(auth(tok.leadA)).send({ assignedTo: emp.emp4 });
    assert.equal(r.status, 403);
    const ok = await api().put(`/api/tasks/${t._id}`).set(auth(tok.leadA)).send({ assignedTo: emp.emp2 });
    assert.equal(ok.status, 200);
  });
});

/* ============================================================== */
describe('TASK APPROVAL rules (HTTP)', () => {
  const review = (as, id, action = 'approve', extra = {}) =>
    api().patch(`/api/tasks/${id}/review`).set(auth(tok[as])).send({ action, ...extra });

  it('Lead A → Emp1: assigner approves; other lead cannot', async () => {
    const t = (await newTask('leadA', 'emp1')).body.data;
    await work('emp1', t._id);
    assert.equal((await review('leadB', t._id)).status, 403);
    assert.equal((await review('emp1', t._id)).status, 403);
    const ok = await review('leadA', t._id, 'approve', { rating: 5 });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.status, 'approved');
  });
  it('Admin → Emp1: admin approves, Lead A (not assigner) cannot', async () => {
    const t = (await newTask('admin', 'emp1')).body.data;
    await work('emp1', t._id);
    assert.equal((await review('leadA', t._id)).status, 403);
    assert.equal((await review('admin', t._id)).status, 200);
  });
  it('Admin → Lead A: admin approves', async () => {
    const t = (await newTask('admin', 'leadA')).body.data;
    await work('leadA', t._id);
    assert.equal((await review('admin', t._id)).status, 200);
  });
  it('Lead A self-task: Lead A cannot self-review, Admin does', async () => {
    const t = (await newTask('leadA', 'leadA')).body.data;
    await work('leadA', t._id);
    const own = await review('leadA', t._id);
    assert.equal(own.status, 403);
    assert.match(own.body.message, /admin/i);
    assert.equal((await review('admin', t._id)).status, 200);
  });
  it('Admin self-task: auto-approved on submit, nobody reviews', async () => {
    const t = (await newTask('admin', 'admin')).body.data;
    const done = await work('admin', t._id);
    assert.equal(done.body.data.status, 'approved');
    assert.equal(done.body.data.review.note, 'Auto-approved (self-assigned by admin)');
    assert.equal((await review('admin', t._id)).status, 400);
  });
  it('rejecting requires a note; rejected task can be resumed', async () => {
    const t = (await newTask('leadA', 'emp2')).body.data;
    await work('emp2', t._id);
    assert.equal((await review('leadA', t._id, 'reject')).status, 400);
    assert.equal((await review('leadA', t._id, 'reject', { note: 'Needs work' })).status, 200);
    const again = await api().patch(`/api/tasks/${t._id}/status`).set(auth(tok.emp2)).send({ status: 'in-progress' });
    assert.equal(again.status, 200);
  });
  it('only the assignee can change status', async () => {
    const t = (await newTask('leadA', 'emp1')).body.data;
    const r = await api().patch(`/api/tasks/${t._id}/status`).set(auth(tok.emp2)).send({ status: 'in-progress' });
    assert.equal(r.status, 403);
  });
  it('invalid transition is rejected (pending → submitted)', async () => {
    const t = (await newTask('leadA', 'emp1')).body.data;
    const r = await api().patch(`/api/tasks/${t._id}/status`).set(auth(tok.emp1)).send({ status: 'submitted' });
    assert.equal(r.status, 400);
  });
});

/* ============================================================== */
describe('TASK visibility (data isolation)', () => {
  it('Team lead list contains only own team’s / own tasks', async () => {
    const r = await api().get('/api/tasks?limit=100').set(auth(tok.leadA));
    assert.equal(r.status, 200);
    const to = new Set(r.body.data.map((t) => t.assignedTo._id));
    assert.ok(!to.has(emp.emp4), 'Lead A must not see Emp4 tasks');
    assert.ok(!to.has(emp.leadB), 'Lead A must not see Lead B tasks');
    assert.ok(to.has(emp.emp1));
  });
  it('Admin sees everything', async () => {
    const r = await api().get('/api/tasks?limit=100').set(auth(tok.admin));
    const to = new Set(r.body.data.map((t) => t.assignedTo._id));
    assert.ok(to.has(emp.emp4) && to.has(emp.emp1));
  });
  it('Employee cannot open a colleague’s task; assignee & own lead can', async () => {
    const t = (await newTask('leadA', 'emp1')).body.data;
    assert.equal((await api().get(`/api/tasks/${t._id}`).set(auth(tok.emp2))).status, 403);
    assert.equal((await api().get(`/api/tasks/${t._id}`).set(auth(tok.leadB))).status, 403);
    assert.equal((await api().get(`/api/tasks/${t._id}`).set(auth(tok.emp1))).status, 200);
    assert.equal((await api().get(`/api/tasks/${t._id}`).set(auth(tok.leadA))).status, 200);
  });
  it('Employee cannot list all tasks', async () => {
    assert.equal((await api().get('/api/tasks').set(auth(tok.emp1))).status, 403);
  });
  it('responses carry per-user permissions for the UI', async () => {
    const t = (await newTask('leadA', 'emp1')).body.data;
    assert.equal(t.permissions.canEdit, true);
    const mine = await api().get(`/api/tasks/${t._id}`).set(auth(tok.emp1));
    assert.equal(mine.body.data.permissions.canEdit, false);
    assert.equal(mine.body.data.permissions.canStart, true);
  });
});

/* ============================================================== */
describe('Task attachments', () => {
  let taskId;
  before(async () => {
    taskId = (await newTask('leadA', 'emp1')).body.data._id;
    await api().patch(`/api/tasks/${taskId}/status`).set(auth(tok.emp1)).send({ status: 'in-progress' });
  });
  const pdf = Buffer.from('%PDF-1.4 test');

  it('non-assignee upload is rejected and writes NOTHING to disk', async () => {
    const before = fs.readdirSync(path.join(uploadDir, 'tasks')).length;
    const r = await api()
      .post(`/api/tasks/${taskId}/attachments`)
      .set(auth(tok.emp2))
      .attach('files', pdf, { filename: 'x.pdf', contentType: 'application/pdf' });
    assert.equal(r.status, 403);
    assert.equal(fs.readdirSync(path.join(uploadDir, 'tasks')).length, before);
  });
  it('disallowed type rejected', async () => {
    const r = await api()
      .post(`/api/tasks/${taskId}/attachments`)
      .set(auth(tok.emp1))
      .attach('files', Buffer.from('MZ'), { filename: 'virus.exe', contentType: 'application/x-msdownload' });
    assert.equal(r.status, 400);
  });
  it('spoofed extension/mime mismatch rejected', async () => {
    const r = await api()
      .post(`/api/tasks/${taskId}/attachments`)
      .set(auth(tok.emp1))
      .attach('files', Buffer.from('<script>'), { filename: 'a.pdf', contentType: 'text/html' });
    assert.equal(r.status, 400);
  });
  let url;
  it('assignee can upload a pdf', async () => {
    const r = await api()
      .post(`/api/tasks/${taskId}/attachments`)
      .set(auth(tok.emp1))
      .attach('files', pdf, { filename: 'report.pdf', contentType: 'application/pdf' });
    assert.equal(r.status, 200);
    url = r.body.data.submission.attachments[0].url;
    assert.match(url, /^\/tasks\/.+\/attachments\/task-/);
  });
  it('download needs auth + visibility; own lead allowed, stranger denied', async () => {
    assert.equal((await api().get(`/api${url}`)).status, 401);
    assert.equal((await api().get(`/api${url}`).set(auth(tok.emp2))).status, 403);
    assert.equal((await api().get(`/api${url}`).set(auth(tok.leadB))).status, 403);
    const ok = await api().get(`/api${url}`).set(auth(tok.leadA));
    assert.equal(ok.status, 200);
    assert.match(ok.headers['content-disposition'], /report\.pdf/);
  });
  it('files uploaded before submit are kept on submit', async () => {
    const r = await api().patch(`/api/tasks/${taskId}/status`).set(auth(tok.emp1)).send({ status: 'submitted' });
    assert.equal(r.body.data.submission.attachments.length, 1);
  });
  it('path traversal in filename is rejected', async () => {
    const r = await api().get(`/api/tasks/${taskId}/attachments/..%2F..%2Fetc%2Fpasswd`).set(auth(tok.leadA));
    assert.ok([400, 404].includes(r.status));
  });
});

/* ============================================================== */
describe('LEAVE APPROVAL matrix (HTTP)', () => {
  const apply = (as, r = nextRange(), extra = {}) =>
    api().post('/api/leaves').set(auth(tok[as])).send({ leaveType: 'casual', reason: 'Family function', ...r, ...extra });
  const review = (as, id, action = 'approve', reviewNote) =>
    api().patch(`/api/leaves/${id}/review`).set(auth(tok[as])).send({ action, reviewNote });

  it('Emp1 (team A): Lead A ✅ · Lead B ❌', async () => {
    const l = (await apply('emp1')).body.data;
    assert.equal(l.status, 'pending');
    assert.equal((await review('leadB', l._id)).status, 403);
    assert.equal((await review('emp1', l._id)).status, 403);
    assert.equal((await review('leadA', l._id)).status, 200);
  });
  it('Emp4 (team B): Lead A ❌ · Lead B ✅', async () => {
    const l = (await apply('emp4')).body.data;
    assert.equal((await review('leadA', l._id)).status, 403);
    assert.equal((await review('leadB', l._id)).status, 200);
  });
  it('Emp2 (team A): Admin override ✅', async () => {
    const l = (await apply('emp2')).body.data;
    assert.equal((await review('admin', l._id)).status, 200);
  });
  it('Orphan (no teamLeadId): leads ❌ · Admin ✅', async () => {
    const l = (await apply('orphan')).body.data;
    assert.equal((await review('leadA', l._id)).status, 403);
    assert.equal((await review('leadB', l._id)).status, 403);
    assert.equal((await review('admin', l._id)).status, 200);
  });
  it('Team Lead leave: only Admin (not self, not other lead)', async () => {
    const l = (await apply('leadA')).body.data;
    assert.equal((await review('leadA', l._id)).status, 403);
    assert.equal((await review('leadB', l._id)).status, 403);
    assert.equal((await review('admin', l._id)).status, 200);
  });
  it('Admin leave: auto-approved, balance deducted, nobody can review', async () => {
    const r = await apply('admin');
    assert.equal(r.body.data.status, 'approved');
    assert.equal(r.body.data.autoApproved, true);
    assert.equal((await review('admin', r.body.data._id)).status, 403);
  });
  it('reject requires a reason (validated) and refunds the balance', async () => {
    const week = nextRange(1);
    const before = (await api().get('/api/leaves/my/balance').set(auth(tok.emp2))).body.data.casual.remaining;
    const l = (await apply('emp2', week)).body.data;
    assert.equal((await review('leadA', l._id, 'reject')).status, 400);
    assert.equal((await review('leadA', l._id, 'reject', 'Sprint deadline')).status, 200);
    const after = (await api().get('/api/leaves/my/balance').set(auth(tok.emp2))).body.data.casual.remaining;
    assert.equal(after, before);
  });
  it('double review is refused (no double refund)', async () => {
    const l = (await apply('emp1')).body.data;
    await review('leadA', l._id, 'reject', 'No');
    assert.equal((await review('leadA', l._id, 'reject', 'No')).status, 400);
    assert.equal((await review('admin', l._id, 'approve')).status, 400);
  });
  it('Lead lists only their team; rows say canReview; Admin sees all', async () => {
    const l1 = (await apply('emp1')).body.data;
    await apply('emp4');
    await apply('orphan');
    const lead = await api().get('/api/leaves?limit=100').set(auth(tok.leadA));
    const ids = new Set(lead.body.data.map((x) => x.employeeId._id));
    assert.ok(ids.has(emp.emp1) && ids.has(emp.emp2));
    assert.ok(!ids.has(emp.emp4) && !ids.has(emp.orphan) && !ids.has(emp.leadA));
    assert.equal(lead.body.data.find((x) => x._id === l1._id).canReview, true);

    const all = await api().get('/api/leaves?limit=100').set(auth(tok.admin));
    const aids = new Set(all.body.data.map((x) => x.employeeId._id));
    assert.ok(aids.has(emp.emp4) && aids.has(emp.orphan));
    // Admin sees canReview=true for orphan's pending leave
    assert.equal(all.body.data.find((x) => x.employeeId._id === emp.orphan && x.status === 'pending').canReview, true);
  });
  it('Lead B filtering by an out-of-team employee gets nothing', async () => {
    const r = await api().get(`/api/leaves?employeeId=${emp.emp1}`).set(auth(tok.leadB));
    assert.equal(r.body.data.length, 0);
  });
  it('Lead can read own team balance, not others’', async () => {
    assert.equal((await api().get(`/api/leaves/balance/${emp.emp1}`).set(auth(tok.leadA))).status, 200);
    assert.equal((await api().get(`/api/leaves/balance/${emp.emp4}`).set(auth(tok.leadA))).status, 403);
    assert.equal((await api().put(`/api/leaves/balance/${emp.emp1}`).set(auth(tok.leadA)).send({ balances: {} })).status, 403);
  });
});

describe('Leave business rules', () => {
  const apply = (as, body) => api().post('/api/leaves').set(auth(tok[as])).send({ leaveType: 'sick', reason: 'Not well today', ...body });

  it('overlapping request → 409', async () => {
    const r = nextRange();
    assert.equal((await apply('emp4', r)).status, 201);
    assert.equal((await apply('emp4', r)).status, 409);
  });
  it('weekend-only range → 400', async () => {
    const sat = monday(weekCursor++);
    sat.setUTCDate(sat.getUTCDate() + 5);
    const sun = new Date(sat);
    sun.setUTCDate(sun.getUTCDate() + 1);
    assert.equal((await apply('emp4', { startDate: iso(sat), endDate: iso(sun) })).status, 400);
  });
  it('end before start → 400; invalid calendar date → 400', async () => {
    assert.equal((await apply('emp4', { startDate: '2099-05-10', endDate: '2099-05-01' })).status, 400);
    assert.equal((await apply('emp4', { startDate: '2099-02-30', endDate: '2099-03-01' })).status, 400);
  });
  it('spanning two years → 400', async () => {
    assert.equal((await apply('emp4', { startDate: '2098-12-29', endDate: '2099-01-02' })).status, 400);
  });
  it('too far in the past → 400', async () => {
    assert.equal((await apply('emp4', { startDate: '2020-01-06', endDate: '2020-01-07' })).status, 400);
  });
  it('insufficient balance → 400 and nothing reserved', async () => {
    const before = (await api().get('/api/leaves/my/balance').set(auth(tok.emp4))).body.data.earned.remaining;
    const r = await apply('emp4', { leaveType: 'earned', startDate: '2099-03-02', endDate: '2099-06-30' });
    assert.equal(r.status, 400);
    const after = (await api().get('/api/leaves/my/balance').set(auth(tok.emp4))).body.data.earned.remaining;
    assert.equal(after, before);
  });
  it('parallel requests can never overspend the balance', async () => {
    await createEmp('racer', 'employee', 'RC');
    // casual = 12 days. Fire 6 non-overlapping 3-day requests at once (=18 days)
    const results = await Promise.all(
      Array.from({ length: 6 }, (_, i) => api().post('/api/leaves').set(auth(tok.racer)).send({ leaveType: 'casual', reason: 'Parallel test', ...yRange(10 + i, 2) }))
    );
    const created = results.filter((r) => r.status === 201).length;
    const bal = (await api().get(`/api/leaves/my/balance?year=${Y}`).set(auth(tok.racer))).body.data.casual;
    assert.ok(bal.remaining >= 0, `remaining went negative: ${bal.remaining}`);
    assert.equal(bal.used, created * 3);
    assert.ok(created <= 4);
  });
  it('employee cancels pending leave → refund; cannot cancel someone else’s', async () => {
    const before = (await api().get('/api/leaves/my/balance').set(auth(tok.emp2))).body.data.casual.remaining;
    const l = (await apply('emp2', { leaveType: 'casual', ...nextRange() })).body.data;
    assert.equal((await api().patch(`/api/leaves/${l._id}/cancel`).set(auth(tok.emp1))).status, 403);
    assert.equal((await api().patch(`/api/leaves/${l._id}/cancel`).set(auth(tok.emp2))).status, 200);
    const after = (await api().get('/api/leaves/my/balance').set(auth(tok.emp2))).body.data.casual.remaining;
    assert.equal(after, before);
  });
  it('balance total cannot be set below used', async () => {
    await api().post('/api/leaves').set(auth(tok.emp1)).send({ leaveType: 'casual', reason: 'Balance floor test', ...yRange(30) }).expect(201);
    const r = await api().put(`/api/leaves/balance/${emp.emp1}`).set(auth(tok.admin)).send({ year: Y, balances: { casual: { total: 0 } } });
    assert.equal(r.status, 400);
  });
});

/* ============================================================== */
describe('Employees: hierarchy integrity + privacy', () => {
  it('Team lead list: own team + self only, NO salary/bank data', async () => {
    const r = await api().get('/api/employees?limit=100').set(auth(tok.leadA));
    assert.equal(r.status, 200);
    const names = r.body.data.map((e) => e.firstName).sort();
    assert.deepEqual(names, ['emp1', 'emp2', 'leadA']);
    assert.ok(r.body.data.every((e) => e.salary === undefined && e.bankDetails === undefined));
  });
  it('Admin list includes salary', async () => {
    const r = await api().get('/api/employees?limit=100').set(auth(tok.admin));
    assert.ok(r.body.data.every((e) => e.salary !== undefined));
  });
  it('Team lead cannot open out-of-team profile, create, update or see salaries', async () => {
    assert.equal((await api().get(`/api/employees/${emp.emp4}`).set(auth(tok.leadA))).status, 403);
    assert.equal((await api().post('/api/employees').set(auth(tok.leadA)).send({})).status, 403);
    assert.equal((await api().put(`/api/employees/${emp.emp1}`).set(auth(tok.leadA)).send({ firstName: 'X' })).status, 403);
    assert.equal((await api().get('/api/employees/salary').set(auth(tok.leadA))).status, 403);
  });
  it('/options: lead → self + team; admin → all active; employee ❌', async () => {
    const lead = await api().get('/api/employees/options').set(auth(tok.leadA));
    assert.deepEqual(lead.body.data.map((e) => e.firstName).sort(), ['emp1', 'emp2', 'leadA']);
    const adm = await api().get('/api/employees/options').set(auth(tok.admin));
    assert.ok(adm.body.data.length >= 7);
    assert.equal((await api().get('/api/employees/options').set(auth(tok.emp1))).status, 403);
  });
  it('team lead must be a real, active Team Lead', async () => {
    const r = await api().post('/api/employees').set(auth(tok.admin)).send({
      email: 'bad@t.com', password: PW, employeeId: 'BAD1', firstName: 'Bad', lastName: 'Lead', teamLeadId: emp.emp1,
    });
    assert.equal(r.status, 400);
  });
  it('cannot be own team lead; can clear with null', async () => {
    assert.equal((await api().put(`/api/employees/${emp.leadA}`).set(auth(tok.admin)).send({ teamLeadId: emp.leadA })).status, 200); // ignored: leads have none
    const r = await api().put(`/api/employees/${emp.emp2}`).set(auth(tok.admin)).send({ teamLeadId: emp.leadB });
    assert.equal(r.body.data.teamLeadId._id, emp.leadB);
    const cleared = await api().put(`/api/employees/${emp.emp2}`).set(auth(tok.admin)).send({ teamLeadId: null });
    assert.equal(cleared.body.data.teamLeadId, undefined);
    await api().put(`/api/employees/${emp.emp2}`).set(auth(tok.admin)).send({ teamLeadId: emp.leadA }).expect(200);
  });
  it('cannot demote a team lead who still has members', async () => {
    const r = await api().put(`/api/employees/${emp.leadA}`).set(auth(tok.admin)).send({ role: 'employee' });
    assert.equal(r.status, 400);
    assert.match(r.body.message, /Reassign/);
  });
  it('promoting an employee to team_lead clears their own team lead', async () => {
    await createEmp('rising', 'employee', 'RS', 'leadB');
    const r = await api().put(`/api/employees/${emp.rising}`).set(auth(tok.admin)).send({ role: 'team_lead' });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.role, 'team_lead');
    assert.equal(r.body.data.teamLeadId, undefined);
  });
  it('last-admin protections', async () => {
    assert.equal((await api().patch(`/api/employees/${emp.admin}/status`).set(auth(tok.admin)).send({ isActive: false })).status, 400);
    assert.equal((await api().delete(`/api/employees/${emp.admin}`).set(auth(tok.admin))).status, 400);
    assert.equal((await api().put(`/api/employees/${emp.admin}`).set(auth(tok.admin)).send({ role: 'employee' })).status, 400);
  });
  it('partial salary update does not wipe other components; net is computed', async () => {
    await api().put(`/api/employees/${emp.emp1}`).set(auth(tok.admin)).send({ salary: { basic: 40000, hra: 8000, allowances: 2000, deductions: 1000 } }).expect(200);
    const r = await api().put(`/api/employees/${emp.emp1}`).set(auth(tok.admin)).send({ salary: { basic: 50000 } });
    assert.equal(r.body.data.salary.hra, 8000);
    assert.equal(r.body.data.salary.netSalary, 50000 + 8000 + 2000 - 1000);
  });
  it('duplicate email / employeeId → 409', async () => {
    const base = { password: PW, firstName: 'D', lastName: 'D' };
    assert.equal((await api().post('/api/employees').set(auth(tok.admin)).send({ ...base, email: 'emp1@t.com', employeeId: 'ZZ1' })).status, 409);
    assert.equal((await api().post('/api/employees').set(auth(tok.admin)).send({ ...base, email: 'new@t.com', employeeId: 'e1' })).status, 409);
  });
  it('weak password rejected on create', async () => {
    const r = await api().post('/api/employees').set(auth(tok.admin)).send({
      email: 'weak@t.com', password: '12345678', employeeId: 'WK1', firstName: 'W', lastName: 'K',
    });
    assert.equal(r.status, 400);
  });
  it('admin password reset signs the user out', async () => {
    await createEmp('resetme', 'employee', 'RM');
    await api().patch(`/api/employees/${emp.resetme}/password`).set(auth(tok.admin)).send({ newPassword: 'Brandnew1pw' }).expect(200);
    await login('resetme@t.com', 'Brandnew1pw');
    assert.equal((await api().post('/api/auth/login').send({ email: 'resetme@t.com', password: PW })).status, 401);
  });
});

/* ============================================================== */
describe('Attendance, dashboard, misc', () => {
  it('check-in twice → 400; check-out works', async () => {
    assert.equal((await api().post('/api/attendance/check-in').set(auth(tok.emp1)).send({})).status, 200);
    assert.equal((await api().post('/api/attendance/check-in').set(auth(tok.emp1)).send({})).status, 400);
    assert.equal((await api().post('/api/attendance/check-out').set(auth(tok.emp1))).status, 200);
  });
  it('Lead attendance list scoped to team + self', async () => {
    await api().post('/api/attendance/check-in').set(auth(tok.emp4)).send({});
    const r = await api().get('/api/attendance?limit=100').set(auth(tok.leadA));
    const ids = new Set(r.body.data.map((a) => a.employeeId._id));
    assert.ok(ids.has(emp.emp1));
    assert.ok(!ids.has(emp.emp4));
  });
  it('Employee cannot list org attendance', async () => {
    assert.equal((await api().get('/api/attendance').set(auth(tok.emp1))).status, 403);
  });
  it('dashboard: team lead sees team scope, employee blocked from admin dashboard', async () => {
    const r = await api().get('/api/dashboard/admin').set(auth(tok.leadA));
    assert.equal(r.status, 200);
    assert.equal(r.body.data.scope, 'team');
    assert.equal((await api().get('/api/dashboard/admin').set(auth(tok.emp1))).status, 403);
    assert.equal((await api().get('/api/dashboard/employee').set(auth(tok.emp1))).status, 200);
  });
  it('announcements & holidays & settings are validated and admin-only to write', async () => {
    assert.equal((await api().post('/api/announcements').set(auth(tok.leadA)).send({ title: 'Hello', content: 'World' })).status, 403);
    assert.equal((await api().post('/api/announcements').set(auth(tok.admin)).send({ title: 'x' })).status, 400);
    const ok = await api().post('/api/announcements').set(auth(tok.admin)).send({ title: 'Hello', content: 'World', targetDepartment: '' });
    assert.equal(ok.status, 201);
    assert.equal((await api().post('/api/holidays').set(auth(tok.admin)).send({ name: 'Test Day', date: '2099-01-01' })).status, 201);
    assert.equal((await api().post('/api/holidays').set(auth(tok.admin)).send({ name: 'Bad', date: 'tomorrow' })).status, 400);
    assert.equal((await api().put('/api/settings').set(auth(tok.admin)).send({ workStartTime: '25:00' })).status, 400);
    assert.equal((await api().put('/api/settings').set(auth(tok.emp1)).send({ companyName: 'Hax' })).status, 403);
  });
  it('holiday is excluded from leave day-count', async () => {
    // 2099-01-01 is a Thursday and was created above as a holiday
    const r = await api().post('/api/leaves').set(auth(tok.emp1)).send({
      leaveType: 'casual', reason: 'Long weekend trip', startDate: '2099-01-01', endDate: '2099-01-02',
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.totalDays, 1);
  });
  it('malformed / oversized bodies and unknown routes are handled cleanly', async () => {
    const bad = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    assert.equal(bad.status, 400);
    assert.equal((await api().get('/api/nope')).status, 404);
    assert.equal((await api().get('/api/tasks/not-an-id').set(auth(tok.admin))).status, 400);
  });
  it('health endpoint reports DB state', async () => {
    const r = await api().get('/api/health');
    assert.equal(r.status, 200);
  });
});
