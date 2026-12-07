import {Controller,Get,Param,ParseUUIDPipe,Query,Req,NotFoundException,UnprocessableEntityException} from '@nestjs/common';
import {IsIn,IsOptional,IsString,MaxLength,MinLength} from 'class-validator';
import {Database} from './database';
import {AuthRequest,InternalOnly,MunicipalOnly,Privileged,Require} from './security';
import {audit,checkedActor,PageQuery,requireScope} from './business-common';
import {decrypt} from './crypto';
class LinkPage extends PageQuery { @IsOptional() @IsIn(['PENDING','VERIFIED','REJECTED','REVOKED']) status:'PENDING'|'VERIFIED'|'REJECTED'|'REVOKED'='PENDING'; }
class LinkPurpose { @IsString() @MinLength(10) @MaxLength(250) purpose!:string; }
@InternalOnly() @MunicipalOnly() @Controller('admin/links')
export class LinkReviewController {
 constructor(private db:Database){}
 @Require('links.list') @Get()
 list(@Req() req:AuthRequest,@Query() page:LinkPage){return this.db.beneficiaryLink.findMany({where:{status:page.status,beneficiary:{archivedAt:null}},orderBy:[{createdAt:'asc'},{id:'asc'}],take:page.limit,skip:(page.page-1)*page.limit,select:{id:true,beneficiaryId:true,userId:true,kind:true,status:true,createdAt:true}});}
 @Privileged() @Require('links.view','beneficiaries.view_sensitive','users.view') @Get(':id')
 async detail(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Query() query:LinkPurpose){
  if(query.purpose.trim().length<10)throw new UnprocessableEntityException('Informe a finalidade da conferência.');
  return this.db.$transaction(async tx=>{
   const actor=await checkedActor(tx,req.actor!);for(const code of ['links.view','beneficiaries.view_sensitive','users.view'])requireScope(actor,code,'MUNICIPAL');
   const row=await tx.beneficiaryLink.findFirst({where:{id,beneficiary:{archivedAt:null}},include:{beneficiary:true,user:{select:{id:true,name:true,email:true}},evidence:{select:{id:true,mime:true,scanStatus:true}}}});
   if(!row)throw new NotFoundException();
   await audit(tx,actor,'links.view','BeneficiaryLink',id,req.requestId,query.purpose);
   return {id:row.id,kind:row.kind,status:row.status,createdAt:row.createdAt,verifiedAt:row.verifiedAt,revokedAt:row.revokedAt,beneficiary:{id:row.beneficiaryId,fullName:decrypt(row.beneficiary.fullNameEncrypted,`beneficiary:${row.beneficiaryId}:name`),birthDate:decrypt(row.beneficiary.birthDateEncrypted,`beneficiary:${row.beneficiaryId}:birth`)},requester:row.user,evidence:row.evidence,decisionReason:row.decisionReasonEncrypted?decrypt(row.decisionReasonEncrypted,`link:${id}:decision`):null};
  });
 }
}
