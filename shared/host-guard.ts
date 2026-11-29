import type {RequestHandler} from 'express';
import {HttpError} from './http.ts';
export function hostGuard(canonicalOrigin:string,otherOrigins:string[]=[]):RequestHandler{
 const canonical=new URL(canonicalOrigin),allowed=new Set([canonical.host,...otherOrigins.map(value=>new URL(value).host)]);
 const alias=new URL(canonical);alias.hostname=canonical.hostname==='localhost'?'127.0.0.1':canonical.hostname==='127.0.0.1'?'localhost':canonical.hostname;
 return(req,res,next)=>{
  if(allowed.has(req.headers.host??''))return next();
  if(req.method==='GET'&&req.accepts('html')&&req.get('accept')?.includes('text/html')&&!req.path.startsWith('/api/')&&alias.host!==canonical.host&&req.headers.host===alias.host){res.set('Cache-Control','no-store');return res.redirect(302,canonical.origin+req.originalUrl);}
  next(new HttpError(403,'Dirección incorrecta. Abre esta parte del laboratorio desde '+canonical.origin+'.'));
 };
}
