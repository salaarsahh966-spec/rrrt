# Security Specification - Vitra Accounting

## 1. Data Invariants
- A transaction must belong to a valid user.
- The `userId` in a transaction must match the authenticated user's UID.
- A user can only see and modify their own profile and transactions.
- Amounts must be positive numbers.
- Types must be either 'income' or 'expense'.

## 2. The Dirty Dozen Payloads (Rejection Tests)
1. Creating a transaction for another user (spoofing `userId`).
2. Reading another user's transaction.
3. Updating the `amount` of someone else's transaction.
4. Deleting another user's transaction.
5. Creating a profile with a `uid` that doesn't match the auth UID.
6. Updating `uid` or `email` in the user profile (immutability).
7. Injecting a 1MB string into the `description` field.
8. Setting a negative `amount` in a transaction.
9. Using an invalid `type` (e.g., 'theft') in a transaction.
10. Anonymous user attempting to write a transaction.
11. Unverified user (if required) attempting to write (optional based on app needs, but let's stick to simple auth for now).
12. Bulk list query without `userId` filter (checking if rule enforces relational isolation).

## 3. Test Runner (Draft)
I will implement `firestore.rules` and verify them using the logic below.
