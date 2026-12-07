export const catalog = {
 dashboard: 'view statistics', users: 'list view create edit activate deactivate invite invite_family reset_password unlock assign_roles revoke_sessions',
 roles: 'list view create edit clone deactivate assign_permissions', permissions: 'list view',
 beneficiaries: 'list view create edit archive view_sensitive', links: 'list view create verify reject revoke',
 files: 'upload view download replace archive view_sensitive', document_types: 'list view create edit deactivate',
 applications: 'list view create edit submit assign review approve reject request_complement respond_complement history',
 cards: 'list view issue retry download_pdf download_image share renew reissue revoke', card_templates: 'list view create edit publish',
 badges: 'list view create produce mark_ready deliver cancel export', notifications: 'list view mark_read send retry',
 devices: 'list register revoke', reports: 'view export_xlsx export_sensitive', audit: 'list view export', legal: 'view create publish accept',
 settings: 'view edit', jobs: 'list view retry', sessions: 'list view revoke', support: 'view manage', impersonation: 'start end history',
} as const;
export const permissionCodes = Object.entries(catalog).flatMap(([resource, actions]) => actions.split(' ').map(action => `${resource}.${action}`));
import type { Scope, Grant } from '@ciptea/contracts';
export type { Scope, Grant } from '@ciptea/contracts';
export function permits(grants: Grant[], code: string, scope?: Scope): boolean {
 return grants.some(g => g.code === code && (!scope || g.scope === scope || g.scope === 'MUNICIPAL'));
}
export function canAccess(grants: Grant[], code: string, record: { own: boolean; assigned: boolean }): boolean {
 return grants.some(g => g.code === code && (g.scope === 'MUNICIPAL' || (g.scope === 'OWN' && record.own) || (g.scope === 'ASSIGNED' && record.assigned)));
}
