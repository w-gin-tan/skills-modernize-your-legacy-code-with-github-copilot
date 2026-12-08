const readline = require('node:readline');

const INITIAL_BALANCE_CENTS = 100_000;
const MAX_BALANCE_CENTS = 99_999_999;

function assertValidAmount(amountCents) {
  if (!Number.isInteger(amountCents) || amountCents < 0 || amountCents > MAX_BALANCE_CENTS) {
    throw new RangeError('Amount must be between 0.00 and 999999.99.');
  }
}

class Account {
  #balanceCents = INITIAL_BALANCE_CENTS;

  get balanceCents() {
    return this.#balanceCents;
  }

  credit(amountCents) {
    assertValidAmount(amountCents);
    if (this.#balanceCents + amountCents > MAX_BALANCE_CENTS) {
      return false;
    }

    this.#balanceCents += amountCents;
    return true;
  }

  debit(amountCents) {
    assertValidAmount(amountCents);
    if (this.#balanceCents < amountCents) {
      return false;
    }

    this.#balanceCents -= amountCents;
    return true;
  }
}

function parseAmountToCents(input) {
  const amount = input.trim();
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(amount);

  if (!match) {
    return null;
  }

  const dollars = Number(match[1]);
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  return dollars * 100 + cents;
}

function formatBalance(balanceCents) {
  const dollars = Math.floor(balanceCents / 100).toString().padStart(6, '0');
  const cents = (balanceCents % 100).toString().padStart(2, '0');
  return `${dollars}.${cents}`;
}

async function runApplication({ input = process.stdin, output = process.stdout } = {}) {
  const terminal = readline.createInterface({ input, output });
  const lines = terminal[Symbol.asyncIterator]();
  const account = new Account();

  async function readLine(prompt) {
    output.write(prompt);
    const result = await lines.next();
    return result.done ? null : result.value;
  }

  async function readAmount(operation) {
    while (true) {
      const inputValue = await readLine(`Enter ${operation} amount: \n`);
      if (inputValue === null) {
        return null;
      }

      const amountCents = parseAmountToCents(inputValue);
      if (amountCents !== null) {
        return amountCents;
      }

      output.write('Invalid amount. Enter up to 6 whole digits and 2 decimal places.\n');
    }
  }

  try {
    let shouldExit = false;

    while (!shouldExit) {
      output.write(
        '--------------------------------\n' +
          'Account Management System\n' +
          '1. View Balance\n' +
          '2. Credit Account\n' +
          '3. Debit Account\n' +
          '4. Exit\n' +
          '--------------------------------\n',
      );

      const choice = await readLine('Enter your choice (1-4): \n');
      if (choice === null) {
        break;
      }

      switch (choice.trim()) {
        case '1':
          output.write(`Current balance: ${formatBalance(account.balanceCents)}\n`);
          break;
        case '2': {
          const amountCents = await readAmount('credit');
          if (amountCents === null) {
            shouldExit = true;
          } else if (account.credit(amountCents)) {
            output.write(`Amount credited. New balance: ${formatBalance(account.balanceCents)}\n`);
          } else {
            output.write('Credit exceeds maximum supported balance of 999999.99.\n');
          }
          break;
        }
        case '3': {
          const amountCents = await readAmount('debit');
          if (amountCents === null) {
            shouldExit = true;
          } else if (account.debit(amountCents)) {
            output.write(`Amount debited. New balance: ${formatBalance(account.balanceCents)}\n`);
          } else {
            output.write('Insufficient funds for this debit.\n');
          }
          break;
        }
        case '4':
          shouldExit = true;
          break;
        default:
          output.write('Invalid choice, please select 1-4.\n');
      }
    }

    output.write('Exiting the program. Goodbye!\n');
  } finally {
    terminal.close();
  }
}

if (require.main === module) {
  runApplication().catch((error) => {
    console.error('Unable to run the accounting application:', error);
    process.exitCode = 1;
  });
}

module.exports = { Account, formatBalance, parseAmountToCents, runApplication };
