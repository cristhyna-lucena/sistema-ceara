type LinkEnvironment=Record<string,string|undefined>;
export const paths:string[];
export function nativeLinks(env?:LinkEnvironment):null|{host:string;associatedDomains:string[];intentFilters:{action:string;autoVerify:boolean;category:string[];data:{scheme:string;host:string;path:string}[]}[];apple:object;android:object[]};
