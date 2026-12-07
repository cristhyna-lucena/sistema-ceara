const assert=require('node:assert/strict');
module.exports=async({db,native,person,app})=>{
 const {PushWorker,pushPayload}=require('../apps/api/dist/src/push');
 const worker=app.get(PushWorker),before={enabled:process.env.EXPO_PUSH_ENABLED,project:process.env.EXPO_PUSH_PROJECT_ID,access:process.env.EXPO_PUSH_ACCESS_TOKEN};
 const projectId='11111111-2222-4333-8444-555555555555',token='ExpoPushToken[synthetic_no_delivery_123456789]';
 try{
  // Enable only after app init, so no automatic timer can send anything. Provider is replaced below.
  process.env.EXPO_PUSH_ENABLED='true';process.env.EXPO_PUSH_PROJECT_ID=projectId;process.env.EXPO_PUSH_ACCESS_TOKEN='synthetic-provider-test';
  let calls=[],reply={data:{status:'ok',id:'synthetic-ticket'}};
  worker.call=async(endpoint,body)=>{calls.push({endpoint,body});return reply;};
  const register=()=>native.request('/mobile/push',{method:'POST',body:{token,projectId,platform:'IOS'}});
  assert.equal((await native.request('/mobile/push')).registered,false);
  await Promise.all([register(),register()]);
  assert.equal((await native.request('/mobile/push')).registered,true);
  const device=await db.deviceToken.findFirstOrThrow({where:{userId:person.id,revokedAt:null}});
  assert.ok(!device.tokenEncrypted.includes(token));assert.notEqual(device.tokenHash,token);
  const oldTime=device.registeredAt.getTime();await register();assert.equal((await db.deviceToken.findUniqueOrThrow({where:{id:device.id}})).registeredAt.getTime(),oldTime);
  await assert.rejects(()=>native.request('/mobile/push',{method:'POST',body:{token,projectId:crypto.randomUUID(),platform:'IOS'}}),e=>e.status===403);
  const notification=await db.notification.create({data:{userId:person.id,type:'TEST_PUSH',title:'Nome privado nao pode sair',body:'CPF e detalhe privado'}});
  await worker.tick();assert.equal(calls.length,1);assert.equal(calls[0].endpoint,'send');assert.deepEqual(calls[0].body,pushPayload(token));assert.ok(!JSON.stringify(calls).includes(notification.title));
  let delivery=await db.pushDelivery.findFirstOrThrow({where:{notificationId:notification.id}});assert.equal(delivery.status,'RECEIPT');
  await worker.tick();assert.equal(calls.length,1,'ticket not sent twice');
  await db.pushDelivery.update({where:{id:delivery.id},data:{nextRunAt:new Date(0)}});reply={data:{'synthetic-ticket':{status:'ok'}}};await worker.tick();
  assert.equal((await db.pushDelivery.findUniqueOrThrow({where:{id:delivery.id}})).status,'ACCEPTED');
  // Transient failures back off; no provider call before next run.
  const retry=await db.notification.create({data:{userId:person.id,type:'TEST_PUSH',title:'Teste de repeticao',body:'Privado'}});
  worker.call=async()=>{throw Error('synthetic transient');};await worker.tick();
  delivery=await db.pushDelivery.findFirstOrThrow({where:{notificationId:retry.id}});assert.equal(delivery.status,'PENDING');assert.equal(delivery.attempts,1);assert.ok(delivery.nextRunAt>new Date());
  // Unregistration cancels an already queued retry and blocks new notifications.
  await native.request('/mobile/push',{method:'DELETE'});assert.equal((await native.request('/mobile/push')).registered,false);
  const refreshed=await native.request('/mobile/push',{method:'POST',body:{token,projectId,platform:'IOS',refresh:true}});assert.equal(refreshed.registered,false,'Background refresh cannot undo explicit opt-out');
  await db.pushDelivery.update({where:{id:delivery.id},data:{nextRunAt:new Date(0)}});await worker.tick();assert.equal((await db.pushDelivery.findUniqueOrThrow({where:{id:delivery.id}})).status,'CANCELLED');
  await register();assert.ok(await worker.eligible(device.id,device.sessionId));
  const invalid=await db.notification.create({data:{userId:person.id,type:'TEST_PUSH',title:'Token removido',body:'Privado'}});
  worker.call=async()=>({data:{status:'error',details:{error:'DeviceNotRegistered'}}});await worker.tick();
  assert.equal((await db.pushDelivery.findFirstOrThrow({where:{notificationId:invalid.id}})).status,'FAILED');assert.ok((await db.deviceToken.findUniqueOrThrow({where:{id:device.id}})).revokedAt);
  await register();
  await db.authSession.update({where:{id:device.sessionId},data:{revokedAt:new Date()}});assert.equal(await worker.eligible(device.id,device.sessionId),null);
  // Restore fixture session for the following auth tests only.
  await db.authSession.update({where:{id:device.sessionId},data:{revokedAt:null}});
  assert.ok(!JSON.stringify(await db.auditEvent.findMany()).includes(token));
  console.log('Push: token cifrado, registro concorrente, isolamento de projeto, payload generico, ticket/recibo, repeticao, desativacao e sessao revogada aprovados sem envio externo.');
 }finally{
  for(const [key,value] of Object.entries({EXPO_PUSH_ENABLED:before.enabled,EXPO_PUSH_PROJECT_ID:before.project,EXPO_PUSH_ACCESS_TOKEN:before.access}))if(value===undefined)delete process.env[key];else process.env[key]=value;
 }
};
