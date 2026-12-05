// Durable, single-host mock quota storage. Never stores messages or secrets.
import {mkdirSync,rmdirSync,readFileSync,writeFileSync,renameSync,rmSync,openSync,fsyncSync,closeSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
export function createQuotaStore(directory){
 const root=resolve(directory),file=join(root,'quota.json'),lock=join(root,'quota.lock');
 mkdirSync(root,{recursive:true,mode:0o700});
 return {
  transaction(callback){
   // Fail closed if another process is writing, or a previous writer crashed.
   mkdirSync(lock,{mode:0o700});
   let tmp;
   try{
    let state=null;
    try{state=JSON.parse(readFileSync(file,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
    const {state:next,result}=callback(state);
    if(next!==undefined){
     tmp=join(root,'quota-'+randomUUID()+'.tmp');
     writeFileSync(tmp,JSON.stringify(next),{mode:0o600,flag:'wx'});
     const fd=openSync(tmp,'r');try{fsyncSync(fd);}finally{closeSync(fd);}
     renameSync(tmp,file);tmp=undefined;
     const dirFd=openSync(root,'r');try{fsyncSync(dirFd);}finally{closeSync(dirFd);}
    }
    return result;
   }finally{
    if(tmp)rmSync(tmp,{force:true});
    rmdirSync(lock);
   }
  }
 };
}
