import type {CreateBeneficiaryInput,LinkKind,LinkStatus,BeneficiaryDetail} from '@ciptea/contracts';
export type BeneficiaryForm = {fullName:string;birthDate:string;socialName:string;cpf:string;phone:string;street:string;number:string;district:string;city:string;state:string;postalCode:string;complement:string;kind:LinkKind};
export function blankForm():BeneficiaryForm;
export function beneficiaryInput(form:BeneficiaryForm,today?:string):{body:CreateBeneficiaryInput;errors:Partial<Record<keyof BeneficiaryForm,string>>};
export const linkLabels:Record<LinkStatus,string>;
export function editForm(person:BeneficiaryDetail):BeneficiaryForm;
export function beneficiaryEditInput(form:BeneficiaryForm,person:BeneficiaryDetail,today?:string):{body:Partial<Omit<CreateBeneficiaryInput,'kind'|'evidenceFileId'>>&{version:number};errors:Partial<Record<keyof BeneficiaryForm,string>>;changed:boolean};
