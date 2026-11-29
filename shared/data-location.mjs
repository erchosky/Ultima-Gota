import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
export function userDataDirectory(platform=process.platform,home=homedir(),env=process.env){
 if(env.UG_DATA_HOME)return resolve(env.UG_DATA_HOME);
 if(platform==='darwin')return join(home,'Library','Application Support','Ultima Gota');
 if(platform==='win32')return join(env.LOCALAPPDATA??join(home,'AppData','Local'),'Ultima Gota');
 return join(env.XDG_DATA_HOME??join(home,'.local','share'),'ultima-gota');
}
export const dataDirectory=userDataDirectory();
