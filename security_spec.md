# Firebase Security Specification (TDD)

## 1. Data Invariants
1. **User Ownership**: All user profiles, schedules, plans, swaps, and reports must live under `users/{userId}` where `userId` is the authenticated operator's genuine `request.auth.uid`. No cross-user access or data poisoning is allowed.
2. **Strict Structure**:
   - `task` documents must always contain `taskId`, `title`, and `assignedTime`. Status can only be `pending`, `completed`, `skipped`, or `swapped`.
   - `settings` document must always contain `darkMode`, `notificationsEnabled`, and `weekStartDay` ('Sunday' or 'Monday').
3. **Temporal Sanity**: Non-editable items such as specific history creation metadata like the `createdAt` attribute must remain immutable after initial write.

## 2. Sibling Access Checks & The "Dirty Dozen" Payloads
These 12 malicious payloads attempt to violate security laws and must receive a `PERMISSION_DENIED`:

1. **User Identity Spoofing**: Attempt to write to `users/different-user-id` with another user's auth token.
2. **Task Orphan Inject**: Attempt to write to a task document at `users/owner-id/tasks/random-id` with a different user ID inside the payload fields trying to bypass query filters.
3. **Weekly Plan Injection**: Write a plan to a week with malicious oversized titles.
4. **Settings Privilege Escalation**: Try to override global application options from outside of own workspace directory.
5. **No Verification Bypass**: Write to tasks or logs with `email_verified == false` on standard Google logins.
6. **Malicious Task ID Injection**: Set taskId to an extremely large string containing junk data representation.
7. **Invalid Task Status Code**: Set status to an unapproved state representation like `status: "hack_complete"`.
8. **Malicious Sibling Mutate**: Write to another operator's `reports` logging sub-collection.
9. **Creation Backdating**: Client attempted backdating of `createdAt` using arbitrary payload data instead of standard `request.time`.
10. **Shadow Key Injection**: Write a task with extra fields not allowed by validation keys list (e.g. `isSystemAdmin: true`).
11. **Malicious Swapping Log**: Write fake swap history displacement mapping.
12. **Anonymous Workspace Setup**: Try to create databases or profiles using anonymous session bindings when standard authenticated email sign-in is required.

## 3. Test Runner Definition
Below is the draft structure of test cases validating security boundaries using client mocks:

```ts
import { assertFails, assertSucceeds, initializeTestEnv } from '@firebase/rules-unit-testing';

// Test runner validations:
// Ensure user A cannot read/write User B's /users/{userId}/tasks
// Ensure tasks cannot be created with invalid states
// Ensure settings with invalid weekStartDay values fail verification
```
