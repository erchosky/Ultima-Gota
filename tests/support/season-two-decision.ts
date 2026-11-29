/** Contrasta datos que salen de los archivos visibles. No lee estado privado del motor. */
export async function closeT2(c:{request:(path:string,body?:any)=>Promise<any>},n:number,key:string,notes={}) {
 if(n>=18)return {status:200,data:{level:(await c.request(`/api/season2/levels/${n}`)).data}};
 if(n===8||n===17)return c.request(`/api/season2/levels/${n}/key`,{key,...notes});
 const ex=async(line:string)=>(await c.request(`/api/season2/levels/${n}/exec`,{line})).data.output as string;
 const h='/home/aprendiz';let answer:Record<string,string>={};
 if(n===1){await ex('cat '+h+'/bienvenida.txt');answer={source:h+'/bienvenida.txt',purpose:'explorar'};}
 if(n===2){const source=h+'/documentos/proveedores/fruta/precios-otono.txt';const text=await ex('cat '+source);answer={source,price:text.match(/Pera\s+([\d,]+)/)![1]};}
 if(n===3){const text=await ex('cat soporte/.nota-noche');answer={source:h+'/soporte/.nota-noche',pending:text.match(/se queda sin (\w+)/)![1]};}
 if(n===4){const text=await ex('grep pedido=311 /srv/tienda/registros/pedidos.log');answer={order:'311',charges:String(text.split('\n').filter(l=>l.includes('estado=cobrado')).length)};}
 if(n===5){const source=(await ex('find /srv/tienda -name "catalogo-septiembre*"')).trim();const text=await ex('cat '+source);answer={source,products:String(text.split('\n').filter(l=>/^\d+;/.test(l)).length)};}
 if(n===6){await ex('cat /srv/tienda/privado/claves-proveedores.txt');const listing=await ex('ls -l /srv/tienda/privado');answer={source:'/srv/tienda/privado/claves-proveedores.txt',permission:listing.split('\n').find(l=>l.endsWith('claves-proveedores.txt'))!.slice(1,10)};}
 if(n===7){const log=await ex('cat /srv/tienda/registros/accesos-fallidos.log');const counts:Record<string,number>={};for(const match of log.matchAll(/origen=([\d.]+)/g))counts[match[1]]=(counts[match[1]]??0)+1;const winner=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];await ex(`cat /srv/tienda/registros/origenes/${winner[0]}.txt`);answer={origin:winner[0],count:String(winner[1])};}
 if(n===9){const rows=(await ex('ps aux')).trim().split('\n').slice(1).map(l=>l.trim().split(/\s+/)).sort((a,b)=>Number(b[2])-Number(a[2]));const top=rows[0],source=top.at(-1)!.replace(/[^/]+$/,'estado.txt');await ex('cat '+source);answer={pid:top[1],source};}
 if(n===10){const inventory=await ex('cat servicios-previstos.txt');const extra=[...(await ex('ss -tlnp')).matchAll(/(\S+):(\d+)\s/g)].find(m=>!inventory.includes('Puerto '+m[2]+' '))!;await ex(`curl http://127.0.0.1:${extra[2]}/`);answer={port:extra[2],bind:extra[1]};}
 if(n===11){const env=await ex('env'),source=env.match(/TIENDA_ENV_FILE=(\S+)/)![1];await ex('cat '+source);answer={source,mode:env.match(/TIENDA_MODO=(\S+)/)![1]};}
 if(n===12){const script=(await ex('cat /etc/cron.d/tienda')).match(/^10 3 .*? (\/opt\/\S+)/m)![1],source=(await ex('cat '+script)).match(/>> (\S+)/)![1];await ex('cat '+source);answer={script,source};}
 if(n===13){const ip=(await ex('ip a')).match(/inet (10\.10\.1\.\d+)/)![1],gateway=(await ex('ip route')).match(/default via (\S+)/)![1];await ex('curl http://'+gateway+'/');answer={ip,gateway};}
 if(n===14){const inventory=await ex('cat inventario-red.txt'),hosts=[...(await ex('nmap -sn 10.10.1.0/24')).matchAll(/report for (10\.10\.1\.\d+)/g)].map(m=>m[1]);const origin=hosts.find(ip=>!inventory.includes(ip.padEnd(13)+' '))!;await ex('curl http://'+origin+'/');answer={origin,network:'RADIO-SAM'};}
 if(n===15){const old=(await ex('cat /etc/hosts')).match(/(10\.10\.1\.\d+) fotos /)![1],current=(await ex('nslookup fotos.tienda.lan')).match(/Address: (\S+)/)![1];await ex('curl http://'+current+'/');answer={old,current};}
 if(n===16){const port=[...(await ex('nmap -p- almacen')).matchAll(/^(\d+)\/tcp/gm)].map(m=>m[1]).find(p=>Number(p)>=20000)!;await ex('nc almacen '+port);answer={port,access:'no'};}
 const result=await c.request(`/api/season2/levels/${n}/decision`,{answer});if(result.status===200 && Object.keys(notes).length)await c.request(`/api/season2/levels/${n}/notes`,notes);return result;
}
