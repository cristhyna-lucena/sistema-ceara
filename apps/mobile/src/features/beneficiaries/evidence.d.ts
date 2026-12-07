import type {BeneficiaryDetail,LinkKind} from '@ciptea/contracts';
export function createEvidenceActions(client:{request<T=unknown>(path:string,options?:{method?:string;body?:unknown}):Promise<T>}):{attach(id:string,kind:LinkKind,fileId:string):Promise<BeneficiaryDetail>};
