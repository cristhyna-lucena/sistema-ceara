import type {ApplicationDetail,ApplicationStatus,ApplicationSummary,DocumentType,ScanStatus} from '@ciptea/contracts';
import type {createSessionClient} from '../../session/client';
export const statusLabels:Record<ApplicationStatus,string>;
export const scanLabels:Record<ScanStatus,string>;
export type SelectedAsset={uri:string;name:string;mime:string;size:number};
export function assetError(asset:SelectedAsset,type:DocumentType|undefined):string;
export function canSend(app:ApplicationDetail,types:DocumentType[]):boolean;
export function createApplicationActions(client:ReturnType<typeof createSessionClient>):{
 create(beneficiaryId:string,key:string):Promise<ApplicationSummary>;
 attach(applicationId:string,documentTypeId:string,fileId:string):Promise<ApplicationDetail>;
 send(app:ApplicationDetail,key:string,response?:string):Promise<ApplicationSummary>;
};
