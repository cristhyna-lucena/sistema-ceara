import { JobKind, Prisma } from '@prisma/client';
import { Database } from './database';

// A process may stop on its last attempt before its catch handler runs.
// Close expired final leases so operational retry remains possible.
export function recoverExhaustedJobs(db: Database, kind: JobKind) {
 return db.$transaction(async tx => {
  const jobs=await tx.$queryRaw<Array<{id:string;payload:Prisma.JsonValue}>>`
   UPDATE jobs SET status='FAILED',lease_until=NULL,last_error='FINAL_LEASE_EXPIRED'
   WHERE id IN (SELECT id FROM jobs WHERE kind=${kind}::"JobKind" AND status='RUNNING' AND attempts>=5 AND lease_until<now() FOR UPDATE SKIP LOCKED LIMIT 20)
   RETURNING id,payload`;
  for(const job of jobs) {
   const payload=job.payload as {fileId?:string;cardId?:string};
   const id=kind==='SCAN_FILE'?payload.fileId:payload.cardId;
   if(id&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) {
    if(kind==='SCAN_FILE')await tx.file.updateMany({where:{id,scanStatus:'QUARANTINED'},data:{scanStatus:'ERROR'}});
    if(kind==='ISSUE_CARD')await tx.card.updateMany({where:{id,status:'GENERATING'},data:{status:'PREPARING'}});
   }
   await tx.auditEvent.create({data:{action:'jobs.lease_expired',entityType:'Job',entityId:job.id,result:'FAILED',correlationId:job.id}});
  }
 });
}
