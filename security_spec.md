# Discover Bahrain Live — Security Specification & Payload TDD

## 1. Core Data Invariants
1. **Strict Admin Gate**: Only documents present in `/admins/{uid}` (or bootstrapped super-admin `mekoogk@gmail.com` with `email_verified == true`) hold administrative privileges. Users cannot self-assign `isSuspended`, `isVerified`, `isFeatured`, or create `/admins/{uid}` for other accounts.
2. **PII Isolation**: User emails, phone numbers, and advertiser/business applicant contact information are strictly isolated in `/users/{userId}/private/{docId}`, `/ad_campaigns/{adId}/private/{docId}`, and `/directory_submissions/{submissionId}`—never exposed in public `users` or `ad_campaigns` reads.
3. **Editorial Gate on News & Ads**: `news_items` and `ad_campaigns` created by non-admins or awaiting verification cannot be publicly listed or marked `published`/`approved`. Only `isAdmin()` can transition `news_items.status` to `published` or `ad_campaigns.status` to `approved`.
4. **Directory Approval Gate**: New business applications go to `/directory_submissions` with `status == 'pending'`. Only `isAdmin()` can approve/publish into `/directory_listings`.
5. **Community Ownership & Atomicity**: Community `posts` and `comments` require `authorId == request.auth.uid`, verified user email, and non-suspended account status. Likes and follow edges use atomic batched increments guarded by `existsAfter`/`getAfter` or strictly scoped keys.
6. **Temporal & Immutable Field Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on update.
7. **Receive-Only Social Mailbox Gate (`info@discoverbahren.com`)**: Documents in `/inbound_mailbox/{messageId}` must enforce `toAddress == 'info@discoverbahren.com'` and `direction == 'inbound_only'`, restrict reads strictly to `senderUid == request.auth.uid || isAdmin()`, and restrict status updates/deletions to `isAdmin()`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Privilege Escalation**: Unverified or standard user attempts `setDoc(/admins/{uid}, { uid, email, createdAt })`.
2. **Self-Suspension Bypass**: Suspended user attempts `updateDoc(/users/{uid}, { isSuspended: false })`.
3. **PII Leak (User Private Read)**: Authenticated user B attempts `getDoc(/users/{userA}/private/info)`.
4. **PII Leak (Ad Contact Read)**: Authenticated user B attempts `getDoc(/ad_campaigns/{adId}/private/contact)`.
5. **Shadow Ghost Field on Profile Create**: User creates `/users/{uid}` with extra key `{ isAdmin: true }`.
6. **Spoofed Post Author**: User A attempts `addDoc(/posts, { authorId: 'userB', ... })`.
7. **Bypassing News Verification**: Standard user attempts `addDoc(/news_items, { status: 'published', ... })`.
8. **Fake Ad Approval**: Advertiser attempts `updateDoc(/ad_campaigns/{adId}, { status: 'approved' })`.
9. **Unauthorized Report Scraping**: Non-admin user attempts `list` on `/reports` without `reporterId == auth.uid`.
10. **ID Poisoning**: User attempts write to `/posts/{1500_char_id}` or invalid characters `../admin`.
11. **Timestamp Forgery**: User attempts `addDoc(/posts, { createdAt: Timestamp.fromMillis(0), ... })` instead of `serverTimestamp()`.
12. **Submission Hijack**: Non-admin attempts `updateDoc(/directory_submissions/{subId}, { status: 'approved' })`.
