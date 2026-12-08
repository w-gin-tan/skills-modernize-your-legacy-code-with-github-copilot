# COBOL Student Account System

This legacy application provides a simple account-management menu for managing a student account balance.

## COBOL files

### `src/cobol/main.cob`

- Defines the `MainProgram` entry point.
- Displays the account-management menu and accepts choices from 1 through 4.
- Calls `Operations` with the selected operation:
  - `TOTAL ` - view the current balance
  - `CREDIT` - credit the account
  - `DEBIT ` - debit the account
  - choice 4 exits the program
- Displays a message and exits when the user selects 4.
- Reports invalid menu choices and continues to display the menu.

### `src/cobol/operations.cob`

- Defines the `Operations` program.
- Implements the account operations used by `main.cob`.
- Reads the persisted in-memory balance from `DataProgram` before credit and debit operations.
- Prompts for an amount and accepts it into a six-digit whole-number and two-decimal-place field.
- Credits by adding the entered amount to the current balance and writes the result to `DataProgram`.
- Debits only when the current balance is greater than or equal to the requested amount.
- Displays a balance or insufficient-funds message after the operation.

### `src/cobol/data.cob`

- Defines the `DataProgram` program.
- Stores the account balance in working storage.
- Initializes the student account balance to `1000.00`.
- Supports two operations through `PASSED-OPERATION`:
  - `READ` - copies the stored balance to the caller
  - `WRITE` - replaces the stored balance with the caller's balance
- Acts as the application's balance store, but the balance is process-local and is not written to a persistent database or file.

## Key function flow

1. `MainProgram` presents the menu and validates the selected menu number.
2. `MainProgram` calls `Operations` with a padded operation name.
3. `Operations` calls `DataProgram` to read or update the balance.
4. `DataProgram` returns or stores the balance and control returns to the calling program.

## Student account business rules

- The starting balance is `1000.00`.
- Viewing the balance must report the currently stored balance.
- Credit amounts are added to the current balance.
- Debit amounts must not exceed the current balance.
- When funds are insufficient, no debit or balance update occurs and the system displays `Insufficient funds for this debit.`
- Menu choices are limited to 1 through 4.
- Amounts are represented with up to six whole digits and two decimal places (`PIC 9(6)V99`).
- Account data is retained only while the COBOL application process is running.

## Application data flow

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram (in-memory balance, starts at 1000.00)

    loop Until the user chooses 4
        Main->>User: Display menu and request choice
        User->>Main: Enter choice
        alt Choice 1: view balance
            Main->>Ops: CALL Operations("TOTAL ")
            Ops->>Data: CALL DataProgram("READ", balance)
            Data-->>Ops: Return stored balance
            Ops-->>User: Display current balance
        else Choice 2: credit account
            Main->>Ops: CALL Operations("CREDIT")
            Ops->>User: Request credit amount
            User->>Ops: Enter amount
            Ops->>Data: READ current balance
            Data-->>Ops: Return stored balance
            Ops->>Ops: Add amount to balance
            Ops->>Data: WRITE updated balance
            Data-->>Ops: Store updated balance
            Ops-->>User: Display credited amount and new balance
        else Choice 3: debit account
            Main->>Ops: CALL Operations("DEBIT ")
            Ops->>User: Request debit amount
            User->>Ops: Enter amount
            Ops->>Data: READ current balance
            Data-->>Ops: Return stored balance
            alt Sufficient funds
                Ops->>Ops: Subtract amount from balance
                Ops->>Data: WRITE updated balance
                Data-->>Ops: Store updated balance
                Ops-->>User: Display debited amount and new balance
            else Insufficient funds
                Ops-->>User: Display insufficient-funds message
            end
        else Choice 4: exit
            Main->>Main: Stop menu loop
        else Invalid choice
            Main-->>User: Display invalid-choice message
        end
    end
    Main-->>User: Display goodbye message
```
