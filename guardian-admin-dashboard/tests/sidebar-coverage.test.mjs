import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_NAV_ITEMS } from '../src/utils/constants.js';

const restricted = ['patients', 'patient-overview', 'task-management', 'nurse-roster', 'support-ticket'];
const visible = role => ADMIN_NAV_ITEMS.filter(item => item.roles?.includes(role)).map(item => item.id);

test('caretaker sidebar hides routes restricted to clinical staff and admins', () => {
  for (const id of restricted) assert.ok(!visible('caretaker').includes(id), id);
});

for (const role of ['admin', 'doctor', 'nurse']) {
  test(role + ' retains clinical and support links', () => {
    for (const id of restricted) assert.ok(visible(role).includes(id), id);
  });
}

test('Receptionist remains visible to all four roles and Location stays admin-only', () => {
  for (const role of ['admin', 'doctor', 'nurse', 'caretaker']) {
    assert.ok(visible(role).includes('receptionist'), role);
    assert.equal(visible(role).includes('locations'), role === 'admin');
  }
});
