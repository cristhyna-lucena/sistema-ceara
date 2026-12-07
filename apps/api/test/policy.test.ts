import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canAccess, permissionCodes, permits } from '../src/catalog';
import { hash, safeEqual, token } from '../src/security';
test('catálogo não possui duplicatas ou curingas', () => {
 assert.equal(new Set(permissionCodes).size, permissionCodes.length);
 assert.ok(permissionCodes.includes('impersonation.start'));
 assert.ok(permissionCodes.includes('applications.approve'));
 assert.ok(!permissionCodes.some(c => c.includes('*')));
});
test('permissão de leitura não concede edição nem aprovação', () => {
 const grants = [{ code: 'applications.view', scope: 'OWN' as const }];
 assert.equal(permits(grants, 'applications.approve'), false);
 assert.equal(permits(grants, 'applications.edit'), false);
 assert.equal(canAccess(grants, 'applications.view', { own: false, assigned: false }), false);
 assert.equal(canAccess(grants, 'applications.view', { own: true, assigned: false }), true);
});
test('escopo atribuído não permite qualquer registro', () => {
 const grants = [{ code: 'applications.review', scope: 'ASSIGNED' as const }];
 assert.equal(canAccess(grants, 'applications.review', { own: true, assigned: false }), false);
 assert.equal(canAccess(grants, 'applications.review', { own: false, assigned: true }), true);
});
test('segredos aleatórios e comparações de hashes', () => {
 const a=token(); const b=token(); assert.notEqual(a,b); assert.equal(hash(a).length,64);
 assert.equal(safeEqual(hash(a), hash(a)),true); assert.equal(safeEqual(hash(a),hash(b)),false); assert.equal(safeEqual('a','bb'),false);
});

import { Reflector } from '@nestjs/core';
import { PolicyGuard } from '../src/security';
import { assertDelegable } from '../src/access-control';
test('endpoint sem política é negado antes de consultar banco',async()=>{
 const guard=new PolicyGuard(new Reflector(),{} as any);
 const context={getHandler:()=>function missing(){},getClass:()=>class Missing{}};
 await assert.rejects(()=>guard.canActivate(context as any),/Endpoint sem política/);
});
test('delegação não aumenta escopo nem concede ação ausente',()=>{
 const grants=[{code:'applications.view',scope:'OWN' as const}];
 assert.throws(()=>assertDelegable(grants,[{code:'applications.view',scope:'MUNICIPAL'}]));
 assert.throws(()=>assertDelegable(grants,[{code:'applications.approve',scope:'OWN'}]));
 assert.doesNotThrow(()=>assertDelegable(grants,grants));
});
