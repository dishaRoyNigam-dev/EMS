import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canAssignTask,
  canReviewTask,
  canReviewLeave,
  leaveApproverKind,
  taskPermissions,
} from '../src/utils/permissions.js';

// Org from the spec: Admin ▸ Lead A (Emp1, Emp2), Lead B (Emp4), orphan (no lead)
const admin = { role: 'admin', employeeId: 'admin' };
const leadA = { role: 'team_lead', employeeId: 'leadA' };
const leadB = { role: 'team_lead', employeeId: 'leadB' };
const emp1 = { role: 'employee', employeeId: 'emp1' };

const E = {
  admin: { _id: 'admin' },
  leadA: { _id: 'leadA' },
  leadB: { _id: 'leadB' },
  emp1: { _id: 'emp1', teamLeadId: 'leadA' },
  emp4: { _id: 'emp4', teamLeadId: 'leadB' },
};

describe('TASK ASSIGNMENT matrix', () => {
  const targets = ['admin', 'leadA', 'leadB', 'emp1', 'emp4'];
  const expected = {
    admin: [true, true, true, true, true],
    leadA: [false, true, false, true, false],
    leadB: [false, false, true, false, true],
    emp1: [false, false, false, false, false],
  };
  const actors = { admin, leadA, leadB, emp1 };

  for (const [name, row] of Object.entries(expected)) {
    row.forEach((want, i) => {
      it(`${name} → ${targets[i]} = ${want ? 'ALLOWED' : 'DENIED'}`, () => {
        assert.equal(canAssignTask(actors[name], E[targets[i]]), want);
      });
    });
  }
});

describe('TASK APPROVAL', () => {
  const task = (by, to, extra = {}) => ({ assignedBy: by, assignedTo: to, status: 'submitted', ...extra });

  it('assigner approves (Lead A → Emp1)', () => {
    assert.equal(canReviewTask(leadA, task('leadA', 'emp1')), true);
  });
  it('another lead cannot approve', () => {
    assert.equal(canReviewTask(leadB, task('leadA', 'emp1')), false);
  });
  it('admin can approve admin-assigned task', () => {
    assert.equal(canReviewTask(admin, task('admin', 'emp1')), true);
    assert.equal(canReviewTask(admin, task('admin', 'leadA')), true);
  });
  it('Lead self-task → only admin approves', () => {
    assert.equal(canReviewTask(leadA, task('leadA', 'leadA')), false);
    assert.equal(canReviewTask(admin, task('leadA', 'leadA')), true);
  });
  it('Admin self-task → nobody (auto-approve)', () => {
    assert.equal(canReviewTask(admin, task('admin', 'admin', { autoApprove: true })), false);
  });
  it('employee never reviews', () => {
    assert.equal(canReviewTask(emp1, task('emp1', 'emp1')), false);
  });
  it('permissions object exposes canReview only when submitted', () => {
    assert.equal(taskPermissions(leadA, task('leadA', 'emp1', { status: 'pending' }), 'leadA').canReview, false);
    assert.equal(taskPermissions(leadA, task('leadA', 'emp1'), 'leadA').canReview, true);
  });
});

describe('LEAVE APPROVAL matrix', () => {
  const L = (employeeId, applicantRole, teamLeadId) => ({ employeeId, applicantRole, teamLeadId });

  const cases = [
    // applicant, [admin, leadA, leadB]
    ['Admin (self)', L('admin', 'admin'), [false, false, false]],
    ['Lead A', L('leadA', 'team_lead'), [true, false, false]],
    ['Lead B', L('leadB', 'team_lead'), [true, false, false]],
    ['Emp1 (team A)', L('emp1', 'employee', 'leadA'), [true, true, false]],
    ['Emp4 (team B)', L('emp4', 'employee', 'leadB'), [true, false, true]],
    ['Orphan (no lead)', L('orph', 'employee', null), [true, false, false]],
  ];
  const approvers = [admin, leadA, leadB];
  const names = ['Admin', 'Lead A', 'Lead B'];

  for (const [label, leave, row] of cases) {
    row.forEach((want, i) => {
      it(`${label} reviewed by ${names[i]} = ${want ? 'ALLOWED' : 'DENIED'}`, () => {
        assert.equal(canReviewLeave(approvers[i], leave), want);
      });
    });
  }

  it('approver hint', () => {
    assert.equal(leaveApproverKind({ applicantRole: 'employee', teamLeadId: 'x' }), 'team_lead');
    assert.equal(leaveApproverKind({ applicantRole: 'employee', teamLeadId: null }), 'admin');
    assert.equal(leaveApproverKind({ applicantRole: 'team_lead' }), 'admin');
    assert.equal(leaveApproverKind({ applicantRole: 'admin' }), 'none');
  });
});
