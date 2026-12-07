const {getDefaultConfig}=require('expo/metro-config');
const path=require('node:path');
const config=getDefaultConfig(__dirname);
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Generated web/test outputs are not mobile dependencies. On Windows/OneDrive,
// Next's generated type links can otherwise fail Metro's readlink crawler.
// Fingerprint is Node build tooling, never part of the native JavaScript graph.
const generated=['apps/web/.next','apps/api/dist','output','tmp','node_modules/@expo/fingerprint'];
const current=config.resolver.blockList;
config.resolver.blockList=[...(Array.isArray(current)?current:current?[current]:[]),...generated.map(folder=>new RegExp('^'+escape(path.resolve(__dirname,'../..',folder))+'(?:[/\\\\].*)?$'))];
// npm's temporary swap folders can remain as OneDrive reparse points after updates.
config.resolver.blockList.push(new RegExp(String.raw`[/\\]node_modules[/\\]\.[^/\\]+-[A-Za-z0-9]{8}(?:[/\\].*)?$`));
module.exports=config;
