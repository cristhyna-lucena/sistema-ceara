import '../src/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { permissionCodes } from '../src/catalog';
const db = new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
async function seed() {
 await db.$transaction(async tx => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(82736411)`;
  for (const code of permissionCodes) {
   const [resource,action] = code.split('.');
   await tx.permission.upsert({ where: { code }, create: { code, resource, action, description: code, sensitive: /sensitive|approve|revoke|export|impersonation|assign/.test(code) }, update: {} });
  }
  for (const code of ['SUPERADMIN','ADMIN','SECRETARY','APPROVER','ATTENDANT','CITIZEN']) {
   const name = ({ SUPERADMIN: 'Administrador técnico', ADMIN: 'Administrador municipal', SECRETARY: 'Secretaria', APPROVER: 'Aprovador', ATTENDANT: 'Atendente', CITIZEN: 'Cidadão' } as Record<string, string>)[code];
   await tx.role.upsert({ where: { code }, create: { code, name, protected: code === 'SUPERADMIN' }, update: {} });
   // Bancos antigos guardavam o código como nome; troca só nesse caso, sem mexer em nome editado.
   await tx.role.updateMany({ where: { code, name: code }, data: { name } });
  }
  const affected = new Set<string>();
  const technical=['impersonation.start','impersonation.end','impersonation.history','dashboard.view','dashboard.statistics','users.list','users.view','users.assign_roles','users.revoke_sessions','roles.list','roles.view','roles.create','roles.edit','roles.clone','roles.deactivate','roles.assign_permissions','permissions.list','audit.list','audit.view','sessions.list','sessions.view','sessions.revoke'];
  const superadmin=await tx.role.findUniqueOrThrow({where:{code:'SUPERADMIN'}});
  for(const code of technical){
   const permission=await tx.permission.findUniqueOrThrow({where:{code}});
   const existing = await tx.rolePermission.findUnique({where:{roleId_permissionId_scope:{roleId:superadmin.id,permissionId:permission.id,scope:'MUNICIPAL'}}});
   if (!existing) {
    await tx.rolePermission.create({data:{roleId:superadmin.id,permissionId:permission.id,scope:'MUNICIPAL'}});
    const members = await tx.userRole.findMany({where:{roleId:superadmin.id,revokedAt:null},select:{userId:true}});
    members.forEach(member => affected.add(member.userId));
   }
  }
  // Ações próprias do cidadão estão expressamente previstas no documento.
  const citizen = await tx.role.findUniqueOrThrow({ where: { code: 'CITIZEN' } });
  const own = ['cards.share','cards.list','cards.view','cards.download_pdf','cards.download_image','beneficiaries.list','beneficiaries.view','beneficiaries.view_sensitive','beneficiaries.create','beneficiaries.edit','links.create','links.list','links.view','files.upload','files.view','files.view_sensitive','files.download','document_types.list','applications.list','applications.view','applications.create','applications.edit','applications.submit','applications.respond_complement','applications.history','legal.view','legal.accept','notifications.list','notifications.view','notifications.mark_read'];
  for (const code of own) {
   const permission = await tx.permission.findUniqueOrThrow({ where: { code } });
   const existing = await tx.rolePermission.findUnique({ where: { roleId_permissionId_scope: { roleId: citizen.id, permissionId: permission.id, scope: 'OWN' } } });
   if (!existing) {
    await tx.rolePermission.create({ data: { roleId: citizen.id, permissionId: permission.id, scope: 'OWN' } });
    const members = await tx.userRole.findMany({ where: { roleId: citizen.id, revokedAt: null }, select: { userId: true } });
    members.forEach(member => affected.add(member.userId));
   }
  }
  if (affected.size) {
   const ids = [...affected];
   await tx.user.updateMany({ where: { id: { in: ids } }, data: { authzVersion: { increment: 1 } } });
   await tx.authSession.updateMany({ where: { userId: { in: ids }, revokedAt: null }, data: { revokedAt: new Date() } });
   await tx.impersonationSession.updateMany({ where: { endedAt: null, OR: [{ actorId: { in: ids } }, { targetId: { in: ids } }] }, data: { endedAt: new Date(), endReason: 'SEED_AUTHORIZATION_CHANGED' } });
  }
 }, {timeout:60000,maxWait:10000});
 const email=process.env.BOOTSTRAP_EMAIL?.trim().toLowerCase();
 const password=process.env.BOOTSTRAP_PASSWORD;
 if (email || password) {
  if (!email || !password || password.length < 16) throw new Error('Bootstrap exige e-mail e senha com pelo menos 16 caracteres.');
  const passwordHash = await argon2.hash(password,{type:argon2.argon2id,memoryCost:65536,timeCost:3,parallelism:1});
  await db.$transaction(async tx => {
   const existing = await tx.user.findUnique({where:{email}});
   if(existing) throw new Error('Bootstrap recusado: conta já existe. Não altera senha ou perfil existente.');
   const role=await tx.role.findUniqueOrThrow({where:{code:'SUPERADMIN'}});
   const user=await tx.user.create({data:{email,name:'Administrador técnico',passwordHash,context:'INTERNAL'}});
   await tx.userRole.create({data:{userId:user.id,roleId:role.id}});
   await tx.auditEvent.create({data:{actorId:user.id,action:'bootstrap.create',result:'SUCCESS',correlationId:crypto.randomUUID()}});
  });
 }
 // Perfis municipais aguardam matriz aprovada. SuperAdmin possui apenas concessões técnicas explícitas.
 console.log('Catálogo e perfis preparados. Concessões administrativas dependem da matriz aprovada.');
}
seed().catch(()=>{ console.error('Seed falhou. Verifique banco, configuração e requisitos de bootstrap.'); process.exitCode=1; }).finally(()=>db.$disconnect());
