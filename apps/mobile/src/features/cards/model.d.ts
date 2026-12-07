import type {CardSummary,Grant} from '@ciptea/contracts';
export const cardLabels:Record<string,string>;
export function municipalDay(date?:Date):string;
export function cardState(card:CardSummary,today?:string):string;
export function canExport(grants:Grant[],kind:'pdf'|'image'):boolean;
export function validateArtifact(data:{bytes:Uint8Array;mime:string},kind:'pdf'|'image'):{bytes:Uint8Array;mime:string};
