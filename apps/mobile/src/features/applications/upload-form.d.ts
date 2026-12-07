export function createDocumentForm(file: Blob & {exists:boolean;bytes():Promise<Uint8Array>},documentTypeId:string):FormData;
