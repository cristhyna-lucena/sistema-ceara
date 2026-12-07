export type AccessLink={mode:'invite'|'reset'|'verify';token:string};
export function parseAccessLink(value:string,options?:{webUrl?:string;development?:boolean}):AccessLink|null;
export function rememberLink(value:AccessLink|null):void;
export function getLink():AccessLink|null;
export function subscribe(listener:()=>void):()=>void;
