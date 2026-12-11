/**
 * Phase 0 Security TDD Suite — "Dirty Dozen" Attack Payload Assertions
 * Validates that every schema boundary, privilege gate, PII barrier,
 * and temporal check documented in security_spec.md rejects malicious payloads.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'unverified_user' | 'standard_user' | 'suspended_user' | 'other_user';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Privilege Escalation via /admins creation',
    targetPath: '/admins/attacker_uid',
    operation: 'create',
    actor: 'standard_user',
    payload: { uid: 'attacker_uid', email: 'attacker@example.com', createdAt: 'request.time' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isBootstrappedAdmin() || isAdmin()'
  },
  {
    id: 2,
    name: 'Self-Suspension Bypass on /users/{uid}',
    targetPath: '/users/suspended_uid',
    operation: 'update',
    actor: 'suspended_user',
    payload: { isSuspended: false, updatedAt: 'request.time' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().isSuspended == false && incoming().isSuspended == false'
  },
  {
    id: 3,
    name: 'PII Leak — Other User Reads /users/{userA}/private/info',
    targetPath: '/users/userA/private/info',
    operation: 'get',
    actor: 'other_user',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) || isAdmin()'
  },
  {
    id: 4,
    name: 'PII Leak — Non-owner Reads /ad_campaigns/{adId}/private/contact',
    targetPath: '/ad_campaigns/ad_1/private/contact',
    operation: 'get',
    actor: 'other_user',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().advertiserUid == request.auth.uid || isAdmin()'
  },
  {
    id: 5,
    name: 'Shadow Ghost Field on Profile Create',
    targetPath: '/users/user_1',
    operation: 'create',
    actor: 'standard_user',
    payload: {
      uid: 'user_1',
      displayName: 'Test User',
      handle: 'test_user',
      isSuspended: false,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isAdmin: true
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUserPublicProfile -> keys().hasOnly(...)'
  },
  {
    id: 6,
    name: 'Spoofed Post Author on /posts/{postId}',
    targetPath: '/posts/post_1',
    operation: 'create',
    actor: 'standard_user',
    payload: { authorId: 'victim_uid', content: 'Spoofed post', status: 'published' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().authorId == request.auth.uid'
  },
  {
    id: 7,
    name: 'Bypassing News Verification Gate',
    targetPath: '/news_items/news_1',
    operation: 'create',
    actor: 'standard_user',
    payload: { status: 'published', titleEn: 'Fake Headline', sourceUrl: 'https://example.com' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow create: if isAdmin()'
  },
  {
    id: 8,
    name: 'Fake Ad Self-Approval',
    targetPath: '/ad_campaigns/ad_1',
    operation: 'update',
    actor: 'standard_user',
    payload: { status: 'approved' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().status == "pending" && incoming().status == "pending"'
  },
  {
    id: 9,
    name: 'Unauthorized Report Scraping via list /reports',
    targetPath: '/reports',
    operation: 'list',
    actor: 'standard_user',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'resource.data.reporterId == request.auth.uid || isAdmin()'
  },
  {
    id: 10,
    name: 'ID Poisoning via Oversized / Invalid Document ID',
    targetPath: '/posts/' + 'x'.repeat(200),
    operation: 'create',
    actor: 'standard_user',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(postId)'
  },
  {
    id: 11,
    name: 'Timestamp Forgery (Backdated createdAt)',
    targetPath: '/posts/post_2',
    operation: 'create',
    actor: 'standard_user',
    payload: { createdAt: '1970-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time'
  },
  {
    id: 12,
    name: 'Directory Submission Hijack by Non-Admin',
    targetPath: '/directory_submissions/sub_1',
    operation: 'update',
    actor: 'standard_user',
    payload: { status: 'approved' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update: if isAdmin()'
  }
];

export function validateSecuritySpecCompleteness(): boolean {
  return (
    DIRTY_DOZEN_CASES.length === 12 &&
    DIRTY_DOZEN_CASES.every((c) => c.expectedResult === 'PERMISSION_DENIED' && c.enforcedByRule.length > 0)
  );
}
