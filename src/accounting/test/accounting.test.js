const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { test } = require('node:test');

const applicationPath = path.join(__dirname, '..', 'index.js');

function runApplication(input) {
  const result = spawnSync(process.execPath, [applicationPath], {
    encoding: 'utf8',
    input,
  });

  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('TC-001 displays the initialized account balance', () => {
  const output = runApplication('1\n4\n');

  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-002 credits a positive amount and displays the updated balance', () => {
  const output = runApplication('2\n125.50\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001125\.50/);
  assert.match(output, /Current balance: 001125\.50/);
});

test('TC-003 debits an amount below the balance and displays the updated balance', () => {
  const output = runApplication('3\n125.50\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 000874\.50/);
  assert.match(output, /Current balance: 000874\.50/);
});

test('TC-004 permits a debit equal to the full balance', () => {
  const output = runApplication('3\n1000.00\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assert.match(output, /Current balance: 000000\.00/);
});

test('TC-005 rejects a debit above the balance without changing it', () => {
  const output = runApplication('3\n1000.01\n1\n4\n');

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-006 accepts a zero-value credit without changing the balance', () => {
  const output = runApplication('2\n0\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-007 accepts a zero-value debit without changing the balance', () => {
  const output = runApplication('3\n0\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-008 retains changes across multiple operations in one session', () => {
  const output = runApplication('2\n100.00\n3\n25.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001100\.00/);
  assert.match(output, /Amount debited\. New balance: 001075\.00/);
  assert.match(output, /Current balance: 001075\.00/);
});

test('TC-009 reports an invalid menu choice and continues to show the menu', () => {
  const output = runApplication('5\n4\n');

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.equal((output.match(/Account Management System/g) ?? []).length, 2);
  assert.match(output, /Exiting the program\. Goodbye!/);
});

test('TC-010 exits and displays the goodbye message', () => {
  const output = runApplication('4\n');

  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal((output.match(/Enter your choice \(1-4\):/g) ?? []).length, 1);
});

test('TC-011 initializes a fresh balance after the application restarts', () => {
  const firstProcess = runApplication('2\n100.00\n4\n');
  const secondProcess = runApplication('1\n4\n');

  assert.match(firstProcess, /Amount credited\. New balance: 001100\.00/);
  assert.match(secondProcess, /Current balance: 001000\.00/);
});
